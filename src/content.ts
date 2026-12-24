import * as browser from 'webextension-polyfill'

import { storageDefaults } from './const.js'
import { getDisabledSites } from './disabled_sites.js'
import sites from './sites.js'
import SiteBot from './sitebot.js'

// Viele Seiten tauschen beim Klick auf einen Artikel nur den Inhalt aus, statt
// neu zu laden. Dafür gibt es kein Ereignis, das jeder Browser kennt.
const CHECK_INTERVAL = 500
// So lange darf die Bezahlschranke auf sich warten lassen
const PAYWALL_WAIT = 15 * 1000
// Werbung hält das Laden manchmal lange auf
const MAX_LOAD_WAIT = 15 * 1000
// Zeit, in der die Seite den neuen Artikel aufbaut
const SWITCH_WAIT = 1000

// Schutz vor einer Endlosschleife, falls ein Neuladen nichts ändert
const RELOAD_KEY = 'bibbot-reload'
const RELOAD_PAUSE = 10 * 1000

const domain = document.location.host
const site = sites[domain]

const sleep = (ms: number) =>
  new Promise((resolve) => window.setTimeout(resolve, ms))

const pageLoaded = () =>
  new Promise<void>((resolve) => {
    if (document.readyState === 'complete') {
      resolve()
      return
    }
    window.addEventListener('load', () => resolve(), { once: true })
    window.setTimeout(resolve, site.maxLoadWait || MAX_LOAD_WAIT)
  })

// Lädt dieselbe Adresse höchstens einmal kurz hintereinander neu
const reloadOnce = () => {
  const { pathname } = document.location
  const [lastPath, lastTime] = (
    window.sessionStorage.getItem(RELOAD_KEY) || ''
  ).split('|')
  if (
    lastPath === pathname &&
    Date.now() - (Number(lastTime) || 0) < RELOAD_PAUSE
  ) {
    return
  }
  window.sessionStorage.setItem(RELOAD_KEY, `${pathname}|${Date.now()}`)
  document.location.reload()
}

async function createBot() {
  const siteBot = new SiteBot(site, document.body, domain)
  const { manualTrigger } = await browser.storage.sync.get(storageDefaults)
  siteBot.manualTrigger = manualTrigger
  return siteBot
}

async function run() {
  if (site.waitOnLoad) {
    await pageLoaded()
  }
  const delay = typeof site.waitOnLoad === 'number' ? site.waitOnLoad : 0
  await sleep(delay)

  for (;;) {
    const { pathname } = document.location
    const { title } = document
    const moved = () => document.location.pathname !== pathname

    // Nach dem Einschalten lädt das Popup die Seite neu
    if ((await getDisabledSites())[domain]) {
      return
    }
    const siteBot = await createBot()
    const deadline = Date.now() + PAYWALL_WAIT
    while (
      !moved() &&
      !siteBot.extractor.hasPaywall() &&
      Date.now() < deadline
    ) {
      await sleep(CHECK_INTERVAL)
    }
    if (!moved()) {
      siteBot.start()
    }
    // Manche Seiten ändern nur die Adresse und zeigen weiter denselben
    // Artikel, dann läuft die Suche einfach weiter
    while (!moved() || (siteBot.isAttached() && document.title === title)) {
      await sleep(CHECK_INTERVAL)
    }
    // Ein später gefundener Text gehört nicht auf die neue Seite
    siteBot.stop()
    await sleep(SWITCH_WAIT)
    while (siteBot.leftTextBehind()) {
      reloadOnce()
      await sleep(CHECK_INTERVAL)
    }
    await sleep(Math.max(delay - SWITCH_WAIT, 0))
  }
}

if (site !== undefined) {
  run().catch(console.error)
}
