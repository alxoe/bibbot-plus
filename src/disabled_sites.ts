import * as browser from 'webextension-polyfill'

import { PROJECT_URL, storageDefaults } from './const.js'
import { DisabledReason } from './types.js'

export const REASONS: Record<DisabledReason, string> = {
  subscription: 'Ich habe hier ein Abo',
  problem: 'BibBot macht hier Probleme',
}

export const siteName = (domain: string) => domain.replace(/^www\./, '')

// Die Liste liegt nur im Speicher des Browsers, verschickt wird davon nichts.
// Ältere Einträge haben keinen Grund, sie waren für Abos gedacht.
export async function getDisabledSites(): Promise<
  Record<string, DisabledReason>
> {
  const { disabledSites, disabledReasons } =
    await browser.storage.sync.get(storageDefaults)
  return Object.fromEntries(
    disabledSites.map((domain: string) => [
      domain,
      disabledReasons[domain] || 'subscription',
    ]),
  )
}

// Ohne Grund wird die Seite wieder eingeschaltet
export async function setSiteDisabled(
  domain: string,
  reason: DisabledReason | null,
) {
  const disabledReasons = await getDisabledSites()
  if (reason) {
    disabledReasons[domain] = reason
  } else {
    delete disabledReasons[domain]
  }
  await browser.storage.sync.set({
    disabledSites: Object.keys(disabledReasons),
    disabledReasons,
  })
}

export function getReportUrl(domain: string) {
  return `${PROJECT_URL}/issues/new?${new URLSearchParams({
    template: 'fehler.yml',
    zeitung: domain,
    version: browser.runtime.getManifest().version,
  })}`
}
