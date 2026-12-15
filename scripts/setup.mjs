import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'

const root = process.cwd()
const envPath = path.join(root, '.env')

if (fs.existsSync(envPath)) {
  console.log('Файл .env уже существует — пропускаю.')
  process.exit(0)
}

const random = () => crypto.randomBytes(32).toString('hex')

const env = `# Базовый URL сайта (для canonical, sitemap, Open Graph)
SITE_URL=https://news-aggregator.ru

# Название сайта
SITE_NAME=News Aggregator

# Пароль входа в админ-панель (/admin) — ОБЯЗАТЕЛЬНО смените
ADMIN_PASSWORD=admin123

# Секретные ключи
SESSION_SECRET=${random()}
CRON_SECRET=${random()}
`

fs.writeFileSync(envPath, env, 'utf8')
fs.mkdirSync(path.join(root, 'data'), { recursive: true })

console.log('Создан файл .env и папка data/')
console.log('Пароль админки по умолчанию: admin123 — смените его в .env')
