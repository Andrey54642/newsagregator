import { DatabaseSync } from 'node:sqlite'
import path from 'node:path'
import fs from 'node:fs'

export interface Source {
  id: number
  name: string
  feed_url: string
  site_url: string | null
  active: number
  last_fetched_at: string | null
  last_status: string | null
  created_at: string
}

export interface Article {
  id: number
  source_id: number
  source_name?: string
  source_site_url?: string | null
  title: string
  slug: string
  summary: string | null
  content: string | null
  image_url: string | null
  original_url: string
  url_key: string
  category: string | null
  category_slug: string | null
  author: string | null
  published_at: string | null
  fetched_at: string
  status: 'published' | 'duplicate' | 'pending'
  dedup_score: number | null
  duplicate_of: number | null
}

const dataDir = path.join(process.cwd(), 'data')
if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true })

const db = new DatabaseSync(path.join(dataDir, 'news.db'))

db.exec(`
PRAGMA journal_mode = WAL;

CREATE TABLE IF NOT EXISTS sources (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  feed_url TEXT NOT NULL UNIQUE,
  site_url TEXT,
  active INTEGER NOT NULL DEFAULT 1,
  last_fetched_at TEXT,
  last_status TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS articles (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  source_id INTEGER NOT NULL REFERENCES sources(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  summary TEXT,
  content TEXT,
  image_url TEXT,
  original_url TEXT NOT NULL,
  url_key TEXT NOT NULL UNIQUE,
  category TEXT,
  category_slug TEXT,
  author TEXT,
  published_at TEXT,
  fetched_at TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'published',
  dedup_score REAL,
  duplicate_of INTEGER REFERENCES articles(id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_articles_status_time ON articles(status, published_at DESC);
CREATE INDEX IF NOT EXISTS idx_articles_time ON articles(published_at DESC);
CREATE INDEX IF NOT EXISTS idx_articles_category ON articles(category_slug);
CREATE INDEX IF NOT EXISTS idx_articles_duplicate_of ON articles(duplicate_of);
`)

function n(v: unknown) {
  return v === undefined ? null : (v as string | number | null)
}

// ---------- Источники ----------

export function getSources(): Source[] {
  return db.prepare('SELECT * FROM sources ORDER BY name').all() as unknown as Source[]
}

export function getSource(id: number): Source | undefined {
  return db.prepare('SELECT * FROM sources WHERE id = ?').get(id) as unknown as Source | undefined
}

export function getActiveSources(): Source[] {
  return db.prepare('SELECT * FROM sources WHERE active = 1 ORDER BY name').all() as unknown as Source[]
}

export function insertSource(name: string, feedUrl: string, siteUrl: string | null): number {
  const r = db
    .prepare('INSERT OR IGNORE INTO sources (name, feed_url, site_url, created_at) VALUES (?, ?, ?, ?)')
    .run(name, feedUrl, n(siteUrl), new Date().toISOString())
  return Number(r.lastInsertRowid)
}

export function setSourceActive(id: number, active: boolean) {
  db.prepare('UPDATE sources SET active = ? WHERE id = ?').run(active ? 1 : 0, id)
}

export function deleteSource(id: number) {
  db.prepare('DELETE FROM sources WHERE id = ?').run(id)
}

export function touchSource(id: number, status: string) {
  db.prepare('UPDATE sources SET last_fetched_at = ?, last_status = ? WHERE id = ?').run(
    new Date().toISOString(),
    status,
    id
  )
}

// ---------- Новости ----------

export interface ArticleInsert {
  source_id: number
  title: string
  slug: string
  summary: string | null
  content: string | null
  image_url: string | null
  original_url: string
  url_key: string
  category: string | null
  category_slug: string | null
  author: string | null
  published_at: string | null
  status: string
  dedup_score: number | null
  duplicate_of: number | null
}

