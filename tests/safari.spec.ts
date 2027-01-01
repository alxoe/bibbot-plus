import { expect, test } from '@playwright/test'
// Muss vor den Modulen der Erweiterung geladen sein
import { HOST, install, safari } from './fake_safari.js'
import { findMissingAccess, getNeededOrigins } from '../src/safari.js'
import TabRunner from '../src/tabrunner.js'

test.beforeEach(() => {
  install()
  safari.protocol = 'safari-web-extension:'
  safari.allowed = true
})

const missing = { failOnMissing: '.hit', failure: 'Artikel nicht gefunden' }
const match = {
  selectBestMatch: { linkSelector: 'a', titleSelector: 'b', failure: 'nichts' },
}
const changed = [{ result: null, error: 'Ein Fehler ist aufgetreten' }]

test('Seitenwechsel in Safari gilt nicht als fehlender Treffer', async () => {
  const runner = new TabRunner(1, {})
  safari.injections = changed
  for (const action of [
    missing,
    match,
    { extract: 'pre', convert: 'preToParagraph' },
    { captcha: '#captcha' },
  ]) {
    await expect(runner.runAction(action as never)).rejects.toThrow(
      'frame was removed',
    )
  }
  // Nach einem Klick ist der Seitenwechsel gewollt
  await expect(runner.runAction({ click: 'a' })).resolves.toBeFalsy()
})

test('echte Antworten bleiben in Safari, was sie sind', async () => {
  const runner = new TabRunner(1, {})
  safari.injections = [{ result: false }]
  await expect(runner.runAction(missing)).rejects.toThrow(
    'Artikel nicht gefunden',
  )
  safari.injections = [{ result: [] }]
  await expect(runner.runAction(match as never)).rejects.toThrow('nichts')
  safari.injections = [{ result: true }]
  await expect(runner.runAction(missing)).resolves.toBe(true)
})

test('fehlender Zugriff wird erklärt, auch beim Klicken', async () => {
  safari.injections = [
    { error: 'Failed. Extension does not have access to this frame.' },
  ]
  await expect(new TabRunner(1, {}).runAction({ click: 'a' })).rejects.toThrow(
    'Safari erlaubt BibBot den Zugriff',
  )
})

test('nur Safari fragt nach den festen Adressen', async () => {
  const login = 'https://login.example/*'
  safari.allowed = false
  expect(getNeededOrigins([login])).toEqual([login, HOST])
  expect(await findMissingAccess([login])).toContain('Safari')
  safari.protocol = 'chrome-extension:'
  expect(getNeededOrigins([login])).toEqual([login])
  expect(await findMissingAccess([login])).toBeNull()
  // Leere Ergebnisse werten Chrome und Firefox wie bisher
  safari.injections = changed
  await expect(new TabRunner(1, {}).runAction(missing)).rejects.toThrow(
    'Artikel nicht gefunden',
  )
})
