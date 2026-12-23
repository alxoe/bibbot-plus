import * as browser from 'webextension-polyfill'

import { FAILED_MESSAGE, STATUS_MESSAGE, SUCCESS_MESSAGE } from './const.js'
import { isSearchableQuery } from './genios_match.js'
import providers from './providers.js'
import sources from './sources.js'
import TabRunner from './tabrunner.js'
import {
  ArticleInfo,
  Message,
  Provider,
  SiteSourceParams,
  Source,
} from './types.js'
import { interpolate } from './utils.js'

// Danach wird auf den geöffneten Tab hingewiesen
const WAIT_HINT_DELAY = 20 * 1000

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
        'Es sind noch keine Zugangsdaten gespeichert. Bitte in den BibBot-Einstellungen eintragen und auf „Speichern“ klicken (BibBot-Symbol im Browser, dann „Einstellungen“).',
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
    const url = this.makeUrl(this.provider.start || this.source.start)
    const tab = await browser.tabs.create({
      url,
      active: false,
    })
    this.tabId = tab.id
    console.log('tab created', tab.id)
    this.tabRunner = new TabRunner(tab.id, this.userData, this.articleInfo)
    browser.tabs.onUpdated.addListener(this.onTabUpdated)
    browser.tabs.onRemoved.addListener(this.onTabRemoved)
    this.startWaitHint()
  }

  // Verlangt die Bibliothek oder Genios eine Eingabe von Hand, passiert im
  // Tab nichts mehr. Das soll man auf der Zeitungsseite merken.
  startWaitHint() {
    clearTimeout(this.waitHint)
    this.waitHint = setTimeout(() => {
      this.callback({
        type: STATUS_MESSAGE,
        action: 'interaction_required',
        message:
          'Das dauert länger als üblich. Vielleicht wartet die Bibliothek oder Genios auf eine Eingabe, zum Beispiel eine Anmeldung. Bitte im geöffneten Tab nachsehen. Geht es danach hier nicht weiter, diese Seite neu laden.',
      })
    }, WAIT_HINT_DELAY)
  }

  onTabRemoved(tabId) {
    if (tabId === this.tabId && !this.done) {
      this.fail('Der Tab der Pressedatenbank wurde geschlossen.')
    }
  }

  cleanUp() {
    clearTimeout(this.waitHint)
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
      this.startWaitHint()
      this.runNextSourceStep()
    }
  }

  async runNextSourceStep() {
    const loggedIn = await this.isLoggedIn()
    if (loggedIn) {
      this.step = 0
      this.phase = PHASE.SEARCH
    }
    await this.runActionsOfCurrentStep()
  }

  async isLoggedIn() {
    if (this.phase === PHASE.LOGIN && this.step === 0) {
      const result = await (chrome.scripting || browser.scripting).executeScript({
        target: {
          tabId: this.tabId,
        },
        func: (selector) => document.querySelector(selector) !== null,
        args: [this.source.loggedIn],
      })
      console.log('loggedin?', result[0].result)
      return result[0].result
    }
    return false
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

  handleAction(action) {
    if (action.message) {
      // message does not need to run through tabrunner
      this.callback({
        type: STATUS_MESSAGE,
        message: action.message,
      })
      return null
    }
    if (action.url) {
      // recreate action.url with interpolated url
      action = Object.assign({}, action)
      action.url = this.makeUrl(action.url)
    }
    return action
  }

  async runActionsOfCurrentStep() {
    const actions = this.getActions()

    let result
    let skipWait = false
    for (let action of actions) {
      try {
        action = this.handleAction(action)
        if (action === null) {
          continue
        }
        result = await this.tabRunner.runAction(action)
      } catch (e) {
        this.fail(e instanceof Error ? e.message : String(e))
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

  finalize(result: string) {
    if (result.length > 0) {
      this.done = true
      this.callback({
        type: SUCCESS_MESSAGE,
        content: result,
      })

      browser.tabs.remove(this.tabId)
      this.cleanUp()
    } else {
      this.fail('Bei Genios wurde kein Artikeltext gefunden.')
    }
  }

  fail(message) {
    this.done = true
    // Kein Programmfehler, sonst füllt sich die Fehlerliste von Chrome
    console.log(message)
    this.callback({
      type: FAILED_MESSAGE,
      message,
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
