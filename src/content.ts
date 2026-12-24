import * as browser from 'webextension-polyfill'

import { storageDefaults } from './const.js'
import sites from './sites.js'
import SiteBot from './sitebot.js'

// Manche Seiten tauschen beim Klick auf einen Artikel nur den Inhalt aus.
// Dafür gibt es kein Ereignis, das jeder Browser kennt.
const NAVIGATION_INTERVAL = 500
// So lange darf die Bezahlschranke danach auf sich warten lassen
const PAYWALL_WAIT = 15 * 1000
// Werbung hält das Laden manchmal lange auf
const MAX_LOAD_WAIT = 5 * 1000

const domain = document.location.host
const site = sites[domain]

async function createBot() {
  const siteBot = new SiteBot(site, document.body, domain)
  const { manualTrigger, disabledSites } =
    await browser.storage.sync.get(storageDefaults)
  siteBot.manualTrigger = manualTrigger && !disabledSites.includes(domain)
  return siteBot
}

async function startBot() {
  const siteBot = await createBot()
  if (siteBot.site.waitOnLoad) {
    if (document.readyState === 'complete') {
      siteBot.start(siteBot.site.waitOnLoad)
    } else {
      window.addEventListener('load', () => {
        siteBot.start(siteBot.site.waitOnLoad)
      })
    }
  } else {
    siteBot.start()
  }
}

const sleep = (ms: number) =>
  new Promise((resolve) => window.setTimeout(resolve, ms))

const pageLoaded = () =>
  new Promise<void>((resolve) => {
    if (document.readyState === 'complete') {
      resolve()
      return
    }
    window.addEventListener('load', () => resolve(), { once: true })
    window.setTimeout(resolve, MAX_LOAD_WAIT)
  })

async function followNavigation() {
  await pageLoaded()
  for (;;) {
    const path = document.location.pathname
    const moved = () => document.location.pathname !== path
    const delay = typeof site.waitOnLoad === 'number' ? site.waitOnLoad : 0
    await sleep(delay)

    const siteBot = await createBot()
    const deadline = Date.now() + PAYWALL_WAIT
    while (
      !moved() &&
      !siteBot.extractor.hasPaywall() &&
      Date.now() < deadline
    ) {
      await sleep(NAVIGATION_INTERVAL)
    }
    if (!moved()) {
      siteBot.start()
    }
    while (!moved()) {
      await sleep(NAVIGATION_INTERVAL)
    }
    // Ein später gefundener Artikel gehört nicht auf die neue Seite
    siteBot.stop()
  }
}

if (site !== undefined) {
  if (site.clientNavigation) {
    followNavigation().catch(console.error)
  } else {
    startBot().catch(console.error)
  }
}
