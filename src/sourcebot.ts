import * as browser from 'webextension-polyfill'

import { makeArticleSource } from './article_source.js'
import {
  DEFAULT_PROVIDER,
  FAILED_MESSAGE,
  FOUND_MESSAGE,
  HELP_URL,
  STATUS_MESSAGE,
  SUCCESS_MESSAGE,
} from './const.js'
import { isSearchableQuery } from './genios_match.js'
import { NotFoundError, widenSearch } from './notfound.js'
import { getPopupHint, isAndroid } from './platform.js'
import providers from './providers.js'
import { findMissingAccess, isSafari, resultOf } from './safari.js'
import sources from './sources.js'
import TabRunner from './tabrunner.js'
import {
  Action,
  ArticleInfo,
  Message,
  Provider,
  SiteSourceParams,
  Source,
} from './types.js'
import { interpolate } from './utils.js'
import { setWaiting } from './waiting.js'

// Danach wird auf den geöffneten Tab hingewiesen
const WAIT_HINT_DELAY = 20 * 1000
// So lange wartet BibBot auf eine Eingabe im geöffneten Tab
const MAX_WAIT = 15 * 60 * 1000

// Seiten, auf denen nur der Mensch weiterkommt. Nutzungsbedingungen
// bestätigt BibBot nicht selbst.
enum GATE {
  TERMS = 'terms',
  LOGIN = 'login',
}

// Meldungen von Chrome und Firefox, wenn die Seite im Tab wechselt, während
// BibBot sie noch liest
const PAGE_CHANGED =
  /frame with id \d+ was removed|frame was removed|no frame with id|context (was )?(destroyed|unloaded)|actor .* destroyed|document .* (inactive|unloaded)|no tab with id|invalid tab id/i

enum PHASE {
  LOGIN = 'login',
  SEARCH = 'search',
}

class SourceBot {
  step: number
  phase: PHASE
  sourceId: string
  providerId: string
  provider: Provider
  source: Source
  sourceParams: SiteSourceParams
  articleInfo: ArticleInfo
  providerOptions: object
  userData: object
  callback: (message: Message) => void
  tabId: number
  tabRunner: TabRunner
  done: boolean
  waitHint?: ReturnType<typeof setTimeout>
  giveUp?: ReturnType<typeof setTimeout>
  loginRepeated: boolean
  searchWidened: boolean
  searchUrl?: string
  tabOpen: boolean
  // Testmodus: nach dem Treffer aufhören, ohne den Artikel zu öffnen
  searchOnly = false
  // Der Tab mit dem Zeitungsartikel
  articleTabId: number | null = null

  constructor(
    sourceId,
    providerId,
    providerOptions,
    sourceParams,
    articleInfo,
    callback,
  ) {
    this.step = 0
    this.phase = PHASE.LOGIN

    this.providerId = providerId
    this.provider = providers[providerId]

    this.sourceId = this.provider.defaultSource || sourceId
    this.source = sources[this.sourceId]

    this.sourceParams = sourceParams
    this.articleInfo = articleInfo
    this.providerOptions = providerOptions
    this.callback = callback
    this.userData = Object.assign(
      {
        bibName: this.provider.bibName || this.provider.name,
      },
      this.providerOptions,
    )
    ;['options.username', 'options.password'].forEach((key) => {
      const confValue = this.userData[`${this.providerId}.${key}`]
      if (confValue !== undefined) {
        this.userData[key] = confValue
      }
    })

    this.onTabUpdated = this.onTabUpdated.bind(this)
    this.onTabRemoved = this.onTabRemoved.bind(this)
    this.done = false
    this.loginRepeated = false
    this.searchWidened = false
    this.tabOpen = false
  }

  getHelpUrl() {
    return `${HELP_URL}#${this.providerId === DEFAULT_PROVIDER ? 'hessen' : 'andere-bibliotheken'}`
  }

  getParams() {
    return Object.assign(
      {},
      this.source.defaultParams || {},
      this.provider.params[this.sourceId],
      this.sourceParams,
    )
  }

