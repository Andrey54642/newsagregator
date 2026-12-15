declare module '@mozilla/readability' {
  export interface ReadabilityArticle {
    title: string
    content: string
    textContent: string
    excerpt: string | null
    byline: string | null
    dir: string
    siteName: string | null
    lang: string | null
  }
  export class Readability {
    constructor(doc: Document, options?: Record<string, unknown>)
    parse(): ReadabilityArticle | null
  }
}
