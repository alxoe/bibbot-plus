import type { BrowserContext, Page } from '@playwright/test'

import { expect, test, type TestServer } from './fixtures'

// Die echte Erweiterung mit nachgebauter Zeitung und nachgebauter Bibliothek,
// braucht vorher `npm run build`. Anfragen ins Internet gibt es keine.
const LIBRARY = 'https://bib-hessen.genios.de'
const ARTICLE = 'https://www.faz.net/a.html'
const OTHER_ARTICLE = 'https://www.spiegel.de/b.html'
const TITLE = 'Die fetten Jahre sind vorbei'
const USERNAME = 'ausweis-4711'
const PASSWORD = 'geheim-0815'
const PROVIDER = 'login.ebibliotheken-hessen.de'

const faz = (paywall: string) => `<title>A</title><article><h1>${TITLE}</h1>
<div data-external-selector="body-elements"><p data-selector="body-paragraph">Anfang</p></div>
${paywall}</article>`
const PAYWALL = '<div id="faz-paywall">Abo</div>'

const SEARCH_RESULT = `<div id="header__login" auth="true"></div>
<div class="article__text"><span class="tooltip article__text__title">${TITLE}</span>
<a class="article__text__panelBody__details js_open_full_document_modal" href="/document/FAZ__1">mehr</a></div>`

const DOCUMENT = `<div id="header__login" auth="true"></div>
<div id="content"><pre class="text">Ganzer Text aus der Bibliothek.</pre></div>`

const setup = async (
  { context, server }: { context: BrowserContext; server: TestServer },
  newspaper = faz(PAYWALL),
) => {
  const requests = { search: 0, document: 0 }
  server.respond = (url) => {
    if (url.origin === new URL(ARTICLE).origin) {
      return newspaper
    }
    if (url.origin !== LIBRARY) {
      return ''
    }
    if (url.pathname.startsWith('/document/')) {
      requests.document++
      return DOCUMENT
    }
    if (url.pathname.startsWith('/searchResult/')) {
      requests.search++
      return SEARCH_RESULT
    }
    return '<div id="header__login" auth="true"></div>'
  }
  await store(context, 'sync', {
    provider: PROVIDER,
    providerOptions: {
      [`${PROVIDER}.options.city`]: 'Frankfurt | Stadtbücherei',
      [`${PROVIDER}.options.username`]: USERNAME,
      [`${PROVIDER}.options.password`]: PASSWORD,
    },
  })
  return requests
}

const store = async (
  context: BrowserContext,
  area: 'sync' | 'local',
  items: object,
) => {
  const worker =
    context.serviceWorkers()[0] || (await context.waitForEvent('serviceworker'))
  // Kurz nach dem Start fehlen dem Hintergrundskript noch die Schnittstellen
  await expect
    .poll(() => worker.evaluate(() => typeof chrome?.storage).catch(() => ''))
    .toBe('object')
  await worker.evaluate(([area, items]) => chrome.storage[area].set(items), [
    area,
    items,
  ] as const)
}

const openTestPage = async (page: Page, extensionId: string) => {
  await page.goto(`chrome-extension://${extensionId}/testmode/testmode.html`)
  await expect(page.locator('#library')).toContainText('Frankfurt')
}

const startTest = async (page: Page, url = ARTICLE) => {
  const tab = page.context().waitForEvent('page')
  await page.locator('#own-url').fill(url)
  await page.locator('#own button').click()
  const newspaper = await tab
  await newspaper.waitForURL(url)
  return newspaper
}

const fullTest = async (page: Page) => {
  await page.locator('details summary').click()
  await page.locator('#full').check()
}

const openedToday = (count: number) => ({
  testOpened: { day: new Date().toDateString(), count },
})

// Die Bezahlschranke erscheint oft erst nach der Auswahl der Cookies
const showPaywall = (page: Page) =>
  page.evaluate((html) => {
    document.querySelector('article').insertAdjacentHTML('beforeend', html)
  }, PAYWALL)

const box = (page: Page) => page.locator('.bibbot-shadow-host')

test('a test only searches and never opens the article', async ({
  context,
  server,
  page,
  extensionId,
}) => {
  const requests = await setup({ context, server })
  await openTestPage(page, extensionId)
  const newspaper = await startTest(page)
  await expect(page.locator('#results')).toContainText(
    `Treffer gefunden: ${TITLE}`,
  )
  await expect(box(newspaper)).toContainText('einen Treffer')
  await expect(newspaper.locator('article')).not.toContainText('Ganzer Text')
  expect(requests).toEqual({ search: 1, document: 0 })
  await expect(page.locator('#opened')).toHaveText('0')
})

test('an earlier test stays a search when another one is started', async ({
  context,
  server,
  page,
  extensionId,
}) => {
  const requests = await setup({ context, server }, faz(''))
  await openTestPage(page, extensionId)
  const newspaper = await startTest(page)
  await startTest(page, OTHER_ARTICLE)
  await showPaywall(newspaper)
  await expect(box(newspaper)).toContainText('einen Treffer')
  await expect(page.locator('#results')).toContainText('faz.net')
  expect(requests).toEqual({ search: 1, document: 0 })
})

test('opens the whole article on request and counts it', async ({
  context,
  server,
  page,
  extensionId,
}) => {
  const requests = await setup({ context, server })
  await openTestPage(page, extensionId)
  await fullTest(page)
  const newspaper = await startTest(page)
  await expect(newspaper.locator('article')).toContainText('Ganzer Text')
  await expect(page.locator('#results')).toContainText('Artikel geöffnet')
  await expect(page.locator('#opened')).toHaveText('1')
  expect(requests.document).toBe(1)
})

