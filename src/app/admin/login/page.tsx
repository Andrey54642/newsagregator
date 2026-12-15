import type { Metadata } from 'next'
import { login } from '@/lib/actions'

export const metadata: Metadata = {
  title: 'Вход в админ-панель',
  robots: { index: false, follow: false },
}

export const dynamic = 'force-dynamic'

export default function LoginPage({ searchParams }: { searchParams: { error?: string } }) {
  return (
    <div className="login-box">
      <h1>Вход</h1>
      {searchParams.error && <div className="notice error">Неверный пароль.</div>}
      <form action={login} className="stack">
        <label>
          Пароль
          <input type="password" name="password" required autoFocus />
        </label>
        <button type="submit">Войти</button>
      </form>
    </div>
  )
}
