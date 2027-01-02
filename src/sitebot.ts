import * as browser from 'webextension-polyfill'

import {
  ABORT_MESSAGE,
  FAILED_MESSAGE,
  FOUND_MESSAGE,
  GOTOTAB_MESSAGE,
  HELP_URL,
  INIT_MESSAGE,
  KEEP_ALIVE_MESSAGE,
  LOG_NAME,
  PORT_NAME,
  STATUS_MESSAGE,
  SUCCESS_MESSAGE,
} from './const.js'
import { isSameTitle } from './article_source.js'
import { getReportUrl, setSiteDisabled } from './disabled_sites.js'
import {
  ATTENTION_ID,
  BOT_ID,
  DUPLICATE_ID,
  INFO_ID,
  LOADER_HTML,
  LOADER_ID,
  MESSAGE_ID,
  NOT_FOUND_HTML,
  SOURCE_CSS,
  SOURCE_ICON,
  STYLES,
} from './ui.js'

import Extractor from './extractor.js'
import { getPopupHint } from './platform.js'
import ProgressBadge from './progress_badge.js'
import { addSharingButton } from './services.js'
import {
  ArticleSource,
  FailedMessage,
  GoToTabMessage,
  InitMessage,
  Message,
  Site,
  SiteBotInterface,
} from './types.js'

class SiteBot implements SiteBotInterface {
  site: Site
  root: HTMLElement
  domain: string | null
  shadow: ShadowRoot | null
  container: HTMLElement | null
  extractor: Extractor
  port?: browser.Runtime.Port | null
  helpUrl: string
  badge: ProgressBadge | null = null
  manualTrigger = false
  scrolledTo: string | null = null
  sourceHost: HTMLElement | null = null
  // Längster Absatz des eingesetzten Artikels
  insertedText = ''
  firstParagraph = ''

  constructor(site: Site, root: HTMLElement, domain = null) {
    this.site = site
    this.root = root
    this.domain = domain
    this.extractor = new Extractor(site, root, this)
    this.shadow = null
    this.container = null
    this.helpUrl = HELP_URL

    this.onDisconnect = this.onDisconnect.bind(this)
    this.onMessage = this.onMessage.bind(this)
  }

  start(delay?: boolean | number) {
    if (typeof delay === 'number') {
      window.setTimeout(() => this.start(), delay)
      return
    }
    if (!this.extractor.hasPaywall()) {
      return
    }
    if (this.manualTrigger) {
      this.offerStart()
      return
    }
    this.search()
  }

  isAttached() {
    return Boolean(this.shadow?.host.isConnected)
  }

  // Manche Seiten räumen den eingesetzten Text beim Wechsel nicht weg, dann
  // stünde er unter der Überschrift des nächsten Artikels
  leftTextBehind() {
    return (
      this.insertedText.length > 0 &&
      document.body.textContent.includes(this.insertedText)
    )
  }

  stop() {
    this.badge?.remove()
    this.port?.disconnect()
    this.port = null
    this.shadow?.host.remove()
    this.sourceHost?.remove()
  }

  // Einstellung „Suche von Hand starten“
  offerStart() {
    this.setupUI()
    const button = document.createElement('button')
    button.type = 'button'
    button.className = 'bibbot-start'
    button.textContent = 'Artikel mit BibBot suchen'
    button.addEventListener('click', (e) => {
      e.preventDefault()
      this.search()
    })
    this.container.replaceChildren(button)
  }

  search() {
    const articleInfo = this.startInfoExtraction()
    console.log(LOG_NAME, 'ArticleInfo', articleInfo)
    if (articleInfo) {
      this.badge = new ProgressBadge(this.shadow.host as HTMLElement)
      this.startBackgroundConnection(articleInfo)
    }
  }

