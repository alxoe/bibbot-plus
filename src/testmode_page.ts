import * as browser from 'webextension-polyfill'

import { COMMUNITY_URL, PROJECT_URL, storageDefaults } from './const.js'
import { getDisabledSites, siteName } from './disabled_sites.js'
import { findLibrary, getLabel, getLibraries } from './libraries.js'
import { isAndroid } from './platform.js'
import providers from './providers.js'
import { isSafari } from './safari.js'
import sites from './sites.js'
import {
  clearTestResults,
  countOpenedToday,
  getTestResults,
  getTestRun,
  LIMIT_MESSAGE,
  MAX_OPENED_PER_DAY,
  saveTestResult,
  setTestRun,
  TestOutcome,
  TestResults,
} from './testmode.js'

// Hier fehlen uns gerade Rückmeldungen: neue Regeln, oder die Seite sperrt
// automatische Tests aus
const WANTED = [
  'kurier.at',
  'www.luzernerzeitung.ch',
  'www.freiepresse.de',
  'www.nzz.ch',
  'www.zeit.de',
  'www.sueddeutsche.de',
  'www.haz.de',
  'www.lvz.de',
]

const OUTCOMES: Record<TestOutcome, string> = {
  found: '✅ Treffer gefunden',
  opened: '✅ Artikel geöffnet',
  wrong: '❌ falscher Artikel',
  notfound: '⚠️ kein Treffer',
  failed: '❌ Fehler',
  nostart: '❌ BibBot startet nicht',
}

// Längere Adressen nimmt GitHub nicht an
const MAX_URL_LENGTH = 7000

const get = <T extends HTMLElement>(id: string) =>
  document.getElementById(id) as T

let library = ''
// Ohne gewartetes Ergebnis ist kein Test offen
let waiting = false

async function loadLibrary() {
  const { provider, providerOptions } =
    await browser.storage.sync.get(storageDefaults)
  const cityOption = providers[provider].options.find(
    ({ suggestions }) => suggestions,
  )
  const city = cityOption
    ? providerOptions[`${provider}.options.${cityOption.id}`]
    : undefined
  const entry = findLibrary(getLibraries(), provider, city)
  library = entry
    ? getLabel(entry)
    : [providers[provider].name, city].filter(Boolean).join(': ')
  get('library').textContent = library
}

async function startTest(url: string) {
  const domain = new URL(url).host
  if ((await getDisabledSites())[domain]) {
    showOwnError(
      `BibBot ist auf ${siteName(domain)} ausgeschaltet. Bitte zuerst in den Einstellungen wieder einschalten.`,
    )
    return
  }
  const searchOnly = !get<HTMLInputElement>('full').checked
  if (!searchOnly && (await countOpenedToday()) >= MAX_OPENED_PER_DAY) {
    showOwnError(
      `${LIMIT_MESSAGE} Ohne Abruf geht es weiter: unten das Häkchen entfernen.`,
    )
    return
  }
  showOwnError('')
  // Erst merken, dann laden: BibBot darf den Tab nie für einen normalen halten
  const tab = await browser.tabs.create({ url: 'about:blank', active: true })
  await setTestRun({ tabId: tab.id, domain, url, searchOnly })
  showRunning(domain)
  await browser.tabs.update(tab.id, { url })
}

function showRunning(domain: string | null) {
  waiting = domain !== null
  get('running').hidden = !waiting
  if (domain) {
    get('running-title').textContent = `Test läuft: ${siteName(domain)}`
    get('running').scrollIntoView({ block: 'nearest' })
  }
}

function showOwnError(text: string) {
  const error = get('own-error')
  error.textContent = text
  error.hidden = !text
  if (text) {
    error.scrollIntoView({ block: 'center' })
  }
}

function makeButton(label: string, onClick: () => void) {
  const button = document.createElement('button')
  button.type = 'button'
  button.textContent = label
  button.addEventListener('click', onClick)
  return button
}

function showSites(results: TestResults) {
  const filter = get<HTMLInputElement>('filter').value.trim().toLowerCase()
  const domains = Object.keys(sites)
    .filter((domain) => sites[domain].examples?.length)
    .filter((domain) => domain.includes(filter))
    .sort(
      (a, b) =>
        Number(WANTED.includes(b)) - Number(WANTED.includes(a)) ||
        siteName(a).localeCompare(siteName(b)),
    )
  get('sites').replaceChildren(
    ...domains.map((domain) => {
      const name = document.createElement('strong')
      name.textContent = `${WANTED.includes(domain) ? '★ ' : ''}${siteName(domain)}`
      const status = document.createElement('span')
      status.textContent = results[domain]
        ? OUTCOMES[results[domain].outcome]
        : ''
      const item = document.createElement('li')
      item.append(
        name,
        status,
        makeButton(results[domain] ? 'Noch einmal' : 'Testen', () =>
          startTest(sites[domain].examples[0].url).catch(console.error),
        ),
      )
      return item
    }),
  )
}

async function markWrong(domain: string, wrong: boolean) {
  const { testResults } = (await browser.storage.local.get({
    testResults: {},
  })) as { testResults: TestResults }
  testResults[domain].outcome = wrong ? 'wrong' : 'found'
  await browser.storage.local.set({ testResults })
}

