import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { isAuthed } from '@/lib/auth'
import { logout } from '@/lib/actions'

export const metadata: Metadata = {
  robots: { index: false, follow: false },
}

export const dynamic = 'force-dynamic'

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  if (!isAuthed()) redirect('/admin/login')

  return (
    <div>
      <div className="admin-bar">
        <span className="site-title">Админ-панель</span>
        <nav>
          <Link href="/admin">Лента</Link>
          <Link href="/admin/sources">Источники</Link>
          <Link href="/" target="_blank">
            Сайт ↗
          </Link>
        </nav>
        <form action={logout}>
          <button type="submit" className="secondary">
            Выйти
          </button>
        </form>
      </div>
      {children}
    </div>
  )
}
