import { expect, test } from '@playwright/test'
import { widenSearch } from '../src/notfound.js'

const dates = { dateStart: '20.12.2026', dateEnd: '25.12.2026' }

test('widens the period for an exact query', () => {
  const query = '"kann in verschiedenen Formen kommen"'
  expect(widenSearch({ query, ...dates })).toEqual({
    query,
    dateStart: '20.11.2026',
    dateEnd: '08.01.2027',
  })
})

test('does not widen when a wrong article could be found', () => {
  expect(widenSearch({ query: 'Untergang Staaten', ...dates })).toBeNull()
  expect(widenSearch({ query: '"kann in verschiedenen"' })).toBeNull()
})
