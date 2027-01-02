import { expect, test } from '@playwright/test'
import sites from '../src/sites.js'

const PERSON = 'Erika Muster*, 28, Angestellte in einem Büro'
const LONG =
  'An diesem Morgen war es draußen noch dunkel und im ganzen Haus brannte nur eine einzige Lampe.'
const OTHER =
  'Später am Tag kam dann doch noch Besuch und alle saßen lange zusammen am großen Tisch.'

const getQuery = (paragraphs: string[], secondChild: string | null) => {
  const toElement = (innerText: string) => ({ innerText })
  const root = {
    querySelector: (selector: string) => {
      const text = selector.includes(':nth-child(2)')
        ? secondChild
        : selector.endsWith('.paragraph')
          ? paragraphs[0]
          : null
      return text ? toElement(text) : null
    },
    querySelectorAll: () => paragraphs.map(toElement),
  } as unknown as HTMLElement
  const query = sites['www.zeit.de'].selectors.query as (
    root: HTMLElement,
  ) => string
  return query(root)
}

test('keeps using a long second paragraph', () => {
  expect(getQuery([OTHER, LONG], LONG)).toBe(
    '"Morgen war es draußen noch dunkel und im ganzen Haus brannte nur eine"',
  )
})

test('skips a short line about a person', () => {
  expect(getQuery([PERSON, LONG], PERSON)).toBe(
    '"Morgen war es draußen noch dunkel und im ganzen Haus brannte nur eine"',
  )
})

test('falls back to the short paragraph if there is no longer one', () => {
  expect(getQuery([PERSON], PERSON)).toBe('"28 Angestellte in einem Büro"')
})
