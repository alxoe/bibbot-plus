import providers from './providers.js'

export type LibraryEntry = {
  place: string
  name: string
  provider: string
  // Name im Auswahlfeld eines gemeinsamen Logins (z. B. eBibliotheken Hessen)
  city?: string
  hint?: string
}

// Bibliotheken, deren Ort sich nicht aus dem Namen ablesen lässt
const PLACES: { [name: string]: string } = {
  'Leipziger Städtische Bibliotheken': 'Leipzig',
  'Städtischen Bibliotheken Dresden eBibo': 'Dresden',
  'Staats- und Universitätsbibliothek Dresden': 'Dresden',
  'Liechtensteinische Landesbibliothek': 'Liechtenstein',
  'OÖ Landesbibliothek': 'Linz',
  'VÖBB - Verbund der öffenlichen Bibliotheken Berlins': 'Berlin',
  'Stadtbibliothek Nürnberg im Bildungscampus': 'Nürnberg',
  'Münchner Stadtbibliothek': 'München',
  'Bayerische Staatsbibliothek': 'München',
  'WISO – Die Datenbank für Hochschulen': 'Hochschulen',
  'WISO – Die Datenbank für Hochschulen (SSO)': 'Hochschulen',
}

const getPlace = (name: string) =>
  PLACES[name] ||
  name.replace(
    /^.*?(bibliothek|bücherei|bücherhallen|mediothek|mediathek|hochschule|fernuni)\s+/i,
    '',
  )

const normalize = (text: string) =>
  text
    .toLowerCase()
    .replace(/ß/g, 'ss')
    .replace(/ä/g, 'ae')
    .replace(/ö/g, 'oe')
    .replace(/ü/g, 'ue')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')

const getWords = (text: string) => normalize(text).split(/[^a-z0-9]+/)

// „Munchen“ soll München genauso finden wie „Muenchen“
const withoutUmlauts = (text: string) =>
  text.normalize('NFD').replace(/[\u0300-\u036f]/g, '')

const compare = (a: LibraryEntry, b: LibraryEntry) =>
  a.place.localeCompare(b.place, 'de') || a.name.localeCompare(b.name, 'de')

export const getLibraries = (): LibraryEntry[] => {
  const entries: LibraryEntry[] = []
  for (const key in providers) {
    const provider = providers[key]
    const shared = Object.values(provider.options).find(
      ({ suggestions }) => suggestions,
    )
    if (shared) {
      shared.suggestions.forEach(({ city, name }) =>
        entries.push({
          place: city,
          name: name.replace(/^[^|]+\|\s*/, ''),
          provider: key,
          city: name,
          hint: provider.name,
        }),
      )
    } else {
      entries.push({
        place: getPlace(provider.name),
        name: provider.name,
        provider: key,
      })
    }
  }
  // Gleichnamige Einträge anhand der Login-Adresse unterscheiden
  entries.forEach((entry) => {
    const twin = entries.some(
      (other) =>
        other !== entry &&
        other.place === entry.place &&
        other.name === entry.name,
    )
    if (twin && !entry.hint) {
      entry.hint = entry.provider
    }
  })
  return entries.sort(compare)
}

export const getLabel = ({ place, name }: LibraryEntry) =>
  name.includes(place) || place === 'Hochschulen' ? name : `${place}: ${name}`

// Vorwärtssuche: Jedes getippte Wort muss am Anfang eines Wortes stehen
export const searchLibraries = (entries: LibraryEntry[], query: string) => {
  const parts = getWords(query).filter(Boolean)
  const start = normalize(query.trim())
  return entries
    .filter(({ place, name, hint }) => {
      const text = `${place} ${name} ${hint || ''}`
      const words = getWords(`${text} ${withoutUmlauts(text)}`)
      return parts.every((part) => words.some((word) => word.startsWith(part)))
    })
    .sort(
      (a, b) =>
        Number(normalize(b.place).startsWith(start)) -
          Number(normalize(a.place).startsWith(start)) || compare(a, b),
    )
}

export const findLibrary = (
  entries: LibraryEntry[],
  provider: string,
  city?: string,
) => {
  const matches = entries.filter((entry) => entry.provider === provider)
  if (!matches[0]?.city) {
    return matches[0]
  }
  const wanted = normalize((city || '').trim())
  if (!wanted) {
    return undefined
  }
  const byPlace = matches.filter(({ place }) => normalize(place) === wanted)
  return (
    matches.find((entry) => normalize(entry.city) === wanted) ||
    (byPlace.length === 1 ? byPlace[0] : undefined)
  )
}
