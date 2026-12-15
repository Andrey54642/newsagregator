import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import NewsList from '@/components/NewsList'
import { PAGE_SIZE, SITE_URL } from '@/lib/config'
import { countByCategory, getCategories, getLatestByCategory } from '@/lib/db'

export const dynamic = 'force-dynamic'

interface Props {
  params: { slug: string }
  searchParams: { page?: string }
}

function findCategory(slug: string) {
  return getCategories().find((c) => c.slug === slug)
}

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const cat = findCategory(params.slug)
  if (!cat) return { title: 'Рубрика не найдена' }
  const page = Math.max(1, parseInt(searchParams.page || '1', 10) || 1)
  const title = page > 1 ? `${cat.name} — новости, страница ${page}` : `${cat.name} — новости`
  const description = `Последние новости рубрики «${cat.name}»: сводки из проверенных источников с ссылками на оригиналы.`
  return { title, description }
}

export default function CategoryPage({ params, searchParams }: Props) {
  const cat = findCategory(params.slug)
  if (!cat) notFound()

  const page = Math.max(1, parseInt(searchParams.page || '1', 10) || 1)
  const total = countByCategory(cat.slug)
  const articles = getLatestByCategory(cat.slug, page, PAGE_SIZE)
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE))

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
      <link
        rel="canonical"
        href={page > 1 ? `${SITE_URL}/category/${cat.slug}?page=${page}` : `${SITE_URL}/category/${cat.slug}`}
      />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(itemListJsonLd) }} />
      <div className="page-heading">
        <h1>{cat.name}</h1>
        <p>{total} новостей</p>
      </div>
      <NewsList articles={articles} />
      {totalPages > 1 && (
        <nav className="pagination" aria-label="Страницы">
          {page > 1 && <Link href={`/category/${cat.slug}?page=${page - 1}`}>← Новее</Link>}
          <span className="muted">
            {page} / {totalPages}
          </span>
          {page < totalPages && <Link href={`/category/${cat.slug}?page=${page + 1}`}>Старее →</Link>}
        </nav>
      )}
    </div>
  )
}
