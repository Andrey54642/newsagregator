import { insertSource, getSources } from '../src/lib/db'
import { fetchAll } from '../src/lib/importer'

const arg = process.argv[2]

if (arg === 'seed') {
  insertSource('Lenta Top7', 'https://lenta.ru/rss/top7', 'https://lenta.ru')
  insertSource('Lenta News', 'https://lenta.ru/rss/news', 'https://lenta.ru')
  console.log('sources seeded')
} else if (arg === 'fixture') {
  // локальные тестовые ленты (с пересечением)
  insertSource('Fixture A', 'http://127.0.0.1:8799/feed-a.xml', 'http://127.0.0.1:8799')
  insertSource('Fixture B', 'http://127.0.0.1:8799/feed-b.xml', 'http://127.0.0.1:8799')
  console.log('fixture sources seeded')
} else if (arg === 'run') {
  void (async () => {
    const res = await fetchAll()
    console.log(JSON.stringify(res, null, 2))
  })()
} else if (arg === 'list') {
  console.log(JSON.stringify(getSources(), null, 2))
}
