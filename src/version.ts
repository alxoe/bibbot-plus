import * as browser from 'webextension-polyfill'

// Neue Versionen erscheinen als Release auf GitHub. Selbst geladene
// Erweiterungen aktualisieren sich nicht, deshalb fragt BibBot höchstens
// einmal am Tag bei GitHub nach. Dabei werden keine Nutzerdaten übertragen.
const RELEASE_API =
  'https://api.github.com/repos/currywurst84/bibbot-hessen/releases/latest'
const CHECK_INTERVAL = 24 * 60 * 60 * 1000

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
  (typeof tag === 'string' && tag.match(/^hessen-(\d+(?:\.\d+)*)$/)?.[1]) ||
  null

const showBadge = async (updateAvailable: boolean) => {
  await browser.action.setBadgeText({ text: updateAvailable ? 'neu' : '' })
  if (updateAvailable) {
    await browser.action.setBadgeBackgroundColor({ color: '#c25700' })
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

  const due = checkUpdates && Date.now() - checkedAt > CHECK_INTERVAL
  if (force || due) {
    try {
      const response = await fetch(RELEASE_API, {
        credentials: 'omit',
        cache: 'no-store',
      })
      const found = response.ok ? parseTag((await response.json()).tag_name) : null
      failed = found === null
      latest = found || latest
    } catch (e) {
      console.error('Versionsprüfung fehlgeschlagen', e)
      failed = true
    }
    // Auch Fehlschläge zählen, damit nicht bei jedem Artikel gefragt wird
    checkedAt = Date.now()
    await browser.storage.local.set({
      latestVersion: latest,
      versionCheckedAt: checkedAt,
    })
  }

  const updateAvailable =
    (checkUpdates || force) && latest !== null && isNewer(latest, current)
  await showBadge(updateAvailable)
  return { current, latest, checkedAt, updateAvailable, failed }
}
