// Nachgebaute Zeitung, Anmeldung und Pressedatenbank für den iPhone-Simulator.
// Alle Daten sind erfunden. Aufruf: node server.mjs <key.pem> <cert.pem> <protokoll>
import fs from 'fs'
import https from 'https'
const [, , key, cert, logFile] = process.argv
const log = (text) =>
  fs.appendFileSync(
    logFile,
    `${new Date().toISOString().slice(11, 23)} ${text}\n`,
  )

const LOGIN = 'login.ebibliotheken-hessen.de'
const GENIOS = 'bib-hessen.genios.de'
const head = '<div id="header__login" auth="true">Angemeldet</div>'
const html = (title, body) =>
  `<!doctype html><html lang="de"><head><meta charset="utf-8"><title>${title}</title><meta name="viewport" content="width=device-width"></head><body>${body}</body></html>`

const paper = html(
  'Wenn der Fluss zurückkommt | FAZ',
  `<article><header><h2><span data-external-selector="header-title">Wenn der Fluss zurückkommt</span></h2>
  <time datetime="2026-12-30T10:00:00+01:00">30.12.2026</time>
  <p data-external-selector="header-teaser">Nach dem Hochwasser baut ein Ort den Damm neu.</p></header>
  <div data-external-selector="body-elements"><p data-selector="body-paragraph">Anfang des Artikels</p></div>
  <div data-external-selector="paywall-article-1">Jetzt abonnieren</div></article>`,
)
const login = html(
  'Anmeldung',
  `<form method="post"><select id="library_id" name="library_id"><option value="">-</option>
  <option value="2" data-city="Frankfurt am Main">Frankfurt | Stadtbücherei</option></select>
  <input id="card_number" name="card_number"><input id="password" name="password" type="password">
  <button id="submitBtn">Anmelden</button></form>`,
)
const hit = `<div class="article__text"><a class="article__text__panelBody__details js_open_full_document_modal" href="/document/TEST__fluss">
  <span class="article__text__supertitle">F.A.Z.</span><div class="tooltip article__text__title">Wenn der Fluss zurückkommt</div>
  <div class="article__text__text">Nach dem Hochwasser baut ein Ort den Damm neu.</div></a></div>`
const article = `<div id="content"><pre class="text">Der Fluss kam in der Nacht.\n\nHeute steht dort ein Spielplatz.</pre></div>`

https
  .createServer(
    { key: fs.readFileSync(key), cert: fs.readFileSync(cert) },
    async (req, res) => {
      const host = req.headers.host.split(':')[0]
      const url = new URL(req.url, `https://${host}`)
      const send = (body, code = 200, headers = {}) => {
        res.writeHead(code, {
          'content-type': 'text/html; charset=utf-8',
          ...headers,
        })
        res.end(body)
      }
      const go = (location, headers = {}) =>
        send('', 302, { location, ...headers })
      if (/favicon|apple-touch/.test(url.pathname)) {
        return send('', 404)
      }
      log(`${req.method} ${host}${url.pathname}`)
      if (host === 'www.faz.net') {
        return send(paper)
      }
      if (host === LOGIN) {
        if (req.method !== 'POST') {
          return send(login)
        }
        let body = ''
        for await (const chunk of req) {
          body += chunk
        }
        const form = Object.fromEntries(new URLSearchParams(body))
        const ok =
          form.library_id === '2' &&
          form.card_number === '700018' &&
          form.password === 'geheim'
        log(`Anmeldung ${ok ? 'richtig' : 'falsch'} ausgefüllt`)
        return ok ? go(`https://${GENIOS}/sso`) : send(login)
      }
      if (host === GENIOS) {
        if (url.pathname === '/sso') {
          return go('/', { 'set-cookie': 'sid=1; Path=/; Secure' })
        }
        if (!/sid=1/.test(req.headers.cookie || '')) {
          return go(`https://${LOGIN}/library/login`)
        }
        if (url.pathname.startsWith('/searchResult')) {
          return send(html('Treffer', head + hit))
        }
        if (url.pathname.startsWith('/document/')) {
          return send(html('Artikel', head + article))
        }
        return send(html('Start', `${head}Start`))
      }
      send('', 404)
    },
  )
  .listen(443, '0.0.0.0', () => log('bereit'))
