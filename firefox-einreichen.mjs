// Reicht dist/bibbot-plus-firefox.zip samt Quellcode bei Mozilla ein („On your own“), wartet auf die Freigabe
// und speichert die signierte Datei als dist/signiert.xpi. Liegt die Version schon bei Mozilla, wird sie nur abgeholt.
// Braucht AMO_API_KEY und AMO_API_SECRET, beide werden nie ausgegeben. Läuft in .github/workflows/firefox-signieren.yml.
// Schnittstelle: https://mozilla.github.io/addons-server/topics/api/addons.html
import { createHmac, randomUUID } from 'node:crypto'
import { readFileSync, writeFileSync } from 'node:fs'
import { setTimeout as sleep } from 'node:timers/promises'

const env = process.env
const api = new URL(env.AMO_URL || 'https://addons.mozilla.org/api/v5/addons/')
const interval = Number(env.AMO_INTERVAL_MS || 60_000)
const maxWait = Number(env.AMO_MAX_WAIT_MS || 5 * 60 * 60_000)
const key = env.AMO_API_KEY?.trim()
const secret = env.AMO_API_SECRET?.trim()

const fail = (message) => {
  // %0A: mehrzeilige Meldungen in GitHub Actions
  const text = message.replace(/%/g, '%25').replace(/\r?\n/g, '%0A')
  console.log(env.GITHUB_ACTIONS ? `::error::${text}` : message)
  process.exit(1)
}

// Jede Anfrage braucht ein eigenes Token, höchstens fünf Minuten gültig
function token() {
  const encode = (value) =>
    Buffer.from(JSON.stringify(value)).toString('base64url')
  const iat = Math.floor(Date.now() / 1000)
  const content = `${encode({ alg: 'HS256', typ: 'JWT' })}.${encode({ iss: key, jti: randomUUID(), iat, exp: iat + 240 })}`
  return `${content}.${createHmac('sha256', secret).update(content).digest('base64url')}`
}

async function request(path, options = {}) {
  const url = new URL(path, api)
  // Das Token geht nur an Mozilla
  if (url.origin !== api.origin) fail(`Unerwartete Adresse: ${url.origin}`)
  const response = await fetch(url, {
    ...options,
    headers: { Authorization: `JWT ${token()}` },
    signal: AbortSignal.timeout(120_000),
  })
  if (response.status === 401)
    fail(
      'Mozilla lehnt die Schlüssel ab. Bitte AMO_API_KEY und AMO_API_SECRET bei GitHub prüfen.',
    )
  return response
}

async function json(response, step) {
  if (!response.ok)
    fail(`${step}: Mozilla meldet ${response.status}\n${await response.text()}`)
  return response.json()
}

// Abfragen ändern nichts, deshalb bei Netzfehlern und Überlastung einfach später noch einmal
async function get(path) {
  for (let attempt = 1; ; attempt++) {
    let problem
    try {
      const response = await request(path)
      if (response.status < 500 && response.status !== 429) return response
      problem = `Status ${response.status}`
    } catch (error) {
      problem = error.message
    }
    if (attempt === 5) fail(`Mozilla ist nicht erreichbar: ${problem}`)
    await sleep(interval * attempt)
  }
}

const file = (path) => new File([readFileSync(path)], path.split('/').pop())

function form(fields) {
  const data = new FormData()
  for (const [name, value] of Object.entries(fields)) data.set(name, value)
  return data
}

async function submit(versions) {
  let upload = await json(
    await request('upload/', {
      method: 'POST',
      body: form({
        channel: 'unlisted',
        upload: file('dist/bibbot-plus-firefox.zip'),
      }),
    }),
    'Hochladen',
  )
  const end = Date.now() + 10 * 60_000
  while (!upload.processed) {
    if (Date.now() > end)
      fail('Mozillas automatische Prüfung dauert zu lange. Bitte neu starten.')
    await sleep(Math.min(interval, 5000))
    upload = await json(await get(`upload/${upload.uuid}/`), 'Prüfung')
  }
  if (!upload.valid) {
    const errors = (upload.validation?.messages || [])
      .filter(({ type }) => type === 'error')
      .map(({ message, file }) => [message, file].filter(Boolean).join(' – '))
    fail(
      `Mozillas automatische Prüfung hat Fehler gefunden:\n${errors.join('\n')}`,
    )
  }
  // Paket und Quellcode in einer Anfrage, damit keine Version ohne Quellcode entsteht
  return json(
    await request(versions, {
      method: 'POST',
      body: form({
        upload: upload.uuid,
        source: file('dist/bibbot-plus-quellcode.zip'),
      }),
    }),
    'Einreichen',
  )
}

if (!key || !secret)
  fail(
    'AMO_API_KEY oder AMO_API_SECRET fehlt, siehe docs/firefox-signieren.md.',
  )

const manifest = JSON.parse(readFileSync('manifest.json', 'utf8'))
const versions = `addon/${manifest.browser_specific_settings.gecko.id}/versions/`
// Das v sorgt dafür, dass Mozilla die Angabe als Versionsnummer liest und nicht als interne Nummer
const current = `${versions}v${manifest.version}/`

const found = await get(current)
let version
if (found.status === 404) {
  console.log(`Version ${manifest.version} wird eingereicht.`)
  version = await submit(versions)
  console.log('Eingereicht, samt Quellcode.')
} else {
  version = await json(found, 'Abfrage')
  console.log(
    `Version ${manifest.version} liegt schon bei Mozilla und wird nur abgeholt.`,
  )
}
if (version.channel !== 'unlisted')
  fail(
    `Version ${manifest.version} ist bei Mozilla nicht als „On your own“ eingereicht.`,
  )

const end = Date.now() + maxWait
while (version.file.status !== 'public') {
  if (version.file.status === 'disabled')
    fail(
      `Mozilla hat Version ${manifest.version} abgelehnt oder deaktiviert. Der Grund steht in der Mail von Mozilla.`,
    )
  if (Date.now() > end)
    fail(
      `Mozilla hat Version ${manifest.version} noch nicht freigegeben. Klicke nach Mozillas Mail auf dieser Seite auf „Re-run failed jobs“, die Datei wird dann nur abgeholt.`,
    )
  console.log('Wartet auf die Freigabe von Mozilla.')
  await sleep(interval)
  version = await json(await get(current), 'Abfrage')
}

const download = await get(version.file.url)
if (!download.ok) fail(`Herunterladen: Mozilla meldet ${download.status}`)
writeFileSync('dist/signiert.xpi', Buffer.from(await download.arrayBuffer()))
console.log('Freigegeben und heruntergeladen.')
