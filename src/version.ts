import * as browser from 'webextension-polyfill'

// Neue Versionen erscheinen als Release auf GitHub. Selbst geladene
// Erweiterungen aktualisieren sich nicht, deshalb fragt BibBot höchstens
// einmal am Tag bei GitHub nach. Dabei werden keine Nutzerdaten übertragen.
const RELEASE_API =
  'https://api.github.com/repos/alxoe/bibbot-plus/releases/latest'
const CHECK_INTERVAL = 24 * 60 * 60 * 1000
const RETRY_INTERVAL = 60 * 60 * 1000
const ALARM_NAME = 'checkVersion'
// Bei Installation aus dem Chrome Web Store trägt Chrome update_url selbst ins
// Manifest ein. Dann kommen neue Versionen nur von dort, GitHub bleibt außen vor.
export const FROM_STORE = 'update_url' in browser.runtime.getManifest()
// Firefox holt neue Versionen der signierten Erweiterung selbst (update_url)
const UPDATES_ITSELF =
  FROM_STORE || typeof browser.runtime.getBrowserInfo === 'function'

export type VersionState = {
  current: string
  latest: string | null
  checkedAt: number
  updateAvailable: boolean
  failed?: boolean
}

export const isNewer = (candidate: string, current: string): boolean => {
  const a = candidate.split('.').map(Number)
  const b = current.split('.').map(Number)
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    const diff = (a[i] || 0) - (b[i] || 0)
    if (diff !== 0) {
      return diff > 0
    }
  }
  return false
}

export const parseTag = (tag: unknown): string | null =>
  (typeof tag === 'string' &&
    tag.match(/^(?:(?:plus|hessen)-|v)?(\d+(?:\.\d+)*)$/)?.[1]) ||
  null

// Auch Einstellungen und Popup prüfen die Version und dürfen das „!“ nicht
// überschreiben, deshalb liegt der Zustand im gemeinsamen Sitzungsspeicher
export const reserveBadge = (inUse: boolean) =>
  chrome.storage.session.set({ badgeInUse: inUse })

const showBadge = async (updateAvailable: boolean) => {
  await browser.action.setBadgeText({ text: updateAvailable ? '1' : '' })
  if (updateAvailable) {
    await browser.action.setBadgeBackgroundColor({ color: '#d00000' })
    await browser.action.setBadgeTextColor?.({ color: '#ffffff' })
  }
}

export const checkVersion = async (force = false): Promise<VersionState> => {
  const current = browser.runtime.getManifest().version
  const { checkUpdates } = await browser.storage.sync.get({
    checkUpdates: true,
  })
  const stored = await browser.storage.local.get({
    latestVersion: null,
    versionCheckedAt: 0,
  })
  let latest: string | null = stored.latestVersion
  let checkedAt: number = stored.versionCheckedAt
  let failed = false

  const due =
    !UPDATES_ITSELF && checkUpdates && Date.now() - checkedAt > CHECK_INTERVAL
  if ((force && !FROM_STORE) || due) {
    try {
      const response = await fetch(RELEASE_API, {
        credentials: 'omit',
        cache: 'no-store',
      })
      const found = response.ok
        ? parseTag((await response.json()).tag_name)
        : null
      failed = found === null
      latest = found || latest
    } catch (e) {
      console.error('Versionsprüfung fehlgeschlagen', e)
      failed = true
    }
    // Nach einem Fehlschlag (z.B. kein Netz) erst in einer Stunde wieder
    checkedAt = Date.now() - (failed ? CHECK_INTERVAL - RETRY_INTERVAL : 0)
    await browser.storage.local.set({
      latestVersion: latest,
      versionCheckedAt: checkedAt,
    })
  }

  const updateAvailable =
    ((checkUpdates && !UPDATES_ITSELF) || (force && !FROM_STORE)) &&
    latest !== null &&
    isNewer(latest, current)
  // „!“ heißt, dass gerade ein Tab auf eine Eingabe wartet, das geht vor
  const { badgeInUse } = await chrome.storage.session.get({
    badgeInUse: false,
  })
  if (!badgeInUse) {
    await showBadge(updateAvailable)
  }
  return { current, latest, checkedAt, updateAvailable, failed }
}

// Der Wecker prüft auch dann, wenn gerade kein Artikel gelesen wird
export const scheduleVersionCheck = async () => {
  browser.alarms.onAlarm.addListener((alarm) => {
    if (alarm.name === ALARM_NAME) {
      checkVersion().catch(console.error)
    }
  })
  // Beim Browserstart wird der Hinweis am Symbol neu gesetzt
  browser.runtime.onStartup.addListener(() => {
    checkVersion().catch(console.error)
  })
  if (!(await browser.alarms.get(ALARM_NAME))) {
    await browser.alarms.create(ALARM_NAME, { periodInMinutes: 60 })
  }
}
