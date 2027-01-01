import { calls, loginTab } from './fake_browser.js'

import { expect, test } from '@playwright/test'
import SourceBot from '../src/sourcebot.js'

const closeTab = async (active: boolean, userAgent: string) => {
  Object.defineProperty(globalThis, 'navigator', {
    value: { userAgent },
    configurable: true,
  })
  loginTab.active = active
  calls.length = 0
  await SourceBot.prototype.closeTab.call({ tabId: 7, articleTabId: 3 })
  return [...calls]
}

// Auf dem Handy sähe man sonst nach der Anmeldung irgendeinen anderen Tab
test('returns to the article on Android if the login tab is open', async () => {
  const android = 'Mozilla/5.0 (Android 15; Mobile; rv:147.0) Firefox/147.0'
  const desktop = 'Mozilla/5.0 (X11; Linux x86_64; rv:147.0) Firefox/147.0'
  expect(await closeTab(true, android)).toEqual([
    ['update', 3, { active: true }],
    ['remove', 7],
  ])
  expect(await closeTab(false, android)).toEqual([['remove', 7]])
  expect(await closeTab(true, desktop)).toEqual([['remove', 7]])
})