  setupUI() {
    if (this.shadow) {
      return
    }
    let loadingArea = this.extractor.getLoadingArea()
    if (loadingArea === null) {
      loadingArea = this.extractor.getMainContentArea()
    }
    const shadowHost = document.createElement('div')
    // stable hook for tests (tests/extension.spec.ts)
    shadowHost.classList.add('bibbot-shadow-host')
    // Eigener Stacking-Context, damit Overlays (z. B. Fade-Gradienten per
    // ::before mit negativem margin-top) den Button nicht überdecken
    shadowHost.style.position = 'relative'
    shadowHost.style.zIndex = '1'

    loadingArea.parentNode.insertBefore(shadowHost, loadingArea.nextSibling)

    this.shadow = shadowHost.attachShadow({ mode: 'open' })
    this.shadow.innerHTML = STYLES
    this.container = document.createElement('div')
    this.shadow.appendChild(this.container)
  }

  startInfoExtraction() {
    try {
      if (!this.extractor.shouldExtract()) {
        return
      }
    } catch (e) {
      console.error(LOG_NAME, e)
      this.setupUI()
      this.showLoading()
      this.showUpdate('Beim Starten der Suche trat ein Fehler auf.')
      this.hideLoading()
      return null
    }
    this.setupUI()
    this.showLoading()
    try {
      return this.extractor.extractArticleInfo()
    } catch (e) {
      console.error(LOG_NAME, e)
      this.showUpdate('Beim Extrahieren der Artikeldaten trat ein Fehler auf.')
      return null
    }
  }

  startBackgroundConnection(articleInfo) {
    this.connectPort()
    const message: InitMessage = {
      type: INIT_MESSAGE,
      source: this.site.source,
      sourceParams: this.site.sourceParams,
      domain: this.domain,
      articleInfo,
    }
    this.postMessage(message)
  }

  runSelectorQuery(selector) {
    return this.extractor.runSelectorQuery(selector)
  }

  hidePaywall() {
    if (this.extractor.hasPaywall()) {
      this.extractor.getPaywall().style.display = 'none'
    }
  }

  showPaywall() {
    const paywall = this.extractor.getPaywall()
    if (paywall) {
      paywall.style.display = 'block'
    }
  }

  showLoading() {
    this.container.innerHTML = LOADER_HTML
    window.setTimeout(() => this.checkForSecondBot(), 3000)
  }

  hideLoading() {
    const loader: HTMLElement = this.shadow.querySelector(`#${LOADER_ID}`)
    loader.style.display = 'none'
    this.shadow.querySelector<HTMLElement>(`#${ATTENTION_ID}`).hidden = true
  }

  hideBot() {
    const bot: HTMLElement = this.shadow.querySelector(`#${BOT_ID}`)
    bot.style.display = 'none'
  }

  showUpdate(text) {
    const message: HTMLElement = this.shadow.querySelector(`#${MESSAGE_ID}`)
    message.innerText = text
    this.badge?.update(text)
    // Es geht weiter, ein Hinweis auf den Tab ist damit erledigt
    this.shadow.querySelector<HTMLElement>(`#${LOADER_ID}`).style.display = ''
    this.shadow.querySelector<HTMLElement>(`#${ATTENTION_ID}`).hidden = true
  }

  goToTab() {
    const message: GoToTabMessage = {
      type: GOTOTAB_MESSAGE,
    }
    this.postMessage(message)
  }

  makeButton(label: string) {
    const button = document.createElement('button')
    button.type = 'button'
    button.textContent = label
    button.addEventListener('click', (e) => {
      e.preventDefault()
      this.goToTab()
    })
    return button
  }

  makeHelpLink(label: string) {
    const link = document.createElement('a')
    link.href = this.helpUrl
    link.target = '_blank'
    link.rel = 'noopener'
    link.textContent = label
    return link
  }

  makeReportLink() {
    const link = document.createElement('a')
    link.href = getReportUrl(this.domain || '')
    link.target = '_blank'
    link.rel = 'noopener'
    link.textContent = 'Problem auf GitHub melden'
    return link
  }

