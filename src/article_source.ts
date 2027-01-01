import { ArticleSource, GeniosResultCandidate } from './types.js'

// Genios nennt /document/<Kennung> selbst die dauerhafte Adresse. Angaben zur
// Suche dahinter gehören nicht dazu.
const cleanUrl = (href: string): string | null => {
  let url: URL
  try {
    url = new URL(href)
  } catch {
    return null
  }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') {
    return null
  }
  return /^\/document\/[^/]+$/.test(url.pathname)
    ? `${url.origin}${url.pathname}`
    : url.href
}

export const makeArticleSource = (
  library: string,
  result: GeniosResultCandidate | null,
): ArticleSource | null => {
  const url = result ? cleanUrl(result.href) : null
  return url === null
    ? null
    : { library, title: result.title.replace(/\s+/g, ' ').trim(), url }
}

const getWords = (text: string) =>
  text.toLowerCase().match(/[\p{L}\p{N}]+/gu) || []

// Die Überschrift enthält oft noch eine Dachzeile oder der Titel einen Zusatz.
// Bei weniger als drei Wörtern wäre „enthalten“ zu ungenau.
const isPartOf = (part: string[], whole: string[]) =>
  part.length >= 3 && ` ${whole.join(' ')} `.includes(` ${part.join(' ')} `)

export const isSameTitle = (title: string, headings: string[]): boolean => {
  const words = getWords(title)
  return headings.some((heading) => {
    const other = getWords(heading)
    return (
      other.length > 0 &&
      (words.join(' ') === other.join(' ') ||
        isPartOf(words, other) ||
        isPartOf(other, words))
    )
  })
}
