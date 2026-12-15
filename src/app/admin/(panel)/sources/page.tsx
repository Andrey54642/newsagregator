import FetchButton from '@/components/admin/FetchButton'
import { addSource, deleteSourceAction, toggleSource } from '@/lib/actions'
import { getSources } from '@/lib/db'
import { formatDate } from '@/lib/text'

export default function SourcesPage({ searchParams }: { searchParams: { error?: string; added?: string } }) {
  const sources = getSources()

  return (
    <div>
      <h1 style={{ fontSize: 22, letterSpacing: '-0.02em' }}>Источники новостей</h1>
      <p className="muted small">
        Добавьте RSS-ленты новостных сайтов. Система будет периодически забирать новости, отсеивать уже
        опубликованные и дубликаты, а новые выставлять на сайт со ссылкой на оригинал.
      </p>

      {searchParams.error === 'empty' && <div className="notice error">Заполните название и URL ленты.</div>}
      {searchParams.error === 'url' && <div className="notice error">Некорректный URL ленты.</div>}
      {searchParams.added && <div className="notice">Источник добавлен.</div>}

      <h2 style={{ fontSize: 16 }}>Добавить источник</h2>
      <form action={addSource} className="stack">
        <label>
          Название источника
          <input type="text" name="name" placeholder="Лента.ру" required />
        </label>
        <label>
          URL RSS-ленты
          <input type="url" name="feed_url" placeholder="https://lenta.ru/rss/news" required />
        </label>
        <label>
          URL сайта (необязательно)
          <input type="url" name="site_url" placeholder="https://lenta.ru" />
        </label>
        <div>
          <button type="submit">Добавить</button>
        </div>
      </form>

      <h2 style={{ fontSize: 16 }}>Подключённые источники ({sources.length})</h2>
      {sources.length === 0 ? (
        <div className="empty-state">Источников пока нет.</div>
      ) : (
        <table className="admin-table">
          <thead>
            <tr>
              <th>Название</th>
              <th>Лента</th>
              <th>Последнее обновление</th>
              <th>Статус</th>
              <th>Действия</th>
            </tr>
          </thead>
          <tbody>
            {sources.map((s) => (
              <tr key={s.id}>
                <td>
                  {s.site_url ? (
                    <a href={s.site_url} target="_blank" rel="noopener noreferrer">
                      {s.name}
                    </a>
                  ) : (
                    s.name
                  )}
                </td>
                <td className="small">
                  <a className="muted" href={s.feed_url} target="_blank" rel="noopener noreferrer">
                    {s.feed_url}
                  </a>
                </td>
                <td className="small muted">
                  {s.last_fetched_at ? formatDate(s.last_fetched_at) : 'ещё не обновлялся'}
                  {s.last_status && (
                    <>
                      <br />
                      {s.last_status}
                    </>
                  )}
                </td>
                <td>
                  <span className={`badge ${s.active ? 'published' : 'duplicate'}`}>
                    {s.active ? 'активен' : 'выключен'}
                  </span>
                </td>
                <td>
                  <form action={toggleSource.bind(null, s.id, !s.active)} className="inline">
                    <button type="submit" className="secondary">
                      {s.active ? 'Выключить' : 'Включить'}
                    </button>
                  </form>{' '}
                  <form action={deleteSourceAction.bind(null, s.id)} className="inline">
                    <button type="submit" className="danger">
                      Удалить
                    </button>
                  </form>{' '}
                  <FetchButton sourceId={s.id} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  )
}
