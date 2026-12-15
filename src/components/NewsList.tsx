import Link from 'next/link'
import type { Article } from '@/lib/db'
import { formatDateShort } from '@/lib/text'

export default function NewsList({ articles, lead = false }: { articles: Article[]; lead?: boolean }) {
  if (articles.length === 0) {
    return <div className="empty-state">Пока нет новостей. Добавьте источники в админ-панели.</div>
  }

  const [first, ...rest] = lead ? articles : [undefined, ...articles]

  return (
    <div>
      {first && (
        <article className="lead-item">
          <Link href={`/news/${first.slug}`} className="lead-image" tabIndex={-1} aria-hidden="true">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={first.image_url!} alt="" loading="lazy" />
          </Link>
          <div className="lead-text">
            {first.category && first.category_slug && (
              <div className="lead-category">
                <Link href={`/category/${first.category_slug}`}>{first.category}</Link>
              </div>
            )}
            <h2>
              <Link href={`/news/${first.slug}`}>{first.title}</Link>
            </h2>
            {first.summary && <p className="lead-summary">{first.summary}</p>}
            <div className="news-meta">
              <time dateTime={first.published_at || first.fetched_at}>
                {formatDateShort(first.published_at || first.fetched_at)}
              </time>
              {' · '}
              <span>{first.source_name}</span>
            </div>
          </div>
        </article>
      )}

      <div className="news-grid">
        {rest.map(
          (a) =>
            a && (
              <article className="grid-card" key={a.id}>
                {a.image_url && (
                  <Link href={`/news/${a.slug}`} className="grid-image" tabIndex={-1} aria-hidden="true">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={a.image_url} alt="" loading="lazy" />
                  </Link>
                )}
                <div className="grid-body">
                  {a.category && a.category_slug && (
                    <div className="grid-category">
                      <Link href={`/category/${a.category_slug}`}>{a.category}</Link>
                    </div>
                  )}
                  <h2>
                    <Link href={`/news/${a.slug}`}>{a.title}</Link>
                  </h2>
                  {a.summary && <p className="grid-summary">{a.summary}</p>}
                  <div className="grid-meta">
                    <time dateTime={a.published_at || a.fetched_at}>
                      {formatDateShort(a.published_at || a.fetched_at)}
                    </time>
                    {' · '}
                    <span>{a.source_name}</span>
                  </div>
                </div>
              </article>
            )
        )}
      </div>
    </div>
  )
}
