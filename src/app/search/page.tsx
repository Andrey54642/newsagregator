import type { Metadata } from 'next'
import NewsList from '@/components/NewsList'
import { searchArticles } from '@/lib/db'

export const dynamic = 'force-dynamic'

// Страницы внутреннего поиска не должны попадать в индекс
export const metadata: Metadata = {
  title: 'Поиск по сайту',
  robots: { index: false, follow: false },
}

export default function SearchPage({ searchParams }: { searchParams: { q?: string } }) {
  const q = (searchParams.q || '').trim().slice(0, 100)
  const results = q ? searchArticles(q) : []

  return (
    <div>
      <div className="page-heading">
        <h1>Поиск по сайту</h1>
      </div>
      <form action="/search" method="get" className="search-bar">
        <input
          type="text"
          name="q"
          defaultValue={q}
          placeholder="Введите запрос…"
          aria-label="Поисковый запрос"
          autoFocus
        />
        <button type="submit">Найти</button>
      </form>
      {q && (
        <p className="muted search-count">
          По запросу «{q}» найдено новостей: {results.length}
        </p>
      )}
      {q && results.length === 0 ? (
        <div className="empty-state">Ничего не найдено. Попробуйте изменить запрос.</div>
      ) : (
        <NewsList articles={results} />
      )}
    </div>
  )
}
