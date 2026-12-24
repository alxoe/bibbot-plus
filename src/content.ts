import * as browser from 'webextension-polyfill'

import { storageDefaults } from './const.js'
import sites from './sites.js'
import SiteBot from './sitebot.js'

const domain = document.location.host
const site = sites[domain]

if (site !== undefined) {
  startBot().catch(console.error)
}

async function startBot() {
  const siteBot = new SiteBot(site, document.body, domain)
  const { manualTrigger, disabledSites } =
    await browser.storage.sync.get(storageDefaults)
  siteBot.manualTrigger = manualTrigger && !disabledSites.includes(domain)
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