  makeDisableLink() {
    const link = document.createElement('a')
    link.href = '#'
    link.textContent = 'BibBot auf dieser Seite deaktivieren'
    link.addEventListener('click', async (e) => {
      e.preventDefault()
      await setSiteDisabled(this.domain, 'problem')
      this.showDisabled()
    })
    return link
  }

  showDisabled() {
    const title = document.createElement('strong')
    title.textContent = 'BibBot ist auf dieser Seite jetzt ausgeschaltet'
    const text = document.createElement('span')
    text.textContent = `Bitte melde das Problem, damit wir es beheben können. Wieder einschalten kannst du BibBot hier: ${getPopupHint()}.`
    const report = this.makeReportLink()
    report.className = 'bibbot-button'
    this.shadow
      .querySelector(`#${ATTENTION_ID}`)
      .replaceChildren(title, text, report)
  }

  // Der Tab öffnet sich im Hintergrund, das übersieht man leicht
  showTabInfo(library: string) {
    const info: HTMLElement = this.shadow.querySelector(`#${INFO_ID}`)
    info.replaceChildren(
      `BibBot hat dafür im Hintergrund einen neuen Tab geöffnet („${library}“). Meist ist dort nichts zu tun. Beim ersten Mal und wenn die Sitzung abgelaufen ist, kann eine Anmeldung oder Bestätigung nötig sein. `,
      this.makeButton('Tab ansehen'),
      ' | ',
      this.makeHelpLink('Hilfe zur Anmeldung'),
    )
    info.hidden = false
  }

  showInteractionRequired(hint?: string, heading?: string) {
    this.hideLoading()
    this.shadow.querySelector<HTMLElement>(`#${INFO_ID}`).hidden = true
    this.shadow.querySelector(`#${MESSAGE_ID}`).textContent = ''
    const attention: HTMLElement = this.shadow.querySelector(`#${ATTENTION_ID}`)
    const title = document.createElement('strong')
    title.textContent = heading || 'Bitte einmal in den geöffneten Tab wechseln'
    const text = document.createElement('span')
    text.textContent =
      hint ||
      'Dort ist eine Eingabe nötig, danach geht es hier von allein weiter.'
    attention.replaceChildren(
      title,
      text,
      this.makeButton('Zum geöffneten Tab'),
      this.makeHelpLink('Hilfe mit Bildern'),
    )
    attention.hidden = false
    this.badge?.update(title.textContent, false)
    this.scrollToAttention(attention, title.textContent)
  }

  // Der Kasten steht oft weit unten am Ende des Vorspanns. Ohne Scrollen merkt
  // man nicht, dass BibBot wartet. Je Hinweis nur einmal, damit die Seite beim
  // Lesen nicht immer wieder springt.
  scrollToAttention(attention: HTMLElement, title: string) {
    if (this.scrolledTo === title) {
      return
    }
    this.scrolledTo = title
    const { top, bottom } = attention.getBoundingClientRect()
    if (top >= 0 && bottom <= window.innerHeight) {
      return
    }
    const jump =
      document.hidden ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    attention.scrollIntoView({
      behavior: jump ? 'instant' : 'smooth',
      block: 'center',
    })
  }

  // Zwei aktive BibBot-Erweiterungen (z. B. Original und Fork) suchen den
  // Artikel doppelt und kommen sich in die Quere
  checkForSecondBot() {
    const bots = Array.from(this.root.querySelectorAll('div')).filter((el) =>
      el.shadowRoot?.querySelector(`#${BOT_ID}`),
    )
    if (bots.length < 2) {
      return
    }
    const warning: HTMLElement = this.shadow.querySelector(`#${DUPLICATE_ID}`)
    warning.textContent =
      'Es sind zwei BibBot-Erweiterungen aktiv. Bitte in der Erweiterungsverwaltung des Browsers eine davon ausschalten.'
    warning.hidden = false
  }

