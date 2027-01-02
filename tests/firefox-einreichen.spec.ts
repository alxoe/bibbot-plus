import { execFile } from 'child_process'
import { createHmac } from 'crypto'
import { cpSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'fs'
import { createServer } from 'http'
import type { AddressInfo } from 'net'
import { expect, test } from '@playwright/test'

const SECRET = 'geheimes-geheimnis'
const { version: VERSION } = JSON.parse(readFileSync('manifest.json', 'utf8'))
const VERSIONS = '/addon/bibbot-plus@alxoe.github.io/versions/'

interface Mozilla {
  // Status der Version vor dem Start, undefined: noch nicht eingereicht
  status?: string
  // Status bei den folgenden Abfragen
  next?: string[]
  valid?: boolean
  unauthorized?: boolean
  brokenOnce?: boolean
}

// Nachgebaute Schnittstelle von Mozilla, es geht nichts nach draußen
async function run(dir: string, mozilla: Mozilla, env = {}) {
  let status = mozilla.status
  const next = [...(mozilla.next || [])]
  const calls: string[] = []
  const bodies: string[] = []
  const tokens = new Set<string>()
  const server = createServer((req, res) => {
    const chunks: Buffer[] = []
    req.on('data', (chunk) => chunks.push(chunk))
    req.on('end', () => {
      const send = (code: number, data: unknown) => {
        res.writeHead(code)
        res.end(typeof data === 'string' ? data : JSON.stringify(data))
      }
      const path = decodeURIComponent(req.url || '')
      calls.push(`${req.method} ${path}`)
      const jwt = (req.headers.authorization || '').replace(/^JWT /, '')
      const [head, payload, signature] = jwt.split('.')
      const claims = JSON.parse(Buffer.from(payload, 'base64url').toString())
      const expected = createHmac('sha256', SECRET)
        .update(`${head}.${payload}`)
        .digest('base64url')
      if (
        mozilla.unauthorized ||
        signature !== expected ||
        claims.exp - claims.iat > 300 ||
        tokens.has(claims.jti)
      )
        return send(401, {})
      tokens.add(claims.jti)
      if (mozilla.brokenOnce && calls.length === 1) return send(503, 'kaputt')
      const origin = `http://127.0.0.1:${(server.address() as AddressInfo).port}`
      const detail = () => ({
        channel: 'unlisted',
        file: { status, url: `${origin}/datei.xpi` },
      })
      if (req.method === 'POST') bodies.push(Buffer.concat(chunks).toString())
      if (path === '/upload/')
        return send(201, { uuid: 'u1', processed: false })
      if (path === '/upload/u1/')
        return send(200, {
          uuid: 'u1',
          processed: true,
          valid: mozilla.valid !== false,
          validation: {
            messages: [{ type: 'error', message: 'Kaputtes Manifest' }],
          },
        })
      if (path === VERSIONS) {
        status = 'unreviewed'
        return send(201, detail())
      }
      if (path === `${VERSIONS}v${VERSION}/`) {
        if (!status) return send(404, {})
        const answer = detail()
        status = next.shift() || status
        return send(200, answer)
      }
      if (path === '/datei.xpi') return send(200, 'signiert')
      send(500, {})
    })
  })
  await new Promise<void>((resolve) =>
    server.listen(0, '127.0.0.1', () => resolve()),
  )
  mkdirSync(`${dir}/dist`, { recursive: true })
  cpSync('manifest.json', `${dir}/manifest.json`)
  writeFileSync(`${dir}/dist/bibbot-plus-firefox.zip`, 'paket')
  writeFileSync(`${dir}/dist/bibbot-plus-quellcode.zip`, 'quellcode')
  const { port } = server.address() as AddressInfo
  const result = await new Promise<{ code: number; output: string }>(
    (resolve) =>
      execFile(
        process.execPath,
        [`${process.cwd()}/firefox-einreichen.mjs`],
        {
          cwd: dir,
          env: {
            PATH: process.env.PATH,
            AMO_URL: `http://127.0.0.1:${port}/`,
            AMO_INTERVAL_MS: '5',
            AMO_MAX_WAIT_MS: '2000',
            AMO_API_KEY: 'user:1:2',
            AMO_API_SECRET: SECRET,
            ...env,
          },
        },
        (error, stdout, stderr) =>
          resolve({ code: error ? 1 : 0, output: stdout + stderr }),
      ),
  )
  server.close()
  expect(result.output).not.toContain(SECRET)
  expect(result.output).not.toContain('user:1:2')
  return { ...result, calls, bodies, file: `${dir}/dist/signiert.xpi` }
}

const posts = (calls: string[]) => calls.filter((c) => c.startsWith('POST'))

test('Neue Version wird samt Quellcode eingereicht und abgeholt', async () => {
  const result = await run(test.info().outputPath(), {
    next: ['unreviewed', 'public'],
  })
  expect(result.output).toContain('Freigegeben und heruntergeladen')
  expect(result.code).toBe(0)
  expect(posts(result.calls)).toEqual(['POST /upload/', `POST ${VERSIONS}`])
  expect(result.bodies[0]).toContain('unlisted')
  expect(result.bodies[0]).toContain('filename="bibbot-plus-firefox.zip"')
  expect(result.bodies[1]).toContain('u1')
  expect(result.bodies[1]).toContain('filename="bibbot-plus-quellcode.zip"')
  expect(readFileSync(result.file, 'utf8')).toBe('signiert')
})

test('Eingereichte Version wird nur abgeholt, auch nach einer Störung', async () => {
  const result = await run(test.info().outputPath(), {
    status: 'unreviewed',
    next: ['public'],
    brokenOnce: true,
  })
  expect(result.code).toBe(0)
  expect(posts(result.calls)).toEqual([])
  expect(readFileSync(result.file, 'utf8')).toBe('signiert')
})

for (const [name, mozilla, env, message, submitted] of [
  ['Ablehnung', { status: 'disabled' }, {}, 'abgelehnt', 0],
  [
    'Noch keine Freigabe',
    { status: 'unreviewed' },
    { AMO_MAX_WAIT_MS: '20' },
    'noch nicht freigegeben',
    0,
  ],
  ['Fehler im Paket', { valid: false }, {}, 'Kaputtes Manifest', 1],
  [
    'Falsche Schlüssel',
    { unauthorized: true },
    {},
    'lehnt die Schlüssel ab',
    0,
  ],
  ['Fehlende Schlüssel', {}, { AMO_API_SECRET: '' }, 'fehlt', 0],
] as [string, Mozilla, object, string, number][]) {
  test(`${name} bricht mit klarer Meldung ab`, async () => {
    const result = await run(test.info().outputPath(), mozilla, env)
    expect(result.code).toBe(1)
    expect(result.output).toContain(message)
    expect(posts(result.calls)).toHaveLength(submitted)
    expect(existsSync(result.file)).toBe(false)
  })
}
