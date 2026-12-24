import { requiresGeniosMatch } from './genios_match.js'
import { ArticleInfo } from './types.js'

// Die Datenbank hat geantwortet, aber der Artikel ist nicht dabei. Anders als
// bei anderen Fehlern gibt es im geöffneten Tab dann nichts zu erledigen.
export class NotFoundError extends Error {}

// Manche Artikel stehen Tage oder Wochen vor oder nach der gedruckten Ausgabe
// online, etwa bei der ZEIT
const WIDER_BEFORE = 30
const WIDER_AFTER = 14

const shiftDate = (value: string, days: number): string | null => {
  const match = value.match(/^(\d{2})\.(\d{2})\.(\d{4})$/)
  if (match === null) {
    return null
  }
  const date = new Date(+match[3], +match[2] - 1, +match[1] + days)
  return [
    String(date.getDate()).padStart(2, '0'),
    String(date.getMonth() + 1).padStart(2, '0'),
    date.getFullYear(),
  ].join('.')
}

// Größerer Zeitraum für einen zweiten Versuch. null, wenn es keinen Zeitraum
// gibt oder ein falscher Artikel herauskommen könnte: Nur eine wörtliche Suche
// oder der Abgleich mit dem Vorspann ist dafür genau genug.
export const widenSearch = (articleInfo: ArticleInfo): ArticleInfo | null => {
  const exact =
    requiresGeniosMatch(articleInfo) || /^".+"$/.test(articleInfo.query || '')
  if (!exact || !articleInfo.dateStart || !articleInfo.dateEnd) {
    return null
  }
  const dateStart = shiftDate(articleInfo.dateStart, -WIDER_BEFORE)
  const dateEnd = shiftDate(articleInfo.dateEnd, WIDER_AFTER)
  if (dateStart === null || dateEnd === null) {
    return null
  }
  return { ...articleInfo, dateStart, dateEnd }
}
