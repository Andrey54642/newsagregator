import Link from 'next/link'
import FetchButton from '@/components/admin/FetchButton'
import { deleteArticleAction, markDuplicateArticle, publishArticle } from '@/lib/actions'
import { countByStatus, getArticlesAdmin } from '@/lib/db'
import { formatDate } from '@/lib/text'

const TABS = [
  { key: '', label: 'Все' },
  { key: 'published', label: 'Опубликованные' },
  { key: 'duplicate', label: 'Дубликаты' },
  { key: 'pending', label: 'На проверке' },
]

const STATUS_LABEL: Record<string, string> = {
  published: 'опубликована',
  duplicate: 'дубликат',
  pending: 'на проверке',
}

export default function AdminFeedPage({ searchParams }: { searchParams: { status?: string } }) {
  const status = searchParams.status || null
  const articles = getArticlesAdmin(status, 200)
  const counts = countByStatus()
  const c = (s: string) => counts.find((x) => x.status === s)?.c || 0

  return (
    <div>
      <div className="stats">
        <div>
          <strong>{c('published')}</strong>
          опубликовано
        </div>
        <div>
          <strong>{c('duplicate')}</strong>
          дубликатов
        </div>
        <div>
          <strong>{c('pending')}</strong>
          на проверке
        </div>
      </div>

      <div style={{ margin: '8px 0 16px' }}>
        <FetchButton />
      </div>

      <div className="tabs">
        {TABS.map((t) => (
          <Link key={t.key} href={t.key ? `/admin?status=${t.key}` : '/admin'} className={status === t.key ? 'active' : ''}>
            {t.label}
          </Link>
        ))}
      </div>

      {articles.length === 0 ? (
        <div className="empty-state">
          Новостей нет. Добавьте источники на странице «Источники» и нажмите «Обновить все источники».
        </div>
      ) : (
        <table className="admin-table">
          <thead>
            <tr>
              <th style={{ width: '50%' }}>Заголовок</th>
              <th>Источник</th>
              <th>Дата</th>
              <th>Статус</th>
              <th>Действия</th>
            </tr>
          </thead>
          <tbody>
            {articles.map((a) => (
              <tr key={a.id}>
                <td>
                  <div>{a.title}</div>
                  <div className="muted small">
                    {a.dedup_score !== null && <>схожесть: {a.dedup_score} </>}
                    {a.duplicate_of && <>· похожа на новость #{a.duplicate_of}</>}
                  </div>
                </td>
                <td className="small">
                  {a.source_name}
                  <br />
                  <a className="muted" href={a.original_url} target="_blank" rel="noopener noreferrer">
                    оригинал ↗
                  </a>
                </td>
                <td className="small muted">{formatDate(a.published_at || a.fetched_at)}</td>
                <td>
                  <span className={`badge ${a.status}`}>{STATUS_LABEL[a.status] || a.status}</span>
                </td>
                <td>
                  {a.status !== 'published' && (
                    <form action={publishArticle.bind(null, a.id)} className="inline">
                      <button type="submit" className="secondary">
                        Опубликовать
                      </button>
                    </form>
                  )}{' '}
                  {a.status !== 'duplicate' && (
                    <form action={markDuplicateArticle.bind(null, a.id)} className="inline">
                      <button type="submit" className="secondary">
                        В дубликаты
                      </button>
                    </form>
                  )}{' '}
                  <form action={deleteArticleAction.bind(null, a.id)} className="inline">
                    <button type="submit" className="danger">
                      Удалить
                    </button>
                  </form>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  )
}
