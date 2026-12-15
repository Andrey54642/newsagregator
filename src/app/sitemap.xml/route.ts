import { SITE_URL } from '@/lib/config'
import { getCategories, getSitemapArticles } from '@/lib/db'
import { escapeXml } from '@/lib/text'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

/**
 * XML-карта сайта с разметкой изображений (Google Images).
 * Динамические даты в lastmod — подача в Search Console не требуется,
 * Google сам найдёт robots.txt, но для ускорения добавьте вручную.
 */
export async function GET() {
  const articles = getSitemapArticles()

  const urls: string[] = [
    `  <url>
    <loc>${escapeXml(SITE_URL)}</loc>
    <changefreq>hourly</changefreq>
    <priority>1.0</priority>
  </url>`,
    `  <url>
    <loc>${escapeXml(`${SITE_URL}/about`)}</loc>
    <changefreq>monthly</changefreq>
    <priority>0.3</priority>
  </url>`,
    ...getCategories().map(
      (c) => `  <url>
    <loc>${escapeXml(`${SITE_URL}/category/${c.slug}`)}</loc>
    <changefreq>hourly</changefreq>
    <priority>0.8</priority>
  </url>`
    ),
    ...articles.map((a) => {
      const image = a.image_url
        ? a.image_url.startsWith('http')
          ? a.image_url
          : `${SITE_URL}${a.image_url}`
        : null
      return `  <url>
    <loc>${escapeXml(`${SITE_URL}/news/${a.slug}`)}</loc>
    <lastmod>${escapeXml(a.updated)}</lastmod>
    <changefreq>daily</changefreq>
    <priority>0.6</priority>${image ? `\n    <image:image>\n      <image:loc>${escapeXml(image)}</image:loc>\n    </image:image>` : ''}
  </url>`
    }),
  ]

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${urls.join('\n')}
</urlset>`

  return new Response(xml, {
    headers: { 'Content-Type': 'application/xml; charset=utf-8' },
  })
}
