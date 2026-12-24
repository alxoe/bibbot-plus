import * as browser from 'webextension-polyfill'

import Reader from './reader.js'
import update from './update.js'
import { checkVersion, reserveBadge, scheduleVersionCheck } from './version.js'

function openOptionsPage(details: browser.Runtime.OnInstalledDetailsType) {
  if (details.reason === 'install') {
    browser.runtime.openOptionsPage()
  } else if (details.reason === 'update' && details.previousVersion) {
    console.log('Extension was updated, running update scripts...')
    update.run_update(
      browser.runtime.getManifest().version,
      details.previousVersion,
    )
  }
}

browser.runtime.onInstalled.addListener(openOptionsPage)
// Läuft bei jedem Start des Hintergrundskripts, fragt aber höchstens einmal
// am Tag nach und setzt den Hinweis am Symbol nach einem Update zurück
reserveBadge(false)
  .then(() => checkVersion())
  .catch(console.error)
scheduleVersionCheck().catch(console.error)

function portConnected(port: browser.Runtime.Port) {
  const reader = new Reader(port)
  reader.start()
}

browser.runtime.onConnect.addListener(portConnected)
