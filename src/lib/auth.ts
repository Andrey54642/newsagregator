import crypto from 'node:crypto'
import { cookies } from 'next/headers'
import { SESSION_SECRET, sessionCookieName } from './config'

function sign(value: string): string {
  return crypto.createHmac('sha256', SESSION_SECRET).update(value).digest('base64url')
}

export function isAuthed(): boolean {
  const store = cookies()
  const cookie = store.get(sessionCookieName)
  if (!cookie) return false
  const [payload, sig] = cookie.value.split('.')
  if (!payload || !sig) return false
  const expected = sign(payload)
  const a = Buffer.from(sig)
  const b = Buffer.from(expected)
  return a.length === b.length && crypto.timingSafeEqual(a, b) && payload === 'admin'
}

export function createSession() {
  const payload = 'admin'
  cookies().set(sessionCookieName, `${payload}.${sign(payload)}`, {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 24 * 7,
  })
}

export function destroySession() {
  cookies().delete(sessionCookieName)
}
