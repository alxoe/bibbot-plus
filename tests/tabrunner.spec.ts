import { expect, test } from '@playwright/test'
import { getFailOnMissingActionCode } from '../src/actiontarget.js'

const originalDocument = global.document
const originalWindow = global.window
const originalSetTimeout = global.setTimeout

test.afterEach(() => {
  global.document = originalDocument
  global.window = originalWindow
})

async function runFailOnMissing(
  availableAfter: number,
  waitMs: number,
  emptyText?: string,
) {
  let queries = 0
  global.document = {
    querySelector: () => (++queries > availableAfter ? {} : null),
    body: { innerText: '0 Ergebnisse Nichts gefunden?' },
  } as Document
  global.window = {
    setTimeout: (callback) => originalSetTimeout(callback, 1),
  } as Window & typeof globalThis
  const actionCode = getFailOnMissingActionCode(
    '.result',
    'Artikel nicht gefunden',
    waitMs,
    emptyText,
  )
  const result = actionCode.func(...actionCode.args)

  return actionCode.resultFunc(await result)
}

test('waits for a delayed failOnMissing target', async () => {
  await expect(runFailOnMissing(3, 300)).resolves.toBe(true)
})

test('uses the configured failure when a failOnMissing target stays absent', async () => {
  await expect(runFailOnMissing(Infinity, 10)).rejects.toThrow(
    'Artikel nicht gefunden',
  )
})

test('stops early when the page itself reports no results', async () => {
  const start = Date.now()
  await expect(
    runFailOnMissing(Infinity, 20000, 'Nichts gefunden?'),
  ).rejects.toThrow('Artikel nicht gefunden')
  expect(Date.now() - start).toBeLessThan(5000)
})
