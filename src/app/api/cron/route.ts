import { NextRequest, NextResponse } from 'next/server'
import { CRON_SECRET } from '@/lib/config'
import { fetchAll } from '@/lib/importer'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

/**
 * Плановое обновление новостей.
 * Вызывайте по расписанию (планировщик Windows / cron):
 *   GET /api/cron?token=CRON_SECRET
 */
export async function GET(req: NextRequest) {
  const token = req.nextUrl.searchParams.get('token')
  if (!token || token !== CRON_SECRET) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 })
  }

  try {
    const result = await fetchAll()
    return NextResponse.json({ ok: true, ...result })
  } catch (e) {
    return NextResponse.json(
      { ok: false, error: e instanceof Error ? e.message : 'unknown' },
      { status: 500 }
    )
  }
}
