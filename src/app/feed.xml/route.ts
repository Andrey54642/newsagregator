import { SITE_NAME, SITE_URL } from '@/lib/config'
import { getFeedArticles } from '@/lib/db'
import { escapeXml } from '@/lib/text'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

export async function GET() {
  const articles = getFeedArticles(50)

  const items = articles
    .map((a) => {
      const url = `${SITE_URL}/news/${a.slug}`
      return `
    <item>
      <title>${escapeXml(a.title)}</title>
      <link>${escapeXml(url)}</link>
      <guid isPermaLink="true">${escapeXml(url)}</guid>
      <pubDate>${new Date(a.published_at || a.fetched_at).toUTCString()}</pubDate>
      ${a.summary ? `<description>${escapeXml(a.summary)}</description>` : ''}
      ${a.image_url ? `<enclosure url="${escapeXml(a.image_url)}" />` : ''}
      ${a.category ? `<category>${escapeXml(a.category)}</category>` : ''}
      <source url="${escapeXml(a.original_url)}">${escapeXml(a.source_name || '')}</source>
    </item>`
    })
    .join('')

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${escapeXml(SITE_NAME)}</title>
    <link>${escapeXml(SITE_URL)}</link>
    <description>Актуальные новости со ссылками на оригинальные источники</description>
    <language>ru</language>
    <atom:link href="${escapeXml(`${SITE_URL}/feed.xml`)}" rel="self" type="application/rss+xml" />${items}
  </channel>
</rss>`

  return new Response(xml, {
    headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' },
  })
}
