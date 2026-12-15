import { JSDOM } from 'jsdom'
import { Readability } from '@mozilla/readability'
import { htmlToParagraphs, truncate } from './text'

export interface ExtractedText {
  content: string | null
  summary: string | null
}

function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms))
}

async function tryExtract(url: string): Promise<ExtractedText> {
  const empty: ExtractedText = { content: null, summary: null }
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 15000)
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36',
        Accept: 'text/html,application/xhtml+xml',
      },
    })
    if (!res.ok) return empty

    const html = await res.text()
    if (html.length < 500) return empty

    const dom = new JSDOM(html, { url })
    const article = new Readability(dom.window.document).parse()
    if (!article || !article.textContent || article.textContent.length < 100) return empty

    let content: string | null = htmlToParagraphs(article.content || article.textContent)

    // Readability иногда включает заголовок статьи первым абзацем — убираем его
    if (content) {
      const paragraphs = content.split('\n\n')
      const normTitle = (article.title || '').replace(/\s+/g, ' ').trim().toLowerCase()
      const normFirst = (paragraphs[0] || '').replace(/\s+/g, ' ').trim().toLowerCase()
      if (normFirst && (normTitle.includes(normFirst) || normFirst.includes(normTitle))) {
        paragraphs.shift()
        content = paragraphs.join('\n\n') || null
      }
    }

    return {
      content: content || null,
      summary: article.excerpt ? truncate(article.excerpt, 400) : null,
    }
  } catch {
    return empty
  } finally {
    clearTimeout(timer)
  }
}

/**
 * Скачивает страницу оригинальной статьи и извлекает основной текст
 * (алгоритм Mozilla Readability). Best-effort: до 3 попыток с паузой —
 * новостные сайты нередко отвечают отказом на серию быстрых запросов.
 */
export async function fetchArticleText(url: string): Promise<ExtractedText> {
  const empty: ExtractedText = { content: null, summary: null }
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const result = await tryExtract(url)
      if (result.content || result.summary) return result
    } catch {
      // ignore — повторим
    }
    if (attempt < 3) await sleep(1200 * attempt)
  }
  return empty
}
