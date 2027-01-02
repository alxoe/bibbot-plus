import { NotFoundError } from './notfound.js'

export const ACTION_TARGET_WAIT_MS = 10000
const ACTION_TARGET_RETRY_MS = 100

export function getFailOnMissingActionCode(
  selector,
  failure,
  waitMs = ACTION_TARGET_WAIT_MS,
  emptyText = '',
) {
  return {
    func: (selector, waitMs, retryMs, emptyText) => {
      // Echte Zeit statt gezählter Versuche: In Tabs im Hintergrund bremst der
      // Browser Timer auf einen Aufruf pro Sekunde
      const deadline = Date.now() + waitMs
      let emptySince = 0
      const find = () => {
        if (document.querySelector(selector) !== null) {
          return Promise.resolve(true)
        }
        const now = Date.now()
        // Sagt die Seite selbst, dass es nichts gibt, nicht weiter warten.
        // Kurz stehen muss es, falls Treffer noch nachladen.
        if (emptyText && document.body.innerText.includes(emptyText)) {
          emptySince = emptySince || now
        } else {
          emptySince = 0
        }
        if (now >= deadline || (emptySince && now - emptySince >= 1500)) {
          return Promise.resolve(false)
        }
        return new Promise((resolve) => {
          window.setTimeout(() => resolve(find()), retryMs)
        })
      }
      return find()
    },
    args: [selector, waitMs, ACTION_TARGET_RETRY_MS, emptyText],
    needsResult: true,
    resultFunc: (result) => {
      if (result === true) {
        return result
      }
      throw new NotFoundError(failure)
    },
  }
}