export function insertArticle(a: ArticleInsert): number {
  const r = db
    .prepare(
      `INSERT INTO articles
       (source_id, title, slug, summary, content, image_url, original_url, url_key,
        category, category_slug, author, published_at, fetched_at, status, dedup_score, duplicate_of)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      a.source_id,
      a.title,
      a.slug,
      n(a.summary),
      n(a.content),
      n(a.image_url),
      a.original_url,
      a.url_key,
      n(a.category),
      n(a.category_slug),
      n(a.author),
      n(a.published_at),
      new Date().toISOString(),
      a.status,
      n(a.dedup_score),
      n(a.duplicate_of)
    )
  return Number(r.lastInsertRowid)
}

export function findArticleIdByUrlKey(urlKey: string): number | undefined {
  const row = db.prepare('SELECT id FROM articles WHERE url_key = ?').get(urlKey) as { id: number } | undefined
  return row?.id
}

export function slugExists(slug: string): boolean {
  return !!db.prepare('SELECT 1 FROM articles WHERE slug = ?').get(slug)
}

/** Кандидаты на дедупликацию: опубликованные новости за последние N дней */
export function getDedupCandidates(days: number, limit = 3000): { id: number; title: string }[] {
  const rows = db
    .prepare(
      `SELECT id, title, COALESCE(published_at, fetched_at) AS t
       FROM articles WHERE status = 'published'
       ORDER BY id DESC LIMIT ?`
    )
    .all(limit) as unknown as { id: number; title: string; t: string }[]
  const cutoff = Date.now() - days * 24 * 60 * 60 * 1000
  return rows.filter((r) => Date.parse(r.t) >= cutoff)
}

export function getArticlesPublic(page: number, size: number): Article[] {
  return db
    .prepare(
      `SELECT a.*, s.name AS source_name, s.site_url AS source_site_url
       FROM articles a JOIN sources s ON s.id = a.source_id
       WHERE a.status = 'published'
       ORDER BY COALESCE(a.published_at, a.fetched_at) DESC
       LIMIT ? OFFSET ?`
    )
    .all(size, (page - 1) * size) as unknown as Article[]
}

export function countPublished(): number {
  return (db.prepare(`SELECT COUNT(*) AS c FROM articles WHERE status = 'published'`).get() as { c: number }).c
}

export function getArticleBySlug(slug: string): Article | undefined {
  return db
    .prepare(
      `SELECT a.*, s.name AS source_name, s.site_url AS source_site_url
       FROM articles a JOIN sources s ON s.id = a.source_id
       WHERE a.slug = ? AND a.status = 'published'`
    )
    .get(slug) as unknown as Article | undefined
}

export function getLatestByCategory(categorySlug: string, page: number, size: number): Article[] {
  return db
    .prepare(
      `SELECT a.*, s.name AS source_name, s.site_url AS source_site_url
       FROM articles a JOIN sources s ON s.id = a.source_id
       WHERE a.status = 'published' AND a.category_slug = ?
       ORDER BY COALESCE(a.published_at, a.fetched_at) DESC
       LIMIT ? OFFSET ?`
    )
    .all(categorySlug, size, (page - 1) * size) as unknown as Article[]
}

export function countByCategory(categorySlug: string): number {
  return (
    db
      .prepare(`SELECT COUNT(*) AS c FROM articles WHERE status = 'published' AND category_slug = ?`)
      .get(categorySlug) as { c: number }
  ).c
}

export function getCategories(): { name: string; slug: string; count: number }[] {
  return db
    .prepare(
      `SELECT category AS name, category_slug AS slug, COUNT(*) AS count
       FROM articles WHERE status = 'published' AND category_slug IS NOT NULL
       GROUP BY category_slug ORDER BY count DESC LIMIT 10`
    )
    .all() as unknown as { name: string; slug: string; count: number }[]
}

export function getRelated(categorySlug: string | null, excludeId: number, limit = 5): Article[] {
  if (!categorySlug) {
    return db
      .prepare(
        `SELECT a.*, s.name AS source_name FROM articles a JOIN sources s ON s.id = a.source_id
         WHERE a.status = 'published' AND a.id != ? ORDER BY a.id DESC LIMIT ?`
      )
      .all(excludeId, limit) as unknown as Article[]
  }
  return db
    .prepare(
      `SELECT a.*, s.name AS source_name FROM articles a JOIN sources s ON s.id = a.source_id
       WHERE a.status = 'published' AND a.id != ? AND a.category_slug = ?
       ORDER BY a.id DESC LIMIT ?`
    )
    .all(excludeId, categorySlug, limit) as unknown as Article[]
}

// ---------- Админка ----------

export function getArticlesAdmin(status: string | null, limit = 200): Article[] {
  if (status && ['published', 'duplicate', 'pending'].includes(status)) {
    return db
      .prepare(
        `SELECT a.*, s.name AS source_name FROM articles a JOIN sources s ON s.id = a.source_id
         WHERE a.status = ? ORDER BY a.id DESC LIMIT ?`
      )
      .all(status, limit) as unknown as Article[]
  }
  return db
    .prepare(
      `SELECT a.*, s.name AS source_name FROM articles a JOIN sources s ON s.id = a.source_id
       ORDER BY a.id DESC LIMIT ?`
    )
    .all(limit) as unknown as Article[]
}

export function countByStatus(): { status: string; c: number }[] {
  return db.prepare('SELECT status, COUNT(*) AS c FROM articles GROUP BY status').all() as unknown as {
    status: string
    c: number
  }[]
}

export function setArticleStatus(id: number, status: string) {
  db.prepare('UPDATE articles SET status = ? WHERE id = ?').run(status, id)
}

export function deleteArticle(id: number) {
  db.prepare('DELETE FROM articles WHERE id = ?').run(id)
}

/** Опубликованные новости без текста — для дозаполнения со страниц оригиналов */
export function getArticlesMissingText(limit = 10): { id: number; original_url: string }[] {
  return db
    .prepare(
      `SELECT id, original_url FROM articles
       WHERE status = 'published' AND COALESCE(content, '') = '' AND COALESCE(summary, '') = ''
       ORDER BY id DESC LIMIT ?`
    )
    .all(limit) as unknown as { id: number; original_url: string }[]
}

export function updateArticleText(id: number, content: string | null, summary: string | null) {
  db.prepare('UPDATE articles SET content = ?, summary = COALESCE(?, summary) WHERE id = ?').run(
    content,
    summary,
    id
  )
}

export function getArticleTitle(id: number): string | undefined {
  const row = db.prepare('SELECT title FROM articles WHERE id = ?').get(id) as { title: string } | undefined
  return row?.title
}

// ---------- SEO ----------

export function searchArticles(query: string, limit = 30): Article[] {
  const escaped = query.replace(/[\\%_]/g, (m) => `\\${m}`)
  return db
    .prepare(
      `SELECT a.*, s.name AS source_name, s.site_url AS source_site_url
       FROM articles a JOIN sources s ON s.id = a.source_id
       WHERE a.status = 'published'
         AND (a.title LIKE ? ESCAPE '\\' OR a.summary LIKE ? ESCAPE '\\')
       ORDER BY COALESCE(a.published_at, a.fetched_at) DESC
       LIMIT ?`
    )
    .all(`%${escaped}%`, `%${escaped}%`, limit) as unknown as Article[]
}

export function getSitemapArticles(limit = 5000): { slug: string; updated: string; image_url: string | null }[] {
  return db
    .prepare(
      `SELECT slug, COALESCE(published_at, fetched_at) AS updated, image_url
       FROM articles WHERE status = 'published' ORDER BY id DESC LIMIT ?`
    )
    .all(limit) as unknown as { slug: string; updated: string; image_url: string | null }[]
}

export function getNewsSitemapArticles(hours = 48, limit = 1000): Article[] {
  const cutoff = new Date(Date.now() - hours * 60 * 60 * 1000).toISOString()
  return db
    .prepare(
      `SELECT a.*, s.name AS source_name FROM articles a JOIN sources s ON s.id = a.source_id
       WHERE a.status = 'published' AND COALESCE(a.published_at, a.fetched_at) >= ?
       ORDER BY a.published_at DESC LIMIT ?`
    )
    .all(cutoff, limit) as unknown as Article[]
}

export function getFeedArticles(limit = 50): Article[] {
  return db
    .prepare(
      `SELECT a.*, s.name AS source_name FROM articles a JOIN sources s ON s.id = a.source_id
       WHERE a.status = 'published' ORDER BY COALESCE(a.published_at, a.fetched_at) DESC LIMIT ?`
    )
    .all(limit) as unknown as Article[]
}

export default db
