import { readFileSync } from 'fs'
import { expect, test, type Page } from '@playwright/test'

// Echte Seiten der Erweiterung auf einem nachgebauten Handy mit
// Firefox-Kennung, braucht vorher `npm run build`
const userAgent =
  'Mozilla/5.0 (Android 15; Mobile; rv:147.0) Gecko/147.0 Firefox/147.0'
test.use({
  userAgent,
  viewport: { width: 320, height: 640 },
  isMobile: true,
  hasTouch: true,
})

const ORIGIN = 'https://bibbot.test'
const TYPES = {
  html: 'text/html; charset=utf-8',
  css: 'text/css',
  js: 'text/javascript; charset=utf-8',
  json: 'application/json',
  svg: 'image/svg+xml',
}

type Call = [string, unknown?]
const getCalls = (page: Page) =>
  page.evaluate(() => (window as unknown as { calls: Call[] }).calls)

const openPage = async (page: Page, path: string) => {
  await page.route('**/*', (route) => {
    const { pathname } = new URL(route.request().url())
    return route.fulfill({
      contentType: TYPES[pathname.split('.').pop()],
      body: readFileSync(`.${pathname}`),
    })
  })
  await page.addInitScript(() => {
    const calls = []
    const event = { addListener: () => undefined }
    const stored = {
      disabledSites: ['www.stuttgarter-nachrichten.de'],
      disabledReasons: { 'www.stuttgarter-nachrichten.de': 'problem' },
      testResults: {
        'www.zeit.de': {
          url: 'https://www.zeit.de/a',
          outcome: 'found',
          date: '',
          detail: 'Die Donaudampfschifffahrtsgesellschaftskapitäne streiken',
        },
      },
    }
    const area = {
      get: async (defaults) =>
        Object.fromEntries(
          Object.keys(defaults).map((key) => [
            key,
            stored[key] ?? defaults[key],
          ]),
        ),
      set: async () => undefined,
    }
    const api = {
      runtime: {
        id: 'test',
        getManifest: () => ({ version: '1.3' }),
        getBrowserInfo: async () => ({}),
        getURL: () => 'moz-extension://test/',
        openOptionsPage: async () => calls.push(['options']),
      },
      action: {
        setBadgeText: async () => undefined,
        setBadgeBackgroundColor: async () => undefined,
      },
      permissions: {
        getAll: async () => ({ origins: [] }),
        request: async () => true,
      },
      storage: { sync: area, local: area, session: area, onChanged: event },
      tabs: {
        query: async () => [{ id: 1, url: 'https://www.zeit.de/a' }],
        create: async ({ url }) => calls.push(['create', url]),
      },
    }
    Object.assign(window, {
      calls,
      browser: api,
      chrome: api,
      close: () => calls.push(['close']),
    })
  })
  await page.goto(`${ORIGIN}/${path}`)
}

for (const path of [
  'popup/popup.html',
  'options/options.html',
  'testmode/testmode.html',
]) {
  test(`fits a narrow screen: ${path}`, async ({ page }) => {
    await openPage(page, path)
    await expect(
      page.locator('#site-actions button, #disabled-sites li, #results li'),
    ).not.toHaveCount(0)
    await page.evaluate(() => {
      document.querySelectorAll('details').forEach((el) => (el.open = true))
      const running = document.querySelector<HTMLElement>('#running')
      if (running) {
        running.hidden = false
      }
    })
    const tooWide = await page.evaluate(() =>
      [...document.querySelectorAll('body *')]
        .filter((el) => el.getClientRects().length > 0)
        .filter((el) => el.getBoundingClientRect().right > screen.width + 1)
        .map((el) => `${el.tagName}#${el.id}`),
    )
    expect(tooWide).toEqual([])
    expect(await page.evaluate(() => window.innerWidth)).toBe(320)
    const buttons = await page
      .locator('button:visible')
      .evaluateAll((els) =>
        els
          .map((el) => el.getBoundingClientRect().height)
          .filter((h) => h < 44),
      )
    expect(buttons).toEqual([])
  })
}

test('popup opens links in a tab and closes itself', async ({ page }) => {
  await openPage(page, 'popup/popup.html')
  await page.locator('#help-wanted').tap()
  await expect
    .poll(() => getCalls(page))
    .toEqual([['create', `${ORIGIN}/testmode/testmode.html`], ['close']])
  await page.locator('#settings').tap()
  await expect
    .poll(async () => (await getCalls(page)).slice(2))
    .toEqual([['options'], ['close']])
})

test('library can be picked by touch', async ({ page }) => {
  await openPage(page, 'options/options.html')
  await page.locator('#library-search').tap()
  await page.locator('#library-search').fill('Wiesb')
  await page.locator('#library-list li').first().tap()
  await expect(page.locator('#library-search')).toHaveValue(/Wiesbaden/)
})

test('permission hint goes away even after a late answer', async ({ page }) => {
  await page.clock.install()
  await openPage(page, 'options/options.html')
  await page.evaluate(() => {
    const { permissions } = (window as unknown as { browser: typeof browser })
      .browser
    let origins = []
    permissions.getAll = async () => ({ origins })
    permissions.request = (asked) =>
      new Promise((resolve) => {
        document.addEventListener('granted', () => {
          origins = asked.origins
          resolve(true)
        })
      })
  })
  await page.locator('#library-search').fill('Wiesb')
  await page.locator('#library-list li').first().tap()
  for (const input of await page.locator('#provider-options input').all()) {
    if (await input.isVisible()) {
      await input.fill('1')
    }
  }
  await page.locator('#save-button').tap()
  const status = page.locator('#save-status')
  await expect(status).toContainText('Berechtigung für die Login-Seite')
  await page.clock.runFor(10000)
  await page.evaluate(() => document.dispatchEvent(new Event('granted')))
  await expect(status).toContainText('Fertig')
})
