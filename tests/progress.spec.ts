import { readFileSync } from 'fs'
import { expect, test, type Page } from '@playwright/test'

// Echtes Inhaltsskript auf nachgebauten Seiten, braucht vorher `npm run build`
const openPage = async (page: Page, html: string, url = 'www.faz.net') => {
  await page.route('**/*', (route) =>
    route.fulfill({ contentType: 'text/html; charset=utf-8', body: html }),
  )
  await page.addInitScript(() => {
    const listeners = []
    const closed = []
    const noop = () => undefined
    Object.assign(window, {
      chrome: { runtime: { id: 'test' } },
      browser: {
        runtime: {
          id: 'test',
          getManifest: () => ({ version: '1.3' }),
          connect: () => ({
            postMessage: noop,
            disconnect: noop,
            onMessage: {
              addListener: (f) => listeners.push(f),
              removeListener: noop,
            },
            onDisconnect: {
              addListener: (f) => closed.push(f),
              removeListener: noop,
            },
          }),
        },
        storage: {
          sync: { get: async (x) => x },
          local: { get: async (x) => x },
          onChanged: { addListener: noop },
        },
      },
      isReady: () => listeners.length > 0,
      send: (message) => listeners.forEach((f) => f(message)),
      closePort: () => closed.forEach((f) => f()),
    })
  })
  await page.goto(`https://${url}/a.html`)
  await page.addScriptTag({ content: readFileSync('build/content.js', 'utf8') })
  await page.waitForFunction('window.isReady()')
}

const send = (page: Page, message: object) =>
  page.evaluate(
    (m) => (window as unknown as { send: (m: object) => void }).send(m),
    message,
  )

// Kopfleiste mit höchster Ebene, verschobener body, Kasten weit unten
const article = (space: number, extra = '') => `<title>A</title>
<style>body{margin:0;transform:translateX(0)}
nav{position:sticky;top:0;height:90px;background:#ddd;z-index:2147483647}
article{max-width:640px;margin:auto}</style><nav>Zeitung</nav>
<article><h1>Leben am Fluss heute</h1><div style="height:${space}px">Bild</div>
<div data-external-selector="body-elements"><p data-selector="body-paragraph">Anfang</p></div>
<div id="faz-paywall">Abo</div><div style="height:1500px"></div></article>${extra}`

const badge = (page: Page) =>
  page.locator('.bibbot-progress-host [role=status]')
const box = (page: Page) => page.locator('.bibbot-shadow-host')

test('shows progress at the top while the box is out of sight', async ({
  page,
}) => {
  await openPage(page, article(1500))
  await expect(badge(page)).toBeInViewport({ ratio: 1 })
  await expect(badge(page)).toContainText('BibBot sucht')
  // Liegt über der Kopfleiste der Zeitung
  const onTop = await badge(page).evaluate((el) => {
    const { left, top } = el.getBoundingClientRect()
    return document.elementFromPoint(left + 20, top + 20).className
  })
  expect(onTop).toBe('bibbot-progress-host')
  expect(await page.evaluate(() => window.scrollY)).toBe(0)

  await send(page, { type: 'status', message: 'Artikel wird gesucht...' })
  await expect(badge(page)).toContainText('Artikel wird gesucht...')
  await badge(page).getByText('Anzeigen').click()
  await expect(box(page)).toBeInViewport()
  await expect(badge(page)).toBeHidden()
  await page.evaluate(() => window.scrollTo(0, 0))
  await expect(badge(page)).toBeVisible()
})

test('stays away while the box is visible, unless it is covered', async ({
  page,
}) => {
  await openPage(page, article(10))
  await expect(box(page)).toBeInViewport()
  await expect(badge(page)).toBeHidden()
  await page.evaluate(() => {
    const wall = document.createElement('div')
    wall.style.cssText = 'position:fixed;inset:0;background:#fff;z-index:99'
    document.body.append(wall)
  })
  await expect(badge(page)).toBeVisible()
})

test('confirms the article and goes away', async ({ page }) => {
  await openPage(page, article(1500))
  await send(page, { type: 'success', content: ['<p>Erster Absatz.</p>'] })
  await expect(badge(page)).toContainText('Der Artikel ist jetzt lesbar.')
  await expect(page.locator('article')).toContainText('Erster Absatz.')
  await expect(badge(page)).toHaveCount(0, { timeout: 6000 })
})

test('goes away on failure, abort, close and article change', async ({
  page,
}) => {
  const ends: [string, () => Promise<unknown>][] = [
    ['failure', () => send(page, { type: 'failed', message: 'Kein Treffer' })],
    ['abort', () => send(page, { type: 'abort' })],
    ['close', () => badge(page).getByLabel('schließen').click()],
    [
      'article change',
      () =>
        page.evaluate(() => {
          document.title = 'B'
          history.pushState({}, '', '/b.html')
        }),
    ],
  ]
  for (const [name, end] of ends) {
    await openPage(page, article(1500))
    await expect(badge(page), name).toBeVisible()
    await end()
    await expect(badge(page), name).toHaveCount(0)
  }
})

test('says when input is needed or the search broke off', async ({ page }) => {
  await openPage(page, article(1500))
  await send(page, { type: 'status', action: 'interaction_required' })
  await expect(box(page)).toBeInViewport()
  await expect(badge(page)).toBeHidden()
  await page.evaluate(() => window.scrollTo(0, 0))
  await expect(badge(page)).toContainText('in den geöffneten Tab wechseln')

  await send(page, { type: 'status', message: 'Weiter' })
  await page.evaluate('window.closePort()')
  await expect(badge(page)).toContainText('Suche unterbrochen')
})

test('long words stay clear of the button on a phone', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 })
  await openPage(page, article(1500))
  await send(page, {
    type: 'status',
    message: 'Bitte die Nutzungsbedingungen bestätigen',
  })
  await expect(badge(page)).toContainText('Nutzungsbedingungen')
  const overflow = await badge(page)
    .locator('span')
    .evaluate((el) => el.scrollWidth - el.clientWidth)
  expect(overflow).toBe(0)
})