function showResults(results: TestResults) {
  const domains = Object.keys(results).sort()
  get('empty').hidden = domains.length > 0
  get('share').hidden = domains.length === 0
  get('results').replaceChildren(
    ...domains.map((domain) => {
      const { outcome, detail } = results[domain]
      const name = document.createElement('strong')
      name.textContent = siteName(domain)
      const text = document.createElement('span')
      text.textContent = `${OUTCOMES[outcome]}${detail ? `: ${detail}` : ''}`
      const item = document.createElement('li')
      item.append(name, text)
      if (outcome === 'found' || outcome === 'wrong') {
        const button = makeButton(
          outcome === 'found' ? 'Das ist ein anderer Artikel' : 'Passt doch',
          () => markWrong(domain, outcome === 'found').catch(console.error),
        )
        button.className = 'plain'
        item.append(button)
      }
      return item
    }),
  )
  if (domains.length > 0) {
    get<HTMLTextAreaElement>('report').value = makeReport(results)
    updateSendLink()
  }
}

// Senkrechte Striche würden die Tabelle zerlegen
const cell = (text: string) => text.replace(/\|/g, '/').replace(/\s+/g, ' ')

// Adressen von Anmeldeseiten können Zugangsdaten oder Sitzungen enthalten
const cleanUrls = (text: string) =>
  text.replace(/https?:\/\/[^\s"'<>]+/g, (address) => {
    if (!URL.canParse(address)) {
      return '…'
    }
    const { origin, pathname } = new URL(address)
    return `${origin}${pathname}`
  })

const makeReport = (results: TestResults) =>
  [
    '| Zeitung | Ergebnis | Treffer oder Meldung | Artikel |',
    '| --- | --- | --- | --- |',
    ...Object.keys(results)
      .sort()
      .map((domain) => {
        const { outcome, detail, url } = results[domain]
        return `| ${siteName(domain)} | ${OUTCOMES[outcome]} | ${cell(cleanUrls(detail || ''))} | ${cleanUrls(url)} |`
      }),
  ].join('\n')

function getBrowserName() {
  const agent = navigator.userAgent
  if (isSafari()) {
    const mobile = navigator.maxTouchPoints > 0 ? ' (iPhone/iPad)' : ''
    return `Safari ${agent.match(/Version\/([\d.]+)/)?.[1] || ''}${mobile}`
  }
  const [, name, version] =
    agent.match(/(Firefox|Edg)\/(\d+)/) || agent.match(/(Chrome)\/(\d+)/) || []
  if (!name) {
    return ''
  }
  // Brave gibt sich in der Kennung als Chrome aus
  const label = 'brave' in navigator ? 'Brave' : name === 'Edg' ? 'Edge' : name
  return `${label} ${version}${isAndroid() ? ' (Android)' : ''}`
}

function updateSendLink() {
  const params = {
    template: 'testergebnis.yml',
    title: `[Test]: ${library}`,
    bibliothek: library,
    version: browser.runtime.getManifest().version,
    browser: getBrowserName(),
    ergebnisse: get<HTMLTextAreaElement>('report').value,
  }
  const makeUrl = () =>
    `${PROJECT_URL}/issues/new?${new URLSearchParams(params)}`
  if (makeUrl().length > MAX_URL_LENGTH) {
    params.ergebnisse =
      'Bitte im Testmodus auf „Text kopieren“ klicken und hier einfügen.'
  }
  get<HTMLAnchorElement>('send').href = makeUrl()
}

async function refresh() {
  const results = await getTestResults()
  showSites(results)
  showResults(results)
  get('opened').textContent = String(await countOpenedToday())
}

get<HTMLAnchorElement>('community').href = COMMUNITY_URL
get('filter').addEventListener('input', () => refresh().catch(console.error))
get('report').addEventListener('input', updateSendLink)
get('own').addEventListener('submit', (e) => {
  e.preventDefault()
  const input = get<HTMLInputElement>('own-url').value.trim()
  const url = URL.canParse(input) ? new URL(input) : null
  if (url?.protocol !== 'https:' || !sites[url.host]) {
    showOwnError(
      'Diese Seite kennt BibBot noch nicht. Es geht nur mit einem Artikel einer unterstützten Zeitung.',
    )
    return
  }
  startTest(url.href).catch(console.error)
})
get('nostart').addEventListener('click', async () => {
  const run = await getTestRun()
  if (run) {
    await saveTestResult(run, 'nostart')
  }
  showRunning(null)
})
// BibBot wartet nach einer gescheiterten Anmeldung auf eine Eingabe von Hand.
// Ohne diesen Knopf gäbe es dann kein Ergebnis, das man teilen kann.
get('nologin').addEventListener('click', async () => {
  const run = await getTestRun()
  if (run) {
    await saveTestResult(
      run,
      'failed',
      'Die Anmeldung bei der Bibliothek klappt nicht',
    )
  }
  showRunning(null)
})
get('cancel').addEventListener('click', () => showRunning(null))
get('copy').addEventListener('click', async () => {
  await navigator.clipboard.writeText(
    `Bibliothek: ${library}\nVersion: ${browser.runtime.getManifest().version}\nBrowser: ${getBrowserName()}\n\n${get<HTMLTextAreaElement>('report').value}`,
  )
  get('copy').textContent = 'Kopiert ✓'
  setTimeout(() => {
    get('copy').textContent = 'Text kopieren'
  }, 3000)
})
get('clear').addEventListener('click', () => {
  if (window.confirm('Alle Testergebnisse löschen?')) {
    clearTestResults().catch(console.error)
  }
})
browser.storage.onChanged.addListener((changes, area) => {
  if (area === 'local' && changes.testResults) {
    if (waiting) {
      showRunning(null)
    }
    refresh().catch(console.error)
  } else if (area === 'local' && changes.testOpened) {
    refresh().catch(console.error)
  } else if (area === 'sync') {
    loadLibrary().then(refresh).catch(console.error)
  }
})
loadLibrary().then(refresh).catch(console.error)