  async run() {
    const neverSaved = this.provider.options.some(
      ({ id }) =>
        (id === 'username' || id === 'password') &&
        this.userData[`${this.providerId}.options.${id}`] === undefined,
    )
    if (neverSaved) {
      this.fail(
        `Es sind noch keine Zugangsdaten gespeichert. Bitte in den BibBot-Einstellungen eintragen und auf „Speichern“ klicken (${getPopupHint()}, dann „Einstellungen“).`,
      )
      return
    }
    if (
      (this.sourceId === 'genios.de' || this.sourceId === 'old.genios.de') &&
      !isSearchableQuery(this.articleInfo?.query)
    ) {
      this.fail(
        'Suchanfrage leer oder zu kurz (mindestens 2 sinnvolle Wörter erforderlich)',
      )
      return
    }
    if (this.searchOnly && this.sourceId === 'www.munzinger.de') {
      this.fail(
        'Munzinger zeigt bei der Suche gleich den ganzen Artikel, ein Test ohne Abruf geht dort nicht.',
      )
      return
    }
    const { domain } = this.getParams()
    const missingAccess = await findMissingAccess([
      ...(this.provider.permissions || []),
      ...(/\.genios\.de$/.test(domain) ? [`https://${domain}/*`] : []),
    ])
    if (missingAccess !== null) {
      this.fail(missingAccess)
      return
    }
    const url = this.makeUrl(this.provider.start || this.source.start)
    const tab = await browser.tabs.create({
      url,
      active: false,
    })
    this.tabId = tab.id
    this.tabOpen = true
    console.log('tab created', tab.id)
    this.tabRunner = new TabRunner(tab.id, this.userData, this.articleInfo)
    this.tabRunner.searchOnly = this.searchOnly
    browser.tabs.onUpdated.addListener(this.onTabUpdated)
    browser.tabs.onRemoved.addListener(this.onTabRemoved)
    this.callback({
      type: STATUS_MESSAGE,
      library: this.provider.name,
      helpUrl: this.getHelpUrl(),
    })
    this.startWaitHint()
  }

  // Verlangt die Bibliothek oder Genios eine Eingabe von Hand, passiert im
  // Tab nichts mehr. Das soll man auf der Zeitungsseite merken.
  startWaitHint() {
    clearTimeout(this.waitHint)
    this.waitHint = setTimeout(() => {
      this.waitForUser({
        title: 'Das dauert länger als üblich',
        message: `Vielleicht wartet „${this.provider.name}“ auf eine Anmeldung oder Bestätigung. Bitte im geöffneten Tab nachsehen und erledigen, was dort verlangt wird. Geht es danach hier nicht weiter, diese Seite neu laden.`,
      })
    }, WAIT_HINT_DELAY)
  }

  waitForUser(message: { title?: string; message?: string }) {
    clearTimeout(this.waitHint)
    clearTimeout(this.giveUp)
    this.giveUp = setTimeout(
      () =>
        this.fail(
          'Im geöffneten Tab ist 15 Minuten lang nichts passiert. Bitte dort anmelden oder bestätigen und danach diese Seite neu laden.',
        ),
      MAX_WAIT,
    )
    setWaiting(this, true).catch(console.error)
    this.callback({
      type: STATUS_MESSAGE,
      action: 'interaction_required',
      ...message,
    })
  }

  stopWaiting() {
    clearTimeout(this.waitHint)
    clearTimeout(this.giveUp)
    setWaiting(this, false).catch(console.error)
  }

  onTabRemoved(tabId) {
    if (tabId !== this.tabId) {
      return
    }
    this.tabOpen = false
    if (!this.done) {
      this.fail('Der Tab der Pressedatenbank wurde geschlossen.')
    }
  }

  cleanUp() {
    this.stopWaiting()
    browser.tabs.onUpdated.removeListener(this.onTabUpdated)
    browser.tabs.onRemoved.removeListener(this.onTabRemoved)
  }

  onTabUpdated(tabId, changeInfo) {
    if (this.done) {
      this.cleanUp()
      return
    }
    if (tabId !== this.tabId) {
      return
    }
    if (changeInfo.status === 'complete') {
      console.log('tab load complete', tabId)
      this.stopWaiting()
      this.startWaitHint()
      this.runNextSourceStep().catch((e) => {
        // Etwa ein Seitenwechsel, die nächste Seite startet den Schritt neu
        console.log('step interrupted', e)
      })
    }
  }

  // Verlangt die Seite im Tab gerade etwas, das nur der Mensch erledigen kann?
  async findGate(): Promise<GATE | null> {
    const loginForm =
      this.phase === PHASE.SEARCH ? this.provider.loginForm || null : null
    try {
      const result = await (
        chrome.scripting || browser.scripting
      ).executeScript({
        target: {
          tabId: this.tabId,
        },
        func: (loginForm) => {
          if (
            document.querySelector('input[type="checkbox"]') !== null &&
            /Bedingungen des Anbieters akzeptieren/i.test(
              document.body.textContent.replace(/\s+/g, ' '),
            )
          ) {
            return 'terms'
          }
          return loginForm && document.querySelector(loginForm) !== null
            ? 'login'
            : null
        },
        args: [loginForm],
      })
      return resultOf<GATE | null>(result)
    } catch (e) {
      // Kein Zugriff auf die Seite, der normale Ablauf meldet den Fehler
      console.log('gate check failed', e)
      return null
    }
  }

