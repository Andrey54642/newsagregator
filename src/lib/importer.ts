import {
  Source,
  findArticleIdByUrlKey,
  getActiveSources,
  getDedupCandidates,
  insertArticle,
  slugExists,
  touchSource,
} from './db'
import { DEDUP_THRESHOLD, DEDUP_WINDOW_DAYS, FETCH_LIMIT_PER_SOURCE } from './config'
import { fetchFeed } from './rss'
import { fetchArticleText } from './extract'
import { findDuplicate } from './dedup'
import { slugify, urlKey } from './text'
import { getArticlesMissingText, updateArticleText } from './db'

function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms))
}

/** Дозаполняет текстом уже опубликованные новости, у которых его не было */
export async function backfillMissingText(limit = BACKFILL_MAX_PER_RUN): Promise<number> {
  const rows = getArticlesMissingText(limit)
  let filled = 0
  for (const row of rows) {
    const full = await fetchArticleText(row.original_url)
    if (full.content || full.summary) {
      updateArticleText(row.id, full.content, full.summary)
      filled++
    }
    await sleep(250)
  }
  return filled
}

/** Сколько страниц оригиналов максимум скачивать за один проход по источнику */
const FULLTEXT_MAX_PER_SOURCE = 50

/** Сколько уже опубликованных, но пустых новостей дозаполнять текстом за один запуск */
const BACKFILL_MAX_PER_RUN = 15

export interface FetchStats {
  added: number
  duplicates: number
  skipped: number
  errors: number
}

function makeUniqueSlug(title: string): string {
  const base = slugify(title)
  let slug = base
  let i = 2
  while (slugExists(slug)) {
    slug = `${base}-${i++}`
  }
  return slug
}

async function processSource(source: Source): Promise<FetchStats> {
  const stats: FetchStats = { added: 0, duplicates: 0, skipped: 0, errors: 0 }

  let items
  try {
    items = await fetchFeed(source.feed_url)
  } catch (e) {
    touchSource(source.id, `Ошибка: ${e instanceof Error ? e.message.slice(0, 200) : 'неизвестная'}`)
    return { ...stats, errors: 1 }
  }

  const candidates = getDedupCandidates(DEDUP_WINDOW_DAYS)
  let fulltextBudget = FULLTEXT_MAX_PER_SOURCE

  for (const item of items.slice(0, FETCH_LIMIT_PER_SOURCE)) {
    try {
      const key = urlKey(item.link)
      if (findArticleIdByUrlKey(key)) {
        stats.skipped++
        continue
      }

      // если в RSS нет текста — пробуем извлечь его со страницы оригинала
      let summary = item.summary
      let content = item.content
      if (!summary && !content && fulltextBudget > 0) {
        fulltextBudget--
        const full = await fetchArticleText(item.link)
        summary = full.summary
        content = full.content
        await new Promise((r) => setTimeout(r, 250))
      }

      const dedup = findDuplicate(item.title, candidates, DEDUP_THRESHOLD)

      const id = insertArticle({
        source_id: source.id,
        title: item.title,
        slug: makeUniqueSlug(item.title),
        summary,
        content,
        image_url: item.imageUrl,
        original_url: item.link,
        url_key: key,
        category: item.category,
        category_slug: item.category ? slugify(item.category) : null,
        author: item.author,
        published_at: item.publishedAt,
        status: dedup.duplicate ? 'duplicate' : 'published',
        dedup_score: dedup.score > 0 ? Number(dedup.score.toFixed(3)) : null,
        duplicate_of: dedup.duplicateOf,
      })

      if (dedup.duplicate) {
        stats.duplicates++
      } else {
        // новая опубликованная новость тоже становится кандидатом для сравнения
        candidates.unshift({ id, title: item.title })
        stats.added++
      }
    } catch {
      stats.errors++
    }
  }

  touchSource(
    source.id,
    `OK: +${stats.added} новых, ${stats.duplicates} дублей, ${stats.skipped} уже было`
  )
  return stats
}

export async function fetchAll(sourceId?: number): Promise<{
  perSource: Record<string, FetchStats>
  total: FetchStats
  backfilled: number
}> {
  const sources = getActiveSources().filter((s) => (sourceId ? s.id === sourceId : true))
  const perSource: Record<string, FetchStats> = {}
  const total: FetchStats = { added: 0, duplicates: 0, skipped: 0, errors: 0 }

  for (const source of sources) {
    const stats = await processSource(source)
    perSource[source.name] = stats
    total.added += stats.added
    total.duplicates += stats.duplicates
    total.skipped += stats.skipped
    total.errors += stats.errors
  }

  const backfilled = await backfillMissingText()

  return { perSource, total, backfilled }
}
