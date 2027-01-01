import * as browser from 'webextension-polyfill'

// Im Testmodus sucht BibBot nur und öffnet den gefundenen Artikel nicht, denn
// viele Bibliotheken erlauben nur wenige Artikel im Monat. Die Ergebnisse
// bleiben im Browser, bis jemand sie selbst teilt.

// Ein Tab, in dem getestet wird. Tab-Nummern gelten nur bis zum Neustart des
// Browsers, der Sitzungsspeicher auch.
export type TestRun = {
  tabId: number
  domain: string
  url: string
  searchOnly: boolean
}

export type TestOutcome =
  | 'found'
  | 'opened'
  | 'wrong'
  | 'notfound'
  | 'failed'
  | 'nostart'

export type TestResult = {
  url: string
  outcome: TestOutcome
  date: string
  // Titel des Treffers oder Fehlermeldung
  detail?: string
}

export type TestResults = Record<string, TestResult>

export const MAX_OPENED_PER_DAY = 3

export const LIMIT_MESSAGE = `Heute wurden im Test schon ${MAX_OPENED_PER_DAY} Artikel ganz geöffnet.`

const runKey = (tabId: number) => `testRun-${tabId}`

// Ohne Tab der zuletzt gestartete Test
export async function getTestRun(tabId?: number): Promise<TestRun | null> {
  const key = tabId === undefined ? 'testRun' : runKey(tabId)
  const items = await chrome.storage.session.get({ [key]: null })
  return items[key] as TestRun | null
}

// Auch ältere Tests bleiben gemerkt. Sonst hielte BibBot ihren Tab für einen
// normalen und würde den Artikel dort ganz öffnen.
export const setTestRun = (testRun: TestRun) =>
  chrome.storage.session.set({ testRun, [runKey(testRun.tabId)]: testRun })

export async function getTestResults(): Promise<TestResults> {
  const { testResults } = await browser.storage.local.get({ testResults: {} })
  return testResults as TestResults
}

export async function saveTestResult(
  run: TestRun,
  outcome: TestOutcome,
  detail?: string,
) {
  const testResults = await getTestResults()
  testResults[run.domain] = {
    url: run.url,
    outcome,
    date: new Date().toISOString(),
    ...(detail ? { detail } : {}),
  }
  await browser.storage.local.set({ testResults })
}

export const clearTestResults = () =>
  browser.storage.local.remove('testResults')

// Zählt nur Artikel, die der Testmodus vollständig geöffnet hat
export async function countOpenedToday(): Promise<number> {
  const { testOpened } = await browser.storage.local.get({
    testOpened: { day: '', count: 0 },
  })
  const { day, count } = testOpened as { day: string; count: number }
  return day === new Date().toDateString() ? count : 0
}

export async function increaseOpenedToday() {
  const count = (await countOpenedToday()) + 1
  await browser.storage.local.set({
    testOpened: { day: new Date().toDateString(), count },
  })
}
