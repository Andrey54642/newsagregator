import type { Metadata, Viewport } from 'next'
import Link from 'next/link'
import { SITE_NAME, SITE_URL, SOCIAL_LINKS } from '@/lib/config'
import { getCategories } from '@/lib/db'
import './globals.css'

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: `${SITE_NAME} — главные новости`,
    template: `%s — ${SITE_NAME}`,
  },
  description: 'Актуальные новости со всего мира: краткие сводки из проверенных источников с ссылками на оригиналы.',
  robots: {
    index: true,
    follow: true,
    googleBot: {
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  openGraph: {
    siteName: SITE_NAME,
    locale: 'ru_RU',
    type: 'website',
  },
}

export const viewport: Viewport = {
  themeColor: '#ffffff',
  width: 'device-width',
  initialScale: 1,
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const categories = getCategories()

  const orgJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: SITE_NAME,
    url: SITE_URL,
    sameAs: Object.values(SOCIAL_LINKS),
  }

  return (
    <html lang="ru">
      <head>
        <link rel="alternate" type="application/rss+xml" title={`${SITE_NAME} — RSS`} href="/feed.xml" />
      </head>
      <body>
        <div className="topline">
          <div className="container">
            <time dateTime={new Date().toISOString()}>
              {new Intl.DateTimeFormat('ru-RU', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(new Date())}
            </time>
            <span>Агрегатор новостей из проверенных источников</span>
          </div>
        </div>
        <header className="site-header">
          <div className="container">
            <div className="header-row">
              <Link href="/" className="site-title">
                {SITE_NAME}
              </Link>
              <form action="/search" method="get" className="search-form">
                <input type="text" name="q" placeholder="Поиск" aria-label="Поиск по сайту" />
              </form>
            </div>
            <nav className="site-nav" aria-label="Рубрики">
              {categories.map((c) => (
                <Link key={c.slug} href={`/category/${c.slug}`}>
                  {c.name}
                </Link>
              ))}
            </nav>
          </div>
        </header>
        <main className="container">
          <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(orgJsonLd) }} />
          {children}
        </main>
        <footer className="site-footer">
          <div className="container">
            <span>© {new Date().getFullYear()} {SITE_NAME}</span>
            <Link href="/about">О сайте</Link>
            <a href="/feed.xml">RSS-лента</a>
            <Link href="/admin" rel="nofollow">
              Админ-панель
            </Link>
          </div>
          <div className="container footer-social">
            <a href={SOCIAL_LINKS.telegram} target="_blank" rel="noopener">
              Telegram
            </a>
            <a href={SOCIAL_LINKS.vk} target="_blank" rel="noopener">
              ВКонтакте
            </a>
            <a href={SOCIAL_LINKS.instagram} target="_blank" rel="noopener nofollow">
              Instagram
            </a>
            <a href={SOCIAL_LINKS.facebook} target="_blank" rel="noopener nofollow">
              Facebook
            </a>
          </div>
          <div className="container footer-disclaimer">
            * Instagram и Facebook принадлежат компании Meta Platforms Inc., деятельность которой признана
            экстремистской и запрещена на территории Российской Федерации
          </div>
        </footer>
      </body>
    </html>
  )
}
