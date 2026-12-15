import Link from 'next/link'

export const metadata = {
  title: 'Страница не найдена',
  robots: { index: false },
}

export default function NotFound() {
  return (
    <div className="empty-state">
      <h1>404</h1>
      <p>Такой страницы не существует.</p>
      <p>
        <Link href="/">← На главную</Link>
      </p>
    </div>
  )
}
