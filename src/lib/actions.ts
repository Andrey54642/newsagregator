'use server'

import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import { ADMIN_PASSWORD } from './config'
import { createSession, destroySession, isAuthed } from './auth'
import * as db from './db'
import { fetchAll } from './importer'

function requireAuth() {
  if (!isAuthed()) redirect('/admin/login')
}

function revalidateAll() {
  revalidatePath('/', 'layout')
}

// ---------- Авторизация ----------

export async function login(formData: FormData) {
  const password = String(formData.get('password') || '')
  if (password !== ADMIN_PASSWORD || !password) {
    redirect('/admin/login?error=1')
  }
  createSession()
  redirect('/admin')
}

export async function logout() {
  destroySession()
  redirect('/admin/login')
}

// ---------- Источники ----------

export async function addSource(formData: FormData) {
  requireAuth()
  const name = String(formData.get('name') || '').trim()
  const feedUrl = String(formData.get('feed_url') || '').trim()
  const siteUrl = String(formData.get('site_url') || '').trim() || null

  if (!name || !feedUrl) redirect('/admin/sources?error=empty')
  try {
    new URL(feedUrl)
  } catch {
    redirect('/admin/sources?error=url')
  }
  db.insertSource(name, feedUrl, siteUrl)
  revalidateAll()
  redirect('/admin/sources?added=1')
}

export async function toggleSource(id: number, active: boolean) {
  requireAuth()
  db.setSourceActive(id, active)
  revalidateAll()
  revalidatePath('/admin/sources')
}

export async function deleteSourceAction(id: number) {
  requireAuth()
  db.deleteSource(id)
  revalidateAll()
  revalidatePath('/admin/sources')
}

export interface FetchActionState {
  message: string
  done: boolean
}

/** Обновить ленты. sourceId не задан — все активные источники. */
export async function runFetch(
  sourceId: number | undefined,
  _prev: FetchActionState
): Promise<FetchActionState> {
  requireAuth()
  try {
    const { total, backfilled } = await fetchAll(sourceId)
    revalidateAll()
    return {
      done: true,
      message: `Готово: +${total.added} новых, ${total.duplicates} дубликатов, ${total.skipped} уже было в базе, ошибок: ${total.errors}. Дозаполнено текстом: ${backfilled}`,
    }
  } catch (e) {
    return {
      done: true,
      message: `Ошибка обновления: ${e instanceof Error ? e.message : 'неизвестная'}`,
    }
  }
}

// ---------- Новости ----------

export async function publishArticle(id: number) {
  requireAuth()
  db.setArticleStatus(id, 'published')
  revalidateAll()
  revalidatePath('/admin')
}

export async function markDuplicateArticle(id: number) {
  requireAuth()
  db.setArticleStatus(id, 'duplicate')
  revalidateAll()
  revalidatePath('/admin')
}

export async function deleteArticleAction(id: number) {
  requireAuth()
  db.deleteArticle(id)
  revalidateAll()
  revalidatePath('/admin')
}
