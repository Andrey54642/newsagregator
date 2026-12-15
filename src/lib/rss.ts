import Parser from 'rss-parser'
import { htmlToParagraphs, stripHtml, truncate } from './text'

export interface ParsedNewsItem {
  title: string
  link: string
  summary: string | null
  content: string | null
  imageUrl: string | null
  category: string | null
  author: string | null
  publishedAt: string | null
}

const parser = new Parser({
  timeout: 20000,
  headers: {
    'User-Agent': 'Mozilla/5.0 (compatible; NewsAggregator/1.0; +https://example.com/bot)',
    Accept: 'application/rss+xml, application/atom+xml, application/xml, text/xml, */*',
  },
})

function raw(item: Parser.Item): Record<string, unknown> {
  return item as unknown as Record<string, unknown>
}

function extractImage(item: Parser.Item): string | null {
  const enc = item.enclosure as { url?: string; type?: string } | undefined
  if (enc?.url && (!enc.type || enc.type.startsWith('image'))) return enc.url

  const media = (item as Record<string, unknown>)['media:content'] as
    | { $?: { url?: string; type?: string } }
    | Array<{ $?: { url?: string; type?: string } }>
    | undefined
  if (media) {
    const first = Array.isArray(media) ? media[0] : media
    const url = first?.$?.url
    const type = first?.$?.type
    if (url && (!type || type.startsWith('image'))) return url
  }

  const content = String(raw(item)['content:encoded'] || item.content || '')
  const m = content.match(/<img[^>]+src=["']([^"']+)["']/i)
  if (m) return m[1]
  return null
}

/** Скачивает и разбирает RSS/Atom-ленту источника */
export async function fetchFeed(feedUrl: string): Promise<ParsedNewsItem[]> {
  const feed = await parser.parseURL(feedUrl)
  return (feed.items || [])
    .filter((it) => it.title && it.link)
    .map((it) => {
      const fullHtml = String(
        raw(it)['content:encoded'] || raw(it)['yandex:full-text'] || it.content || ''
      )
      const snippet = it.contentSnippet || stripHtml(fullHtml) || ''
      const paragraphs = fullHtml ? htmlToParagraphs(fullHtml) : null
      return {
        title: it.title!.trim(),
        link: it.link!.trim(),
        summary: snippet ? truncate(snippet, 400) : null,
        content: paragraphs && paragraphs.length > (snippet || '').length ? paragraphs : null,
        imageUrl: extractImage(it),
        category: it.categories?.[0]?.trim() || null,
        author: it.creator?.trim() || null,
        publishedAt: it.isoDate || null,
      }
    })
}