  connectPort() {
    this.port = browser.runtime.connect({ name: PORT_NAME })
    this.port.onMessage.addListener(this.onMessage)
    this.port.onDisconnect.addListener(this.onDisconnect)
    return this.port
  }

  postMessage(message: Message) {
    this.port.postMessage(message)
  }

  onDisconnect() {
    if (this.badge?.busy) {
      this.badge.update('Suche unterbrochen. Bitte die Seite neu laden.', false)
    }
    this.port.onMessage.removeListener(this.onMessage)
    this.port.onDisconnect.removeListener(this.onDisconnect)
  }

  onMessage(event: Message) {
    if (event.type === KEEP_ALIVE_MESSAGE) {
      return
    }
    console.log(LOG_NAME, event)
    if (event.type === ABORT_MESSAGE) {
      this.badge?.remove()
      this.showPaywall()
      this.hideBot()
      return
    }
    if (event.type === STATUS_MESSAGE) {
      this.helpUrl = event.helpUrl || this.helpUrl
      if (event.library) {
        this.showTabInfo(event.library)
      }
      if (event.action === 'interaction_required') {
        this.showInteractionRequired(event.message, event.title)
      } else if (event.message) {
        this.showUpdate(event.message)
      }
      return
    }

    if (event.type === FAILED_MESSAGE) {
      this.hideLoading()
      this.shadow.querySelector<HTMLElement>(`#${INFO_ID}`).hidden = true
      this.helpUrl = event.helpUrl || this.helpUrl
      this.fail(event)
      return
    }
    if (event.type === FOUND_MESSAGE) {
      this.showTestResult(event.title)
      return
    }
    if (event.type === SUCCESS_MESSAGE) {
      this.showArticle(event.content, event.saveArticle)
      this.hideBot()
      if (event.articleSource) {
        this.showArticleSource(event.articleSource)
      }
      return
    }

    throw new Error('Unknown message type')
  }

  // Testmodus: Der Artikel wird absichtlich nicht geöffnet
  showTestResult(articleTitle: string) {
    this.badge?.remove()
    this.hideLoading()
    this.shadow.querySelector<HTMLElement>(`#${INFO_ID}`).hidden = true
    this.shadow.querySelector(`#${MESSAGE_ID}`).textContent = ''
    const attention: HTMLElement = this.shadow.querySelector(`#${ATTENTION_ID}`)
    const title = document.createElement('strong')
    title.textContent = 'Test: Deine Bibliothek hat einen Treffer'
    const text = document.createElement('span')
    text.textContent = `${articleTitle ? `„${articleTitle}“. ` : ''}BibBot hat den Artikel nicht geöffnet, um dein Kontingent zu schonen. Du kannst diesen Tab schließen und im Testmodus weitermachen.`
    attention.replaceChildren(title, text)
    attention.hidden = false
    this.showPaywall()
    this.scrollToAttention(attention, title.textContent)
  }

  fail(event: FailedMessage) {
    this.badge?.remove()
    this.shadow.querySelector(`#${MESSAGE_ID}`).textContent = ''
    const attention: HTMLElement = this.shadow.querySelector(`#${ATTENTION_ID}`)
    const title = document.createElement('strong')
    title.textContent = event.title || 'BibBot kommt hier nicht weiter'
    const text = document.createElement('span')
    text.textContent = event.message
    attention.replaceChildren(title, text)
    if (event.searchUrl) {
      const search = document.createElement('a')
      search.className = 'bibbot-button'
      search.href = event.searchUrl
      search.target = '_blank'
      search.rel = 'noopener'
      search.textContent = 'Suche in neuem Tab öffnen'
      const hints = document.createElement('div')
      hints.innerHTML = NOT_FOUND_HTML
      attention.append(search, hints)
    } else if (event.tabOpen) {
      attention.append(this.makeButton('Zum geöffneten Tab'))
    }
    attention.append(
      this.makeHelpLink('Hilfe zur Anmeldung'),
      this.makeReportLink(),
      this.makeDisableLink(),
    )
    attention.hidden = false
    this.showPaywall()
    this.scrollToAttention(attention, title.textContent)
  }

