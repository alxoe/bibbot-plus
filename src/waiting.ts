import * as browser from 'webextension-polyfill'

import { checkVersion, reserveBadge } from './version.js'

// Der Browser beendet das Hintergrundskript nach etwa 30 Sekunden ohne
// Ereignis. Ein Aufruf der Browser-Schnittstelle setzt diese Frist zurück.
const KEEP_ALIVE_INTERVAL = 20 * 1000

const waiting = new Set<object>()
let keepAlive: ReturnType<typeof setInterval> | undefined

// Solange ein Tab auf eine Eingabe wartet, steht ein „!“ am BibBot-Symbol.
// So fällt es auch auf, wenn gerade ein anderer Tab offen ist.
export const setWaiting = async (bot: object, isWaiting: boolean) => {
  if (isWaiting === waiting.has(bot)) {
    return
  }
  if (isWaiting) {
    waiting.add(bot)
  } else {
    waiting.delete(bot)
  }
  await reserveBadge(waiting.size > 0)
  if (waiting.size > 0) {
    keepAlive ??= setInterval(
      () => browser.runtime.getPlatformInfo(),
      KEEP_ALIVE_INTERVAL,
    )
    await browser.action.setBadgeBackgroundColor({ color: '#c25700' })
    await browser.action.setBadgeText({ text: '!' })
    return
  }
  clearInterval(keepAlive)
  keepAlive = undefined
  // Stellt den Hinweis auf eine neue Version wieder her
  await checkVersion()
}
