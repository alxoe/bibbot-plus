import { execFile } from 'child_process'
import { mkdirSync, writeFileSync } from 'fs'
import { createServer } from 'http'
import type { AddressInfo } from 'net'
import { expect, test } from '@playwright/test'

const TOKEN = 'geheimes-token'
const ITEM = '/v2/publishers/haendler/items/erweiterung'
const UPLOAD = `POST /upload${ITEM}:upload`
const PUBLISH = `POST ${ITEM}:publish`
const CANCEL = `POST ${ITEM}:cancelSubmission`

interface Store {
  published?: string
  submitted?: [version: string, state: string]
  flags?: object
  upload?: string
  // Stand bei den Abfragen nach dem Hochladen
  processing?: string[]
  result?: string
  unauthorized?: boolean
  brokenOnce?: boolean
}

const revision = (crxVersion: string, state: string) => ({
  state,
  distributionChannels: [{ deployPercentage: 100, crxVersion }],
})

// Nachgebaute Schnittstelle von Google, es geht nichts nach draußen
async function run(dir: string, store: Store, env = {}) {
  const calls: string[] = []
  const bodies: string[] = []
  const processing = [...(store.processing || [])]
  const server = createServer((req, res) => {
    const chunks: Buffer[] = []
    req.on('data', (chunk) => chunks.push(chunk))
    req.on('end', () => {
      const send = (code: number, data: unknown) => {
        res.writeHead(code)
        res.end(JSON.stringify(data))
      }
      const call = `${req.method} ${req.url}`
      calls.push(call)
      if (store.unauthorized || req.headers.authorization !== `Bearer ${TOKEN}`)
        return send(401, {})
      if (store.brokenOnce && calls.length === 1) return send(503, {})
      if (req.method === 'POST') bodies.push(Buffer.concat(chunks).toString())
      if (call === `GET ${ITEM}:fetchStatus`)
        return send(200, {
          ...store.flags,
          ...(store.published && {
            publishedItemRevisionStatus: revision(store.published, 'PUBLISHED'),
          }),
          ...(store.submitted && {
            submittedItemRevisionStatus: revision(...store.submitted),
          }),
          ...(calls.includes(UPLOAD) && {
            lastAsyncUploadState: processing.shift(),
          }),
        })
      if (call === UPLOAD)
        return send(200, { uploadState: store.upload || 'SUCCEEDED' })
      if (call === CANCEL) return send(200, {})
      if (call === PUBLISH)
        return send(200, {
          state: store.result || 'PENDING_REVIEW',
          warningInfo: { warnings: [{ description: 'Viele Zugriffsrechte' }] },
        })
      send(500, {})
    })
  })
  await new Promise<void>((resolve) =>
    server.listen(0, '127.0.0.1', () => resolve()),
  )
  mkdirSync(`${dir}/dist`, { recursive: true })
  writeFileSync(`${dir}/dist/bibbot-plus-chrome.zip`, 'paket')
  const { port } = server.address() as AddressInfo
  const result = await new Promise<{ code: number; output: string }>(
    (resolve) =>
      execFile(
        process.execPath,
        [`${process.cwd()}/chrome-einreichen.mjs`],
        {
          cwd: dir,
          env: {
            PATH: process.env.PATH,
            CWS_URL: `http://127.0.0.1:${port}`,
            CWS_INTERVAL_MS: '5',
            CWS_MAX_WAIT_MS: '300',
            CHROME_TOKEN: TOKEN,
            CHROME_PUBLISHER_ID: 'haendler',
            CHROME_ITEM_ID: 'erweiterung',
            VERSION: '1.10',
            ...env,
          },
        },
        (error, stdout, stderr) =>
          resolve({ code: error ? 1 : 0, output: stdout + stderr }),
      ),
  )
  server.close()
  expect(result.output).not.toContain(TOKEN)
  return {
    ...result,
    bodies,
    posts: calls.filter((call) => call.startsWith('POST')),
  }
}

for (const [name, store, message, posts] of [
  [
    'Neue Version wird hochgeladen und eingereicht',
    { published: '1.9', brokenOnce: true },
    'Version 1.10 ist eingereicht',
    [UPLOAD, PUBLISH],
  ],
  [
    'Auf die Verarbeitung wird gewartet',
    {
      published: '1.9',
      upload: 'IN_PROGRESS',
      processing: ['IN_PROGRESS', 'SUCCEEDED'],
    },
    'Version 1.10 ist eingereicht',
    [UPLOAD, PUBLISH],
  ],
  [
    'Ältere Version in Prüfung wird ersetzt',
    { published: '1.8', submitted: ['1.9', 'PENDING_REVIEW'] },
    'Version 1.9 war noch in Prüfung',
    [CANCEL, UPLOAD, PUBLISH],
  ],
  [
    'Nach einer abgelehnten älteren Version geht es weiter',
    { submitted: ['1.9', 'REJECTED'] },
    'Version 1.10 ist eingereicht',
    [UPLOAD, PUBLISH],
  ],
  [
    'Freigegebene Version wird nur noch veröffentlicht',
    { submitted: ['1.10', 'STAGED'], result: 'PUBLISHED' },
    'ist im Chrome Web Store veröffentlicht',
    [PUBLISH],
  ],
  [
    'Veröffentlichte Version wird nicht noch einmal eingereicht',
    { published: '1.10' },
    'es gibt nichts zu tun',
    [],
  ],
  [
    'Version in Prüfung bleibt unberührt',
    { submitted: ['1.10', 'PENDING_REVIEW'] },
    'liegt bei Google zur Prüfung',
    [],
  ],
] as [string, Store, string, string[]][]) {
  test(name, async () => {
    const result = await run(test.info().outputPath(), store)
    expect(result.output).toContain(message)
    expect(result.code).toBe(0)
    expect(result.posts).toEqual(posts)
    if (posts.includes(UPLOAD)) expect(result.bodies).toContain('paket')
    if (posts.includes(PUBLISH))
      expect(result.output).toContain('Viele Zugriffsrechte')
  })
}

for (const [name, store, env, message, posts] of [
  ['Ablehnung', { submitted: ['1.10', 'REJECTED'] }, {}, 'abgelehnt', []],
  ['Sperre', { flags: { takenDown: true } }, {}, 'gesperrt', []],
  ['Verwarnung', { flags: { warned: true } }, {}, 'verwarnt', []],
  [
    'Neuere Version im Store',
    { submitted: ['2.0', 'PENDING_REVIEW'] },
    {},
    'neuere Version',
    [],
  ],
  ['Kaputtes Paket', { upload: 'FAILED' }, {}, 'nicht angenommen', [UPLOAD]],
  [
    'Hängende Verarbeitung',
    { upload: 'IN_PROGRESS', processing: Array(999).fill('IN_PROGRESS') },
    {},
    'verarbeitet das Paket noch',
    [UPLOAD],
  ],
  ['Fehlender Zugang', { unauthorized: true }, {}, 'Dienstkonto', []],
  ['Fehlende Angabe', {}, { CHROME_ITEM_ID: '' }, 'CHROME_ITEM_ID fehlt', []],
] as [string, Store, object, string, string[]][]) {
  test(`${name} bricht mit klarer Meldung ab`, async () => {
    const result = await run(test.info().outputPath(), store, env)
    expect(result.code).toBe(1)
    expect(result.output).toContain(message)
    expect(result.posts).toEqual(posts)
  })
}
