import type { Metadata } from 'next'
import Link from 'next/link'
import NewsList from '@/components/NewsList'
import { PAGE_SIZE, SITE_NAME, SITE_URL } from '@/lib/config'
import { countPublished, getArticlesPublic } from '@/lib/db'

export const dynamic = 'force-dynamic'

export async function generateMetadata({
  searchParams,
}: {
  searchParams: { page?: string }
}): Promise<Metadata> {
  const page = Math.max(1, parseInt(searchParams.page || '1', 10) || 1)
  // title.template корневого лейаута не применяется к корневой странице — пишем полный заголовок
  return {
    title:
      page > 1
        ? `Главные новости — страница ${page} — ${SITE_NAME}`
        : `Главные новости — ${SITE_NAME}`,
    description:
      'Актуальные новости со всего мира: краткие сводки из проверенных источников с фото и ссылками на оригинальные статьи.',
  }
}

export default async function HomePage({ searchParams }: { searchParams: { page?: string } }) {
  const page = Math.max(1, parseInt(searchParams.page || '1', 10) || 1)
  const total = countPublished()
  const articles = getArticlesPublic(page, PAGE_SIZE)
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE))

  const websiteJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: SITE_NAME,
    url: SITE_URL,
    inLanguage: 'ru',
    potentialAction: {
      '@type': 'SearchAction',
      target: {
        '@type': 'EntryPoint',
        urlTemplate: `${SITE_URL}/search?q={query}`,
      },
      'query-input': 'required name=query',
    },
  }

  const itemListJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    itemListElement: articles.map((a, i) => ({
      '@type': 'ListItem',
      position: (page - 1) * PAGE_SIZE + i + 1,
      url: `${SITE_URL}/news/${a.slug}`,
      name: a.title,
    })),
  }

  return (
    <div>
      {/* canonical с query обрезается в metadata — задаём тегом напрямую */}
      <link rel="canonical" href={page > 1 ? `${SITE_URL}/?page=${page}` : SITE_URL} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteJsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(itemListJsonLd) }} />
      <NewsList articles={articles} lead={page === 1} />
      {totalPages > 1 && (
        <nav className="pagination" aria-label="Страницы">
          {page > 1 && <Link href={`/?page=${page - 1}`}>← Новее</Link>}
          <span className="muted">
            {page} / {totalPages}
          </span>
          {page < totalPages && <Link href={`/?page=${page + 1}`}>Старее →</Link>}
        </nav>
      )}
    </div>
  )
}
