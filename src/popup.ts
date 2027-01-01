import * as browser from 'webextension-polyfill'

import {
  getDisabledSites,
  getReportUrl,
  REASONS,
  setSiteDisabled,
  siteName,
} from './disabled_sites.js'
import { isAndroid } from './platform.js'
import sites from './sites.js'
import { DisabledReason } from './types.js'
import { checkVersion } from './version.js'

document.querySelector('#settings').addEventListener('click', async (e) => {
  e.preventDefault()
  await browser.runtime.openOptionsPage()
  if (isAndroid()) {
    window.close()
  }
})

// Auf Android bliebe das Popup sonst über dem neuen Tab liegen, und Links mit
// target="_blank" würden im Popup selbst geladen
if (isAndroid()) {
  document.addEventListener('click', async (e) => {
    const link = (e.target as Element).closest<HTMLAnchorElement>(
      'a[target="_blank"]',
    )
    if (link) {
      e.preventDefault()
      await browser.tabs.create({ url: link.href })
      window.close()
    }
  })
}

checkVersion()
  .then(({ latest, updateAvailable }) => {
    document.querySelector('#latest').textContent = latest
    document.querySelector<HTMLElement>('#update').hidden = !updateAvailable
  })
  .catch(console.error)

async function showSiteSwitch() {
  const [tab] = await browser.tabs.query({ active: true, currentWindow: true })
  if (!tab?.url || !URL.canParse(tab.url)) {
    return
  }
  const domain = new URL(tab.url).host
  if (!sites[domain]) {
    return
  }
  const status = document.querySelector('#site-status')
  const actions = document.querySelector('#site-actions')
  const makeButton = (label: string, onClick: () => void) => {
    const button = document.createElement('button')
    button.type = 'button'
    button.textContent = label
    button.addEventListener('click', onClick)
    return button
  }
  const change = async (reason: DisabledReason | null) => {
    await setSiteDisabled(domain, reason)
    // Erst nach dem Neuladen ist die Seite wieder im Originalzustand
    await browser.tabs.reload(tab.id)
    if (reason === 'problem') {
      await showState()
    } else {
      window.close()
    }
  }
  const askReason = () => {
    status.textContent = `Warum soll BibBot auf ${siteName(domain)} aus sein?`
    actions.replaceChildren(
      ...Object.entries(REASONS).map(([reason, label]) =>
        makeButton(label, () => change(reason as DisabledReason)),
      ),
    )
  }
  const showState = async () => {
    const reason = (await getDisabledSites())[domain]
    if (!reason) {
      status.textContent = `BibBot ist auf ${siteName(domain)} aktiv.`
      actions.replaceChildren(
        makeButton('Auf dieser Seite deaktivieren', askReason),
      )
      return
    }
    status.textContent = `BibBot ist auf ${siteName(domain)} ausgeschaltet.`
    actions.replaceChildren(
      makeButton('Wieder einschalten', () => change(null)),
    )
    if (reason === 'problem') {
      status.textContent +=
        ' Bitte melde das Problem, damit wir es beheben können.'
      const report = document.createElement('a')
      report.href = getReportUrl(domain)
      report.target = '_blank'
      report.rel = 'noopener'
      report.textContent = 'Problem auf GitHub melden'
      actions.prepend(report)
    }
  }
  await showState()
  document.querySelector<HTMLElement>('#site').hidden = false
}
showSiteSwitch().catch(console.error)

const defaults = {
  keepStats: true,
  stats: {},
}
browser.storage.sync.get(defaults).then(function (items) {
  if (!items.keepStats) {
    return
  }
  const ul = document.createElement('ul')
  let count = 0
  for (const domain in items.stats) {
    const domainLabel = domain.replace(/^www\./, '')
    const li = document.createElement('li')
    li.innerHTML = `${domainLabel}:&nbsp;${items.stats[domain]}`
    ul.appendChild(li)
    count += items.stats[domain]
  }
  if (count > 0) {
    const stats: HTMLElement = document.querySelector('#stats')
    stats.hidden = false
    document.body.appendChild(ul)
  }
})
