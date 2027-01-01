import * as browser from 'webextension-polyfill'
import { Runtime } from 'webextension-polyfill'

import {
  ABORT_MESSAGE,
  FAILED_MESSAGE,
  FOUND_MESSAGE,
  GOTOTAB_MESSAGE,
  INIT_MESSAGE,
  KEEP_ALIVE_MESSAGE,
  STATUS_MESSAGE,
  SUCCESS_MESSAGE,
  storageDefaults,
} from './const.js'
import { startKeepAlive } from './safari.js'
import SourceBot from './sourcebot.js'
import { increaseStats } from './stats.js'
import {
  countOpenedToday,
  getTestRun,
  increaseOpenedToday,
  LIMIT_MESSAGE,
  MAX_OPENED_PER_DAY,
  saveTestResult,
} from './testmode.js'
import type { TestOutcome, TestRun } from './testmode.js'
import { BibbotOptions, InitMessage, Message } from './types.js'

let storageItems: BibbotOptions

function retrieveStorage() {
  return browser.storage.sync.get(storageDefaults).then(function (items) {
    storageItems = {
      keepStats: items.keepStats,
      provider: items.provider,
      providerOptions: items.providerOptions,
      saveArticle: items.saveArticle,
      disabledSites: items.disabledSites,
    }
  })
}

// Tests mit ganzem Artikel, die noch laufen und deshalb noch nicht gezählt sind
const runningFullTests = new Set<Reader>()

class Reader {
  port: Runtime.Port
  senderTabId: number | null
  storageUpdated?: Promise<void>
  sourceBot?: SourceBot
  sourceId?: string
  domain?: string
  testRun: TestRun | null = null
  stopKeepAlive?: () => void

  constructor(port) {
    this.port = port

    this.senderTabId = null
    if (port.sender && port.sender.tab) {
      this.senderTabId = port.sender.tab.id
    }
    this.onMessage = this.onMessage.bind(this)
    this.onDisconnect = this.onDisconnect.bind(this)
    this.botCallback = this.botCallback.bind(this)
  }

  start() {
    this.storageUpdated = retrieveStorage()
    this.port.onMessage.addListener(this.onMessage)
    this.port.onDisconnect.addListener(this.onDisconnect)
  }

  onMessage(message: Message) {
    if (message.type === INIT_MESSAGE) {
      this.storageUpdated.then(async () => {
        if (storageItems.disabledSites.includes(message.domain)) {
          this.postMessage({
            type: ABORT_MESSAGE,
          })
          this.cleanUp()
          return
        }
        this.testRun = await getTestRun(this.senderTabId)
        if (this.testRun && !this.testRun.searchOnly) {
          // Auch hier prüfen: Neu laden oder ein weiterer Artikel im Test-Tab
          // startet den Abruf ohne den Testmodus
          const opened = await countOpenedToday()
          if (opened + runningFullTests.size >= MAX_OPENED_PER_DAY) {
            this.postMessage({ type: FAILED_MESSAGE, message: LIMIT_MESSAGE })
            return
          }
          runningFullTests.add(this)
        }
        this.retrieveArticle(message)
      })
    } else if (message.type === GOTOTAB_MESSAGE) {
      if (this.sourceBot) {
        this.sourceBot.activateTab()
      }
    }
  }

  onDisconnect() {
    this.cleanUp()
  }

  postMessage(message: Message) {
    try {
      this.port.postMessage(message)
    } catch (e) {
      console.error(e)
      this.cleanUp()
    }
  }

  retrieveArticle(message: InitMessage) {
    this.sourceId = message.source
    this.domain = message.domain
    this.sourceBot = new SourceBot(
      message.source,
      storageItems.provider,
      storageItems.providerOptions,
      message.sourceParams,
      message.articleInfo,
      this.botCallback,
    )
    this.sourceBot.articleTabId = this.senderTabId
    this.sourceBot.searchOnly = this.testRun?.searchOnly || false
    this.stopKeepAlive = startKeepAlive(() =>
      this.postMessage({ type: KEEP_ALIVE_MESSAGE }),
    )
    this.sourceBot.run()
  }

  botCallback(event: Message) {
    if (event.type !== STATUS_MESSAGE) {
      this.stopKeepAlive?.()
    }
    if (event.type === STATUS_MESSAGE) {
      this.sendStatusMessage(event)
    } else if (event.type === FAILED_MESSAGE) {
      this.fail(event)
    } else if (event.type === SUCCESS_MESSAGE) {
      this.success(event)
    } else if (event.type === FOUND_MESSAGE) {
      this.saveTest('found', event.title)
      this.postMessage(event)
    } else {
      this.cleanUp()
      throw new Error('Unknown type')
    }
  }

  sendStatusMessage(event) {
    this.postMessage(event)
  }

  saveTest(outcome: TestOutcome, detail?: string) {
    if (this.testRun && this.testRun.domain === this.domain) {
      saveTestResult(this.testRun, outcome, detail).catch(console.error)
    }
  }

  success(event) {
    if (this.testRun) {
      this.saveTest('opened')
      increaseOpenedToday()
        .catch(console.error)
        .finally(() => runningFullTests.delete(this))
    }
    if (storageItems.keepStats) {
      increaseStats(this.domain)
    }
    this.postMessage({
      type: SUCCESS_MESSAGE,
      content: event.content,
      saveArticle: storageItems.saveArticle,
      articleSource: event.articleSource,
    })
  }

  fail(event) {
    runningFullTests.delete(this)
    this.saveTest(event.searchUrl ? 'notfound' : 'failed', event.message)
    // Die Verbindung bleibt, damit der Knopf „Zum geöffneten Tab“ noch geht
    this.postMessage(event)
  }

  cleanUp() {
    this.stopKeepAlive?.()
    this.port.onMessage.removeListener(this.onMessage)
    this.port.onDisconnect.removeListener(this.onDisconnect)
  }
}

export default Reader
