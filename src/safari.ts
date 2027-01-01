import * as browser from 'webextension-polyfill'

// Besonderheiten von Safari auf iPhone, iPad und Mac

export const isSafari = () =>
  browser.runtime.getURL('').startsWith('safari-web-extension:')

type Injection = { result?: unknown; error?: unknown }

// Chrome und Firefox brechen mit einem Fehler ab, wenn die Seite wechselt,
// während BibBot sie liest. Safari liefert stattdessen ein leeres Ergebnis mit
// der Angabe „error“, oft in der Sprache des Geräts. Ohne diese Prüfung hieße
// ein Seitenwechsel „Artikel nicht gefunden“.
export const resultOf = <T>(injections: Injection[], needsResult = true): T => {
  const [injection] = injections
  if (isSafari() && (!injection || injection.error)) {
    if (/does not have access/i.test(String(injection?.error))) {
      throw new Error(NO_ACCESS)
    }
    if (needsResult) {
      throw new Error('frame was removed')
    }
  }
  return injection?.result as T
}

const NO_ACCESS =
  'Safari erlaubt BibBot den Zugriff auf die Bibliothek noch nicht. Bitte in den BibBot-Einstellungen auf „Speichern“ tippen und den Zugriff erlauben, danach diese Seite neu laden.'

// Safari fragt auch für die Adressen nach, die in „host_permissions“ stehen.
// Chrome und Firefox erteilen sie schon bei der Installation.
export const getNeededOrigins = (providerPermissions: string[] = []) =>
  isSafari()
    ? [
        ...providerPermissions,
        ...(browser.runtime.getManifest().host_permissions || []),
      ]
    : providerPermissions

// Liefert eine Meldung, wenn Safari den Zugriff noch nicht erlaubt
export const findMissingAccess = async (
  origins: string[],
): Promise<string | null> => {
  if (!isSafari()) {
    return null
  }
  return (await browser.permissions.contains({ origins })) ? null : NO_ACCESS
}

// Safari beendet das Hintergrundskript nach zwei Minuten, wenn es in dieser
// Zeit nichts über die Verbindung zur Zeitungsseite geschickt hat. Andere
// Aufrufe zählen dort nicht.
const KEEP_ALIVE_INTERVAL = 20 * 1000

export const startKeepAlive = (send: () => void) => {
  if (!isSafari()) {
    return undefined
  }
  const timer = setInterval(send, KEEP_ALIVE_INTERVAL)
  return () => clearInterval(timer)
}
