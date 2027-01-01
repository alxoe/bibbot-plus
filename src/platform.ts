import { isSafari } from './safari.js'

// Firefox für Android hat keine Symbolleiste: Erweiterungen stehen dort im
// Menü, und das Popup liegt als eigene Seite über dem Browser
export const isAndroid = () => /\bAndroid\b/.test(navigator.userAgent)

// So findet man das BibBot-Popup
export const getPopupHint = () => {
  if (isAndroid()) {
    return 'Firefox-Menü, dann „Erweiterungen“ und „BibBot Plus“'
  }
  return isSafari() && navigator.maxTouchPoints > 0
    ? 'Menü neben der Adresse, dann „BibBot Plus“'
    : 'BibBot-Symbol im Browser'
}
