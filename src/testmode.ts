import * as browser from 'webextension-polyfill'

// Im Testmodus sucht BibBot nur und öffnet den gefundenen Artikel nicht, denn
// viele Bibliotheken erlauben nur wenige Artikel im Monat. Die Ergebnisse
// bleiben im Browser, bis jemand sie selbst teilt.

// Der Tab, in dem gerade getestet wird. Tab-Nummern gelten nur bis zum Neustart
// des Browsers, der Sitzungsspeicher auch.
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

export async function getTestRun(tabId?: number): Promise<TestRun | null> {
  const { testRun } = await chrome.storage.session.get({ testRun: null })
  const run = testRun as TestRun | null
  return run && (tabId === undefined || run.tabId === tabId) ? run : null
}

export const setTestRun = (testRun: TestRun | null) =>
  chrome.storage.session.set({ testRun })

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
