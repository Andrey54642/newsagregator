/**
 * Дедупликация новостей по заголовку.
 * Сравниваем по двум метрикам и берём максимум:
 *  1. Жаккард по значимым словам (устойчива к перестановке слов)
 *  2. Коэффициент Сёренсена по буквенным биграммам (устойчива к мелким правкам)
 */

const STOPWORDS = new Set(
  (
    'и в во не что он на я с со как а то все она так его но да ты к у же вы за бы по ' +
    'только ее мне было вот от меня еще нет о из ему теперь когда даже ну вдруг ли если ' +
    'уже или ни быть был него до вас нибудь опять уж вам ведь там потом себя ничего ей ' +
    'может они тут где есть надо ней для мы тебя их чем была сам чтоб без будто чего раз ' +
    'тоже себе под будет ж тогда кто этот того потому этого какой совсем ним здесь этом ' +
    'один почти мой тем чтобы нее сейчас были куда зачем всех никогда можно при наконец ' +
    'два об другой хоть после над больше тот через эти нас про всего них какая много разве ' +
    'три эту моя впрочем хорошо свою этой перед иногда лучше чуть том нельзя такой им ' +
    'более всегда конечно всю между это этот эта эти the a an of to in is are was and or ' +
    'for on with at by from as it this that'
  ).split(' ')
)

export function normalizeTitle(title: string): string {
  return title
    .toLowerCase()
    .replace(/ё/g, 'е')
    .replace(/[^a-zа-я0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function significantWords(normalized: string): Set<string> {
  return new Set(normalized.split(' ').filter((w) => w.length > 1 && !STOPWORDS.has(w)))
}

function jaccard(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 || b.size === 0) return 0
  let inter = 0
  for (const w of a) if (b.has(w)) inter++
  return inter / (a.size + b.size - inter)
}

function bigrams(s: string): Map<string, number> {
  const m = new Map<string, number>()
  if (s.length < 2) return m
  for (let i = 0; i < s.length - 1; i++) {
    const g = s.slice(i, i + 2)
    if (g.includes(' ')) continue
    m.set(g, (m.get(g) || 0) + 1)
  }
  return m
}

function diceBigrams(a: string, b: string): number {
  if (a.length < 2 || b.length < 2) return 0
  const ga = bigrams(a)
  const gb = bigrams(b)
  let inter = 0
  for (const [g, c] of ga) {
    const c2 = gb.get(g)
    if (c2) inter += Math.min(c, c2)
  }
  const totalA = [...ga.values()].reduce((s, c) => s + c, 0)
  const totalB = [...gb.values()].reduce((s, c) => s + c, 0)
  return totalA + totalB === 0 ? 0 : (2 * inter) / (totalA + totalB)
}

/** Схожесть двух заголовков: 0 (разные) .. 1 (одинаковые) */
export function titleSimilarity(a: string, b: string): number {
  const na = normalizeTitle(a)
  const nb = normalizeTitle(b)
  if (!na || !nb) return 0
  if (na === nb) return 1
  const words = jaccard(significantWords(na), significantWords(nb))
  const grams = diceBigrams(na, nb)
  return Math.max(words, grams)
}

export interface DedupResult {
  duplicate: boolean
  score: number
  duplicateOf: number | null
  matchedTitle: string | null
}

export function findDuplicate(
  title: string,
  candidates: { id: number; title: string }[],
  threshold: number
): DedupResult {
  let bestScore = 0
  let bestId: number | null = null
  let bestTitle: string | null = null
  for (const c of candidates) {
    const s = titleSimilarity(title, c.title)
    if (s > bestScore) {
      bestScore = s
      bestId = c.id
      bestTitle = c.title
    }
  }
  if (bestScore >= threshold && bestId !== null) {
    return { duplicate: true, score: bestScore, duplicateOf: bestId, matchedTitle: bestTitle }
  }
  return { duplicate: false, score: bestScore, duplicateOf: null, matchedTitle: null }
}
