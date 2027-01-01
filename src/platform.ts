// Firefox für Android hat keine Symbolleiste: Erweiterungen stehen dort im
// Menü, und das Popup liegt als eigene Seite über dem Browser
export const isAndroid = () => /\bAndroid\b/.test(navigator.userAgent)

// So findet man das BibBot-Popup
export const getPopupHint = () =>
  isAndroid()
    ? 'Firefox-Menü, dann „Erweiterungen“ und „BibBot Plus“'
    : 'BibBot-Symbol im Browser'
