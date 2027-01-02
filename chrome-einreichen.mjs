// Lädt dist/bibbot-plus-chrome.zip in den Chrome Web Store und reicht es zur Prüfung ein. Nach Googles Freigabe
// geht die Version von selbst online. Liegt sie schon dort, wird nichts eingereicht, nur der Stand gemeldet.
// Braucht CHROME_TOKEN, CHROME_PUBLISHER_ID, CHROME_ITEM_ID und VERSION. Läuft in .github/workflows/chrome-store.yml.
// Schnittstelle: https://developer.chrome.com/docs/webstore/api/reference/rest
import { appendFileSync, readFileSync } from 'node:fs'
import { setTimeout as sleep } from 'node:timers/promises'

const env = process.env
const api = env.CWS_URL || 'https://chromewebstore.googleapis.com'
const interval = Number(env.CWS_INTERVAL_MS || 5000)
const maxWait = Number(env.CWS_MAX_WAIT_MS || 10 * 60_000)
const version = env.VERSION

const fail = (message) => {
  // %0A: mehrzeilige Meldungen in GitHub Actions
  const text = message.replace(/%/g, '%25').replace(/\r?\n/g, '%0A')
  console.log(env.GITHUB_ACTIONS ? `::error::${text}` : message)
  process.exit(1)
}

const done = (message) => {
  console.log(env.GITHUB_ACTIONS ? `::notice::${message}` : message)
  if (env.GITHUB_STEP_SUMMARY)
    appendFileSync(env.GITHUB_STEP_SUMMARY, `${message}\n`)
  process.exit(0)
}

for (const name of [
  'CHROME_TOKEN',
  'CHROME_PUBLISHER_ID',
  'CHROME_ITEM_ID',
  'VERSION',
])
  if (!env[name]) fail(`${name} fehlt. Anleitung: docs/chrome-store.md`)

const item = `v2/publishers/${env.CHROME_PUBLISHER_ID}/items/${env.CHROME_ITEM_ID}`

async function request(path, step, options = {}) {
  let response
  try {
    response = await fetch(`${api}/${path}`, {
      ...options,
      headers: {
        Authorization: `Bearer ${env.CHROME_TOKEN}`,
        ...options.headers,
      },
      signal: AbortSignal.timeout(120_000),
    })
  } catch (error) {
    return {
      problem: `${step}: Google ist nicht erreichbar (${error.message})`,
    }
  }
  const text = await response.text()
  if (response.ok) return { data: JSON.parse(text || '{}') }
  const hint = [401, 403, 404].includes(response.status)
    ? '\nStimmen Händler-ID und Erweiterungs-ID, und ist das Dienstkonto im Store unter „Account“ eingetragen?'
    : ''
  return {
    problem: `${step}: Google meldet ${response.status}\n${text}${hint}`,
    again: response.status >= 500 || response.status === 429,
  }
}

// Der Stand lässt sich gefahrlos mehrmals abfragen
async function fetchStatus() {
  for (let attempt = 1; ; attempt++) {
    const { data, problem, again } = await request(
      `${item}:fetchStatus`,
      'Abfrage',
    )
    if (data) return data
    if (again === false || attempt === 5) fail(problem)
    await sleep(interval * attempt)
  }
}

async function post(path, step, options) {
  const { data, problem } = await request(path, step, {
    method: 'POST',
    ...options,
  })
  return data || fail(problem)
}

const sendJson = (path, step, body = {}) =>
  post(path, step, {
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })

const compare = (a, b) => {
  const [x, y] = [a, b].map((v) => v.split('.').map(Number))
  for (let i = 0; i < Math.max(x.length, y.length); i++) {
    const diff = (x[i] || 0) - (y[i] || 0)
    if (diff) return diff
  }
  return 0
}

const versionOf = (revision) =>
  revision?.distributionChannels
    ?.map(({ crxVersion }) => crxVersion)
    .filter(Boolean)
    .sort(compare)
    .pop()

const status = await fetchStatus()
if (status.takenDown || status.warned)
  fail(
    `Google hat BibBot Plus im Store ${status.takenDown ? 'gesperrt' : 'verwarnt'}. Der Grund steht im Developer Dashboard, eingereicht wurde nichts.`,
  )

const published = versionOf(status.publishedItemRevisionStatus)
if (published && compare(published, version) >= 0)
  done(
    `Im Chrome Web Store ist schon Version ${published} veröffentlicht, es gibt nichts zu tun.`,
  )

const submitted = versionOf(status.submittedItemRevisionStatus)
const state = status.submittedItemRevisionStatus?.state
if (submitted) {
  const order = compare(submitted, version)
  if (order > 0)
    fail(
      `Im Chrome Web Store liegt mit ${submitted} schon eine neuere Version als ${version}.`,
    )
  if (order === 0 && state === 'PENDING_REVIEW')
    done(
      `Version ${version} liegt bei Google zur Prüfung und geht danach von selbst online.`,
    )
  if (order === 0 && state === 'REJECTED')
    fail(
      `Google hat Version ${version} abgelehnt. Der Grund steht in der Mail von Google und im Developer Dashboard.`,
    )
  // Solange eine ältere Version geprüft wird, nimmt Google keine neue an
  if (order < 0 && state === 'PENDING_REVIEW') {
    await sendJson(`${item}:cancelSubmission`, 'Zurückziehen')
    console.log(`Version ${submitted} war noch in Prüfung und wird ersetzt.`)
  }
}

if (!(submitted && compare(submitted, version) === 0 && state === 'STAGED')) {
  const upload = await post(`upload/${item}:upload`, 'Hochladen', {
    headers: { 'Content-Type': 'application/zip' },
    body: readFileSync('dist/bibbot-plus-chrome.zip'),
  })
  let uploadState = upload.uploadState
  const end = Date.now() + maxWait
  while (uploadState === 'IN_PROGRESS') {
    if (Date.now() > end)
      fail('Google verarbeitet das Paket noch. Bitte später neu starten.')
    await sleep(interval)
    uploadState = (await fetchStatus()).lastAsyncUploadState
  }
  if (uploadState !== 'SUCCEEDED')
    fail(
      `Google hat das Paket nicht angenommen (${uploadState}). Der Grund steht im Developer Dashboard.`,
    )
  console.log('Hochgeladen.')
}

const result = await sendJson(`${item}:publish`, 'Einreichen', {
  publishType: 'DEFAULT_PUBLISH',
})
for (const { description, reason } of result.warningInfo?.warnings || [])
  console.log(
    `${env.GITHUB_ACTIONS ? '::warning::' : ''}Hinweis von Google: ${description || reason}`,
  )
if (result.state === 'PENDING_REVIEW')
  done(
    `Version ${version} ist eingereicht. Nach Googles Prüfung geht sie von selbst online, das dauert meist ein paar Tage.`,
  )
if (['PUBLISHED', 'PUBLISHED_TO_TESTERS'].includes(result.state))
  done(`Version ${version} ist im Chrome Web Store veröffentlicht.`)
fail(
  `Google meldet nach dem Einreichen einen unerwarteten Stand: ${result.state}`,
)
