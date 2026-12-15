export const SITE_NAME = process.env.SITE_NAME || 'Новости'
export const SITE_URL = (process.env.SITE_URL || 'http://localhost:3000').replace(/\/+$/, '')

export const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'admin123'
export const SESSION_SECRET = process.env.SESSION_SECRET || 'dev-session-secret'
export const CRON_SECRET = process.env.CRON_SECRET || 'dev-cron-secret'

/** Сколько новостей брать из одного источника за один проход */
export const FETCH_LIMIT_PER_SOURCE = 50

/** С окна дней сравниваем новости на дубликаты */
export const DEDUP_WINDOW_DAYS = 14

/** Порог схожести заголовков (0..1): >= — дубликат, < — публикуем */
export const DEDUP_THRESHOLD = 0.6

/** Новостей на страницу */
export const PAGE_SIZE = 50

/**
 * Соцсети сайта — замените на адреса ваших сообществ.
 * Используются в подвале и в разметке Organization (sameAs).
 */
export const SOCIAL_LINKS = {
  telegram: 'https://t.me/news_aggregator_ru',
  vk: 'https://vk.com/news_aggregator_ru',
  instagram: 'https://www.instagram.com/news_aggregator_ru',
  facebook: 'https://www.facebook.com/news.aggregator.ru',
}

export const sessionCookieName = 'news_session'
