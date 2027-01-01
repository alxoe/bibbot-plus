import { readFileSync } from 'fs'
import { expect, test, type Page } from '@playwright/test'
import sources from '../src/sources.js'
import { isSameTitle, makeArticleSource } from '../src/article_source.js'

const result = (href: string, title = 'Titel') => ({ href, title })

test('links to the permanent address of the document', () => {
  const url = 'https://bib-hessen.genios.de/document/FAZ__1%7C2'
  expect(
    makeArticleSource('Bib', result(`${url}?src=hitlist#x`, ' A\n  B ')),
  ).toEqual({ library: 'Bib', title: 'A B', url })
  const other = 'https://gdi.genios.de/document?id=1&offset=0'
  expect(makeArticleSource('Bib', result(other)).url).toBe(other)
})

test('has no source without a usable link', () => {
  expect(makeArticleSource('Bib', null)).toBeNull()
  // eslint-disable-next-line no-script-url
  expect(makeArticleSource('Bib', result('javascript:alert(1)'))).toBeNull()
  expect(makeArticleSource('Bib', result('kein Link'))).toBeNull()
})

test('compares titles without kicker and punctuation', () => {
  const title = 'Die fetten Jahre sind vorbei'
  expect(isSameTitle(title, [`Wirtschaft: „${title}“`])).toBe(true)
  expect(isSameTitle(title, ['', 'Ein ganz anderer Titel'])).toBe(false)
  expect(isSameTitle('Krieg', ['Der Krieg und seine Folgen'])).toBe(false)
  expect(isSameTitle(title, [])).toBe(false)
})

test('remembers the result it opens', async () => {
  const results = [result('https://x.genios.de/document/A', 'Treffer')]
  Object.assign(globalThis, {
    browser: { runtime: { id: 'test' } },
    chrome: {
      runtime: { id: 'test', getURL: () => 'chrome-extension://test/' },
      scripting: { executeScript: async () => [{ result: results }] },
    },
  })
  // Erst hier, weil die Datei beim Laden das Browser-Objekt braucht
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const { default: TabRunner } = require('../src/tabrunner.js')
  const action = sources['genios.de'].search[1].find(
    (a) => 'selectBestMatch' in a,
  )
  const runner = new TabRunner(1, {}, { query: 'Treffer' })
  await runner.runAction(action)
  expect(runner.openedResult).toEqual(results[0])
})

// Echte Inhaltsskripte auf nachgebauten Seiten, braucht vorher `npm run build`
const openPage = async (page: Page, url: string, html: string) => {
  await page.route('**/*', (route) =>
    route.fulfill({ contentType: 'text/html; charset=utf-8', body: html }),
  )
  await page.addInitScript(() => {
    const listeners = []
    const noop = () => undefined
    const event = { addListener: noop, removeListener: noop }
    Object.assign(window, {
      chrome: { runtime: { id: 'test' } },
      browser: {
        runtime: {
          id: 'test',
          connect: () => ({
            postMessage: noop,
            disconnect: noop,
            onDisconnect: event,
            onMessage: { ...event, addListener: (f) => listeners.push(f) },
          }),
        },
        storage: {
          sync: { get: async (x) => x },
          local: { get: async (x) => x },
          onChanged: event,
        },
      },
      isReady: () => listeners.length > 0,
      send: (message) => listeners.forEach((f) => f(message)),
    })
  })
  page.on('pageerror', (e) => console.log(e.message))
  await page.goto(url)
  await page.addScriptTag({ content: readFileSync('build/content.js', 'utf8') })
  await page.waitForFunction('window.isReady()')
}

const sendArticle = (page: Page, title: string) =>
  page.evaluate(
    (message) =>
      (window as unknown as { send: (m: object) => void }).send(message),
    {
      type: 'success',
      content: ['<p>Erster Absatz.</p><p>Zweiter Absatz.</p>'],
      articleSource: {
        library: 'eBibliotheken Hessen',
        title,
        url: 'https://bib-hessen.genios.de/document/FAZ__1',
      },
    },
  )

const FAZ = `<article><h1>Leben am Fluss heute</h1>
<div data-external-selector="body-elements"><p data-selector="body-paragraph">Anfang</p></div>
<div id="faz-paywall">Abo</div></article>`

test('shows the source above the text and can be closed', async ({ page }) => {
  await openPage(page, 'https://www.faz.net/a.html', FAZ)
  await sendArticle(page, 'Wenn der <b>Fluss</b> zurückkommt')
  const box = page.locator('.bibbot-source-host')
  await expect(box).toContainText('Gefunden über eBibliotheken Hessen')
  await expect(box).toContainText('„Wenn der <b>Fluss</b> zurückkommt“')
  await expect(box.locator('a')).toHaveAttribute(
    'href',
    'https://bib-hessen.genios.de/document/FAZ__1',
  )
  expect(
    await box.evaluate((el) => el.nextElementSibling.textContent.trim()),
  ).toBe('Erster Absatz.')
  await box.getByRole('button').click()
  await expect(box).toHaveCount(0)
  await expect(page.locator('article')).toContainText('Zweiter Absatz.')
})

test('leaves out the same title and goes away with the article', async ({
  page,
}) => {
  await openPage(page, 'https://www.faz.net/a.html', FAZ)
  await sendArticle(page, 'Leben am Fluss heute')
  const box = page.locator('.bibbot-source-host')
  await expect(box).toContainText('Gefunden über eBibliotheken Hessen ·')
  await expect(box).not.toContainText('Dort heißt')
  await page.evaluate(() => {
    document.title = 'Neuer Artikel'
    history.pushState({}, '', '/b.html')
  })
  await expect(box).toHaveCount(0)
})

test('shows the article on mopo.de outside of the locked text', async ({
  page,
}) => {
  const html = (body: string) => `<body class="${body}"><section id="main">
<div class="articleHeader"><p class="kicker">Polizei</p><p>Vorspann</p>
<time datetime="2027-01-01T06:22:43.000Z">1. Januar 2027 - 07:22</time></div>
<div class="bodytext" style="overflow: hidden; height: 0px"><p>Eins zwei drei vier, fünf sechs sieben.</p></div>
<div id="poool-widget">Abo</div></section>`
  const logs = []
  page.on('console', async (message) => {
    if (message.text().includes('ArticleInfo')) {
      logs.push(await message.args().at(-1).jsonValue())
    }
  })
  await openPage(page, 'https://www.mopo.de/a/1', html('has-paywall'))
  await sendArticle(page, 'Titel')
  await expect(page.getByText('Zweiter Absatz.')).toBeInViewport()
  await expect(page.locator('#poool-widget')).toBeHidden()
  await expect(page.getByText('Eins zwei')).toBeHidden()
  await expect.poll(() => logs[0]?.query).toBe('"drei vier fünf sechs sieben"')
  expect(logs[0].dateEnd).toBe('08.01.2027')
})