  // Liefert true, wenn auf den Menschen gewartet wird
  async handleGate(): Promise<boolean> {
    const gate = await this.findGate()
    if (gate === null) {
      return false
    }
    if (gate === GATE.LOGIN && !this.loginRepeated) {
      // Sitzung abgelaufen: noch einmal mit den gespeicherten Daten anmelden
      this.loginRepeated = true
      this.phase = PHASE.LOGIN
      this.step = 0
      return false
    }
    // Danach geht es mit der Suche von vorn los, denn der Tab landet nach der
    // Eingabe auf der Startseite der Datenbank
    if (this.phase === PHASE.SEARCH) {
      this.step = 0
    }
    this.waitForUser(
      gate === GATE.TERMS
        ? {
            title: 'Bitte die Nutzungsbedingungen bestätigen',
            message: `Die Anmeldung bei „${this.provider.name}“ hat geklappt. Im geöffneten Tab beide Häkchen setzen und auf „Bestätigen & Weiter“ klicken. Danach sucht BibBot von allein weiter, diese Seite also offen lassen. Die Abfrage kommt wieder, wenn die Sitzung abgelaufen ist.`,
          }
        : {
            title: 'Bitte neu anmelden',
            message: `„${this.provider.name}“ verlangt eine neue Anmeldung. Bitte im geöffneten Tab anmelden, danach geht es hier von allein weiter.`,
          },
    )
    return true
  }

  async runNextSourceStep() {
    if (await this.handleGate()) {
      return
    }
    const loggedIn = await this.isLoggedIn()
    if (loggedIn) {
      this.step = 0
      this.phase = PHASE.SEARCH
    }
    await this.runActionsOfCurrentStep()
  }

  async isLoggedIn() {
    if (this.phase === PHASE.LOGIN && this.step === 0) {
      const result = await (
        chrome.scripting || browser.scripting
      ).executeScript({
        target: {
          tabId: this.tabId,
        },
        func: (selector) => document.querySelector(selector) !== null,
        args: [this.source.loggedIn],
      })
      const loggedIn = resultOf<boolean>(result)
      console.log('loggedin?', loggedIn)
      return loggedIn
    }
    return false
  }

  // Im Zweifel true, damit kein falscher Hinweis auf die Anmeldung erscheint
  async hasLoggedInMark(): Promise<boolean> {
    try {
      const result = await (
        chrome.scripting || browser.scripting
      ).executeScript({
        target: {
          tabId: this.tabId,
        },
        func: (selector) => document.querySelector(selector) !== null,
        args: [this.source.loggedIn],
      })
      return resultOf<boolean>(result)
    } catch {
      return true
    }
  }

  getActionList() {
    return this.provider[this.phase] || this.source[this.phase]
  }

  getActions() {
    const actionList = this.getActionList()
    const actions = actionList[this.step]
    if (Array.isArray(actions)) {
      return actions
    }
    throw new Error('Unknown action in source')
  }

  isFinalStep() {
    return (
      this.phase === PHASE.SEARCH &&
      this.step === this.source[this.phase].length - 1
    )
  }

  describeProgress() {
    if (this.phase === PHASE.LOGIN) {
      return `Schritt 1 von 3: Anmeldung bei „${this.provider.name}“ …`
    }
    if (this.step === 0) {
      return this.searchWidened
        ? 'Schritt 2 von 3: Noch kein Treffer, BibBot sucht in einem größeren Zeitraum …'
        : 'Schritt 2 von 3: Artikel wird in der Pressedatenbank gesucht …'
    }
    return 'Schritt 3 von 3: Treffer werden geprüft und der Text wird geholt …'
  }

  handleAction(action) {
    if (action.message) {
      // message does not need to run through tabrunner
      this.callback({
        type: STATUS_MESSAGE,
        message: this.describeProgress(),
      })
      return null
    }
    if (action.url) {
      // recreate action.url with interpolated url
      action = Object.assign({}, action)
      action.url = this.makeUrl(action.url)
      if (this.phase === PHASE.SEARCH && this.step === 0) {
        this.searchUrl = action.url
      }
    }
    return action
  }