test('starts no fourth whole article on one day', async ({
  context,
  server,
  page,
  extensionId,
}) => {
  await setup({ context, server })
  await store(context, 'local', openedToday(3))
  await openTestPage(page, extensionId)
  await fullTest(page)
  await page.locator('#own-url').fill(ARTICLE)
  await page.locator('#own button').click()
  await expect(page.locator('#own-error')).toContainText('schon 3 Artikel')
  await expect(page.locator('#running')).toBeHidden()

  // Ohne Abruf geht es weiter
  await page.locator('#full').uncheck()
  await startTest(page)
  await expect(page.locator('#results')).toContainText('Treffer gefunden')
})

test('counts from zero on the next day', async ({
  context,
  server,
  page,
  extensionId,
}) => {
  await setup({ context, server })
  await store(context, 'local', {
    testOpened: { day: new Date(2020, 0, 1).toDateString(), count: 3 },
  })
  await openTestPage(page, extensionId)
  await expect(page.locator('#opened')).toHaveText('0')
})

test('reloading the tab of a test does not get around the limit', async ({
  context,
  server,
  page,
  extensionId,
}) => {
  const requests = await setup({ context, server })
  await store(context, 'local', openedToday(2))
  await openTestPage(page, extensionId)
  await fullTest(page)
  const newspaper = await startTest(page)
  await expect(newspaper.locator('article')).toContainText('Ganzer Text')
  await expect(page.locator('#opened')).toHaveText('3')
  await newspaper.reload()
  await expect(box(newspaper)).toContainText('schon 3 Artikel')
  expect(requests.document).toBe(1)
  // Das Ergebnis des erlaubten Tests bleibt stehen
  await expect(page.locator('#results')).toContainText('Artikel geöffnet')
})

test('tests at the same time do not get around the limit', async ({
  context,
  server,
  page,
  extensionId,
}) => {
  const requests = await setup({ context, server }, faz(''))
  await store(context, 'local', openedToday(2))
  await openTestPage(page, extensionId)
  await fullTest(page)
  const newspapers = [await startTest(page), await startTest(page)]
  await Promise.all(newspapers.map(showPaywall))
  await expect(page.locator('#opened')).toHaveText('3')
  await expect
    .poll(async () => {
      const counts = await Promise.all(
        newspapers.map((tab) => box(tab).getByText('schon 3 Artikel').count()),
      )
      return counts[0] + counts[1]
    })
    .toBe(1)
  expect(requests.document).toBe(1)
})

test('shares neither card number nor password', async ({
  context,
  server,
  page,
  extensionId,
}) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await setup({ context, server })
  // Chrome nennt in Fehlermeldungen die ganze Adresse der Anmeldeseite
  const login = `https://x:${PASSWORD}@login.example.org/sso`
  await store(context, 'local', {
    testResults: {
      'www.faz.net': {
        url: `https://${USERNAME}:${PASSWORD}@www.faz.net/a.html?user=${USERNAME}#${PASSWORD}`,
        outcome: 'failed',
        date: new Date().toISOString(),
        detail: `Cannot access contents of url "${login}?user=${USERNAME}&pw=${PASSWORD}#${PASSWORD}".`,
      },
    },
  })
  await openTestPage(page, extensionId)
  const report = await page.locator('#report').inputValue()
  const link = await page.locator('#send').getAttribute('href')
  await page.locator('#copy').click()
  await expect(page.locator('#copy')).toContainText('Kopiert')
  const copied = await page.evaluate(() => navigator.clipboard.readText())
  expect(report).toContain('https://www.faz.net/a.html |')
  expect(report).toContain('https://login.example.org/sso')
  expect(new URL(link).searchParams.get('ergebnisse')).toBe(report)
  expect(copied).toContain(report)
  for (const text of [report, decodeURIComponent(link), copied]) {
    expect(text).not.toContain(USERNAME)
    expect(text).not.toContain(PASSWORD)
  }
})

test('leaves a disabled site alone', async ({
  context,
  server,
  page,
  extensionId,
}) => {
  const requests = await setup({ context, server })
  await store(context, 'sync', {
    disabledSites: ['www.faz.net'],
    disabledReasons: { 'www.faz.net': 'problem' },
  })
  const newspaper = await context.newPage()
  await newspaper.goto(ARTICLE)
  // Prüft die Seite alle 500 ms, braucht also etwas Zeit
  await newspaper.waitForTimeout(1500)
  await expect(box(newspaper)).toHaveCount(0)

  // Auch der Testmodus startet dort nicht
  await openTestPage(page, extensionId)
  await page.locator('#own-url').fill(ARTICLE)
  await page.locator('#own button').click()
  await expect(page.locator('#own-error')).toContainText(
    'auf faz.net ausgeschaltet',
  )
  expect(requests.search).toBe(0)
})

test('does not search when the site is disabled while it waits', async ({
  context,
  server,
}) => {
  const requests = await setup({ context, server }, faz(''))
  const newspaper = await context.newPage()
  await newspaper.goto(ARTICLE)
  await newspaper.waitForTimeout(1000)
  await store(context, 'sync', { disabledSites: ['www.faz.net'] })
  await showPaywall(newspaper)
  await newspaper.waitForTimeout(1500)
  await expect(newspaper.locator('#faz-paywall')).toBeVisible()
  expect(requests.search).toBe(0)
})

test('searches again once the site is enabled', async ({
  context,
  server,
  page,
}) => {
  const requests = await setup({ context, server })
  await store(context, 'sync', { disabledSites: ['www.spiegel.de'] })
  await page.goto(ARTICLE)
  await expect(page.locator('article')).toContainText('Ganzer Text')
  expect(requests).toEqual({ search: 1, document: 1 })
})
