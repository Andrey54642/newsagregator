import { SITE_NAME, SITE_URL } from '@/lib/config'
import { getNewsSitemapArticles } from '@/lib/db'
import { escapeXml } from '@/lib/text'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

/**
 * Sitemap для Google News: только свежие новости (до 48 часов).
 * Подключите в Search Console как отдельный sitemap.
 */
export async function GET() {
  const articles = getNewsSitemapArticles(48, 1000)

  const urls = articles
    .map((a) => {
      const date = new Date(a.published_at || a.fetched_at)
      return `
  <url>
    <loc>${escapeXml(`${SITE_URL}/news/${a.slug}`)}</loc>
    <news:news>
      <news:publication>
        <news:name>${escapeXml(SITE_NAME)}</news:name>
        <news:language>ru</news:language>
      </news:publication>
      <news:publication_date>${date.toISOString()}</news:publication_date>
      <news:title>${escapeXml(a.title)}</news:title>
      ${a.category ? `<news:keywords>${escapeXml(a.category)}</news:keywords>` : ''}
    </news:news>
  </url>`
    })
    .join('')

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:news="http://www.google.com/schemas/sitemap-news/0.9">${urls}
</urlset>`

  return new Response(xml, {
    headers: { 'Content-Type': 'application/xml; charset=utf-8' },
  })
}