  async runActionsOfCurrentStep() {
    const actions = this.getActions()
    const articleInfo = this.articleInfo

    let result
    let skipWait = false
    for (const [index, rawAction] of actions.entries()) {
      let action = rawAction
      try {
        action = this.handleAction(action)
        if (action === null) {
          continue
        }
        if (this.opensArticle(action)) {
          await this.finishSearchOnly()
          return
        }
        result = await this.tabRunner.runAction(action)
        if (this.searchOnly && 'selectBestMatch' in action) {
          await this.finishSearchOnly(result)
          return
        }
      } catch (e) {
        const reason = e instanceof Error ? e.message : String(e)
        if (PAGE_CHANGED.test(reason)) {
          const leavesPage =
            'click' in action || 'url' in action || 'href' in action
          if (leavesPage && index === actions.length - 1) {
            // Der Wechsel war gewollt, weiter mit dem nächsten Schritt
            break
          }
          // Die neue Seite startet diesen Schritt noch einmal
          return
        }
        const loggedOut =
          this.phase === PHASE.SEARCH && !(await this.hasLoggedInMark())
        if (this.done || articleInfo !== this.articleInfo) {
          // Inzwischen läuft schon die zweite Suche
          return
        }
        if (e instanceof NotFoundError && !loggedOut) {
          await this.handleNotFound()
          return
        }
        this.fail(
          loggedOut
            ? `${reason}. Möglicherweise ist die Anmeldung bei „${this.provider.name}“ abgelaufen oder hat nicht geklappt. Bitte im geöffneten Tab nachsehen und diese Seite danach neu laden.`
            : reason,
        )
        return
      }
      if (typeof result === 'function') {
        if (!result(this)) {
          // Weiter zusehen: Nach der Eingabe lädt der Tab neu und derselbe
          // Schritt läuft noch einmal
          clearTimeout(this.waitHint)
          return
        }
      }
      if (action.skipToNext && result === true) {
        skipWait = true
        break
      }
    }
    const isFinalStep = this.isFinalStep()
    if (isFinalStep) {
      this.finalize(result)
      return
    }
    // Move to next step and wait for tab update event
    this.step += 1
    const actionList = this.getActionList()
    if (this.step > actionList.length - 1) {
      if (this.phase === PHASE.LOGIN) {
        this.phase = PHASE.SEARCH
      }
      this.step = 0
    }
    if (skipWait) {
      await this.runNextSourceStep()
    }
  }

  opensArticle(action: Action) {
    return (
      this.searchOnly &&
      this.phase === PHASE.SEARCH &&
      this.step > 0 &&
      ('href' in action || 'click' in action)
    )
  }

  async finishSearchOnly(title = '') {
    this.done = true
    this.callback({ type: FOUND_MESSAGE, title })
    this.cleanUp()
    const tab = await browser.tabs.get(this.tabId).catch(() => null)
    if (tab !== null && !tab.active) {
      browser.tabs.remove(this.tabId).catch(console.error)
    }
  }

  async handleNotFound() {
    const wider =
      this.sourceId === 'genios.de' && !this.searchWidened
        ? widenSearch(this.articleInfo)
        : null
    if (wider !== null) {
      this.searchWidened = true
      this.articleInfo = wider
      this.tabRunner.articleInfo = wider
      this.step = 0
      await this.runActionsOfCurrentStep()
      return
    }
    // Sieht man sich den Tab gerade an, bleibt er offen
    const tab = await browser.tabs.get(this.tabId).catch(() => null)
    const closeTab = tab !== null && !tab.active && Boolean(this.searchUrl)
    this.fail(
      `In „${this.provider.name}“ gibt es dazu keinen passenden Treffer.`,
      {
        title: 'Artikel nicht gefunden',
        searchUrl: this.searchUrl,
      },
    )
    if (closeTab) {
      browser.tabs.remove(this.tabId).catch(console.error)
    }
  }

  finalize(result: string) {
    if (result.length > 0) {
      this.done = true
      this.callback({
        type: SUCCESS_MESSAGE,
        content: result,
        articleSource: makeArticleSource(
          this.provider.name,
          this.tabRunner.openedResult,
        ),
      })

      this.cleanUp()
      this.closeTab().catch(console.error)
    } else {
      this.fail('Bei Genios wurde kein Artikeltext gefunden.')
    }
  }

  // Firefox für Android und Safari zeigen nach dem Schließen irgendeinen Tab.
  // Wer sich gerade angemeldet hat, soll zum Artikel zurück.
  async closeTab() {
    if ((isAndroid() || isSafari()) && this.articleTabId !== null) {
      const tab = await browser.tabs.get(this.tabId).catch(() => null)
      if (tab?.active) {
        await browser.tabs
          .update(this.articleTabId, { active: true })
          .catch(console.error)
      }
    }
    await browser.tabs.remove(this.tabId)
  }

  fail(message: string, details: { title?: string; searchUrl?: string } = {}) {
    if (this.done) {
      return
    }
    this.done = true
    // Kein Programmfehler, sonst füllt sich die Fehlerliste von Chrome
    console.log(message)
    this.callback({
      type: FAILED_MESSAGE,
      message,
      helpUrl: this.getHelpUrl(),
      tabOpen: this.tabOpen,
      ...details,
    })
    this.cleanUp()
  }

  makeUrl(url) {
    if (typeof url === 'function') {
      return url(this.articleInfo, this.getParams())
    }
    url = interpolate(url, this.articleInfo, '', encodeURIComponent)
    const params = this.getParams()
    url = interpolate(url, params, 'source', encodeURIComponent)
    return url
  }

  activateTab() {
    browser.tabs.update(this.tabId, {
      active: true,
    })
  }
}

export default SourceBot
