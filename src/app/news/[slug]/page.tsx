import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import ShareButtons from '@/components/ShareButtons'
import { SITE_NAME, SITE_URL } from '@/lib/config'
import { getArticleBySlug, getRelated } from '@/lib/db'
import { formatDate, truncate } from '@/lib/text'

export const dynamic = 'force-dynamic'

interface Props {
  params: { slug: string }
}

function absoluteUrl(path: string) {
  return `${SITE_URL}${path}`
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const article = getArticleBySlug(params.slug)
  if (!article) return { title: 'Новость не найдена' }
  const description = truncate(article.summary || article.content || '', 158)
  return {
    title: article.title,
    description,
    alternates: { canonical: absoluteUrl(`/news/${article.slug}`) },
    robots: {
      index: true,
      follow: true,
      googleBot: { 'max-image-preview': 'large', 'max-snippet': -1 },
    },
    openGraph: {
      title: article.title,
      description,
      url: absoluteUrl(`/news/${article.slug}`),
      type: 'article',
      publishedTime: article.published_at || undefined,
      modifiedTime: article.fetched_at,
      images: article.image_url ? [{ url: article.image_url, alt: article.title }] : undefined,
    },
    twitter: {
      card: article.image_url ? 'summary_large_image' : 'summary',
      title: article.title,
      description,
    },
  }
}

export default function ArticlePage({ params }: Props) {
  const article = getArticleBySlug(params.slug)
  if (!article) notFound()

  const related = getRelated(article.category_slug, article.id)
  const url = absoluteUrl(`/news/${article.slug}`)
  const description = truncate(article.summary || article.content || '', 158)
  const imageAbs = article.image_url
    ? article.image_url.startsWith('http')
      ? article.image_url
      : `${SITE_URL}${article.image_url}`
    : undefined

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'NewsArticle',
    mainEntityOfPage: { '@type': 'WebPage', '@id': url },
    headline: truncate(article.title, 110),
    description,
    image: imageAbs ? [imageAbs] : undefined,
    datePublished: article.published_at || article.fetched_at,
    dateModified: article.fetched_at,
    inLanguage: 'ru',
    isAccessibleForFree: true,
    articleSection: article.category || undefined,
    keywords: article.category || undefined,
    author: { '@type': 'Organization', name: article.source_name, url: article.source_site_url || undefined },
    publisher: { '@type': 'Organization', name: SITE_NAME },
  }

  const breadcrumbJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Главная', item: SITE_URL },
      ...(article.category_slug
        ? [
            {
              '@type': 'ListItem',
              position: 2,
              name: article.category,
              item: absoluteUrl(`/category/${article.category_slug}`),
            },
          ]
        : []),
      { '@type': 'ListItem', position: article.category_slug ? 3 : 2, name: article.title, item: url },
    ],
  }

  return (
    <article className="article">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }} />

      {article.category_slug && article.category && (
        <nav className="breadcrumbs" aria-label="Хлебные крошки">
          <ol>
            <li>
              <Link href="/">Главная</Link>
            </li>
            <li>
              <Link href={`/category/${article.category_slug}`}>{article.category}</Link>
            </li>
            <li aria-current="page">{truncate(article.title, 48)}</li>
          </ol>
        </nav>
      )}

      <h1>{article.title}</h1>

      <div className="article-meta">
        <time dateTime={article.published_at || article.fetched_at}>
          {formatDate(article.published_at || article.fetched_at)}
        </time>
        {article.author && <span> · {article.author}</span>}
      </div>

      <ShareButtons title={article.title} url={url} />

      {article.image_url && (
        <figure className="article-image">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={article.image_url} alt={article.title} loading="lazy" />
        </figure>
      )}

      <div className="article-body">
        {(article.content || article.summary || '').split('\n\n').map((p, i) => (
          <p key={i}>{p}</p>
        ))}
      </div>

      <div className="article-original">
        Источник:{' '}
        <a href={article.original_url} target="_blank" rel="noopener">
          {article.source_name}
        </a>
        . Читайте полную версию материала по{' '}
        <a href={article.original_url} target="_blank" rel="noopener">
          оригинальной ссылке
        </a>
        .
      </div>

      {related.length > 0 && (
        <div className="related">
          <h3>Читайте также</h3>
          <div className="related-grid">
            {related.map((r) => (
              <Link href={`/news/${r.slug}`} className="related-card" key={r.id}>
                {r.image_url && (
                  <span className="related-thumb">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={r.image_url} alt="" loading="lazy" />
                  </span>
                )}
                <span className="related-title">{r.title}</span>
                <span className="related-meta">
                  <time dateTime={r.published_at || r.fetched_at}>
                    {formatDate(r.published_at || r.fetched_at)}
                  </time>
                </span>
              </Link>
            ))}
          </div>
        </div>
      )}
    </article>
  )
}