  // Kleine Quellenangabe über dem eingesetzten Text
  showArticleSource(source: ArticleSource) {
    const host = document.createElement('div')
    host.classList.add('bibbot-source-host')
    const shadow = host.attachShadow({ mode: 'open' })
    const style = document.createElement('style')
    style.textContent = SOURCE_CSS
    const box = document.createElement('aside')
    box.setAttribute('aria-label', 'Quellenangabe von BibBot')
    const icon = document.createElement('span')
    icon.className = 'icon'
    icon.innerHTML = SOURCE_ICON

    const link = document.createElement('a')
    link.href = source.url
    link.target = '_blank'
    link.rel = 'noopener'
    link.textContent = 'Artikel in der Bibliothek öffnen'
    const text = document.createElement('div')
    text.className = 'text'
    const headings = [
      this.site.selectors.headline
        ? this.runSelectorQuery(this.site.selectors.headline)
        : '',
      ...Array.from(this.root.querySelectorAll('h1')).map(
        (h1) => h1.textContent,
      ),
    ]
    const found = `Gefunden über ${source.library}`
    if (!source.title || isSameTitle(source.title, headings)) {
      text.append(`${found} · `, link)
    } else {
      const library = document.createElement('div')
      library.textContent = found
      const title = document.createElement('div')
      const name = document.createElement('strong')
      name.textContent = `„${source.title}“`
      title.append('Dort heißt der Artikel: ', name)
      text.append(library, title, link)
    }

    const close = document.createElement('button')
    close.type = 'button'
    close.setAttribute('aria-label', 'Quellenangabe ausblenden')
    close.textContent = '×'
    close.addEventListener('click', () => host.remove())

    box.append(icon, text, close)
    shadow.append(style, box)
    this.sourceHost = host

    // Jede Zeitung setzt den Text an anderer Stelle ein, deshalb wird der
    // erste Absatz auf der Seite gesucht
    const first = Array.from(this.root.querySelectorAll('p')).find(
      (p) =>
        this.firstParagraph !== '' &&
        p.textContent.trim() === this.firstParagraph,
    )
    if (first) {
      first.before(host)
    } else {
      this.extractor.getMainContentArea().prepend(host)
    }
  }

  showArticle(content, saveArticleUrl) {
    const main = this.extractor.getMainContentArea()
    content = content.join('')
    const parsed = new DOMParser().parseFromString(content, 'text/html')
    const paragraphs = Array.from(parsed.querySelectorAll('p'))
      .map((p) => p.textContent.trim())
      .filter((text) => text.length > 0)
    this.firstParagraph = paragraphs[0] || ''
    this.insertedText = paragraphs.reduce(
      (a, b) => (b.length > a.length ? b : a),
      '',
    )
    if (this.site.mimic) {
      if (typeof this.site.mimic === 'function') {
        content = this.site.mimic(content, main)
      } else {
        const mimic = this.root.querySelector(this.site.mimic)
        if (mimic !== null) {
          content = `<div class="${mimic.className}">${content}</div>`
        }
      }
    }
    if (this.site.paragraphStyle) {
      let className = this.site.paragraphStyle.className || ''
      let style = this.site.paragraphStyle.style || ''
      if (this.site.paragraphStyle.selector) {
        const example = this.root.querySelector(
          this.site.paragraphStyle.selector,
        )
        if (example !== null) {
          className = example.className || className
          style = example.attributes.getNamedItem('style')?.value || style
        }
      }
      content = content.replace(
        /<p>/g,
        `<p class="${className}" style="${style}">`,
      )
    }

    if (this.site.insertContent) {
      this.site.insertContent(this, main, content)
    } else {
      main.innerHTML = content
    }
    if (saveArticleUrl) {
      addSharingButton(main, content, saveArticleUrl)
    }
    this.badge?.succeed()
  }
}

export default SiteBot
