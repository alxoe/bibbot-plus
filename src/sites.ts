import {
  consentShadowRoot,
  getCmpBoxConsent,
  getConsentCdnSetup,
} from './test_utils.js'

import { isValidSearchQuery } from './genios_match.js'
import { PartialSite, Sites } from './types.js'

const QUOTES = /["„].*["„]/
const START_SLICE = 2
const END_SLICE = 15

const extractQuery = (
  node: HTMLElement,
  quoted = true,
  startSlice = START_SLICE,
  endSlice = END_SLICE,
  removeQuotes = false,
) => createQuery(node.innerText, quoted, startSlice, endSlice, removeQuotes)
const createQuery = (
  text: string,
  quoted = true,
  startSlice = START_SLICE,
  endSlice = END_SLICE,
  removeQuotes = false,
) => {
  // Non-breaking spaces (e.g. in NZZ typography) would glue words together
  // and shift the slice; normalize them to plain spaces first.
  let query = text
    .replace(/\u00a0/g, ' ')
    .split(' ')
    .slice(startSlice, endSlice)
    .join(' ')
    .replace(/"/g, '')
  // remove some special chars
  query = query
    .replace(/[!:?;'/()]/g, ' ')
    .replace(/(?<!\d),|,(?!\d)/g, ' ')
    // Keep dots inside names: Genios finds "Q.ant", but not "Q ant"
    .replace(/(?<![\p{L}\d])\.|\.(?![\p{Ll}\d])/gu, ' ')
    .replace(/ {1,}/g, ' ')

  if (removeQuotes) {
    query = query.replace(/[„“]/g, '')
  }

  // remove non-leading/trailing quotes
  let queryParts = query
    .split(QUOTES)
    .map((s) => s.trim())
    .filter((s) => s.split(' ').length > 1)

  // Quote the whole query
  if (quoted) {
    queryParts = queryParts.map((s) => `"${s}"`)
  }
  return queryParts.join(' ')
}
const makeQueryFunc = (
  selector: string | string[],
  quoted = true,
  startSlice = START_SLICE,
  endSlice = END_SLICE,
  removeQuotes = false,
) => {
  if (!Array.isArray(selector)) {
    selector = [selector]
  }
  return (node: HTMLElement): string => {
    for (const sel of selector) {
      const el = node.querySelector(sel)
      if (el) {
        const query = extractQuery(
          el as HTMLElement,
          quoted,
          startSlice,
          endSlice,
          removeQuotes,
        )
        if (query) {
          return query
        }
      }
    }
    return ''
  }
}

const getDocumentRoot = (
  node: HTMLElement | Document,
): Document | HTMLElement => node.ownerDocument || node

const getMeta =
  (property: string) =>
  (node: HTMLElement): string =>
    getDocumentRoot(node).querySelector<HTMLMetaElement>(
      `meta[property="${property}"]`,
    )?.content || ''

const normalizeWhitespace = (text?: string | null): string =>
  (text || '').replace(/\s+/g, ' ').trim()

const cleanHeadlineQuery = (text: string, maxWords = 20): string => {
  const cleaned = normalizeWhitespace(text)
    .replace(/["„“”«»‚‘’!:?;'/()–—]/g, ' ')
    .replace(/(((?<!\d)[,.])|([,.](?!\d)))/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
  if (!cleaned) {
    return ''
  }
  return cleaned.split(' ').slice(0, maxWords).join(' ')
}

const getJsonLdNewsArticle = (
  node: HTMLElement | Document,
): Record<string, unknown> | null => {
  const doc = getDocumentRoot(node)
  const scripts = Array.from(
    doc.querySelectorAll('script[type="application/ld+json"]'),
  )
  for (const script of scripts) {
    try {
      const parsed = JSON.parse(script.textContent || '')
      const items = Array.isArray(parsed) ? parsed : [parsed]
      for (const item of items) {
        if (
          item &&
          typeof item === 'object' &&
          (item['@type'] === 'NewsArticle' || item['@type'] === 'Article')
        ) {
          return item as Record<string, unknown>
        }
      }
    } catch {
      // Ignore malformed JSON-LD blocks
    }
  }
  return null
}

const getSpiegelHeadline = (root: HTMLElement): string => {
  const doc = getDocumentRoot(root)

  // 1. Semantic article intro heading (main headline span, independent of Tailwind utility classes)
  const domSelectors = [
    'article header[data-area="intro"] h2 > span:nth-of-type(2)',
    'article header h2 > span:nth-of-type(2)',
    'article header[data-area="intro"] h2',
    'article header h2',
  ]
  for (const sel of domSelectors) {
    const el = root.querySelector(sel)
    const text = normalizeWhitespace(el?.textContent)
    if (text) {
      return text
    }
  }

  // 2. OpenGraph / Twitter title meta tags
  const metaSelectors = [
    'meta[property="og:title"]',
    'meta[name="twitter:title"]',
  ]
  for (const sel of metaSelectors) {
    const content = normalizeWhitespace(
      doc.querySelector(sel)?.getAttribute('content'),
    ).replace(/\s*[-|–]\s*DER SPIEGEL$/i, '')
    if (content) {
      return content
    }
  }

  // 3. JSON-LD NewsArticle headline
  const ld = getJsonLdNewsArticle(root)
  if (ld && typeof ld.headline === 'string') {
    const headline = normalizeWhitespace(ld.headline)
    const colonIdx = headline.indexOf(': ')
    if (colonIdx !== -1) {
      const afterColon = headline.slice(colonIdx + 2).trim()
      if (afterColon.split(' ').length >= 3) {
        return afterColon
      }
    }
    if (headline) {
      return headline
    }
  }

  // 4. Fallback to article h1
  return normalizeWhitespace(root.querySelector('article h1')?.textContent)
}

const getSpiegelTeaser = (root: HTMLElement): string => {
  const doc = getDocumentRoot(root)
  const metaSelectors = [
    'meta[name="description"]',
    'meta[property="og:description"]',
  ]
  for (const sel of metaSelectors) {
    const content = normalizeWhitespace(
      doc.querySelector(sel)?.getAttribute('content'),
    )
    if (content) {
      return content
    }
  }

  const domSelectors = [
    'article header[data-area="intro"] .RichText',
    'article header[data-area="intro"] p',
    'article header .RichText',
  ]
  for (const sel of domSelectors) {
    const text = normalizeWhitespace(root.querySelector(sel)?.textContent)
    if (text) {
      return text
    }
  }
  return ''
}

const getSpiegelDate = (root: HTMLElement): string => {
  const doc = getDocumentRoot(root)

  const timeEl =
    root.querySelector('article header time[datetime]') ||
    root.querySelector('article time[datetime]') ||
    root.querySelector('time[datetime]')
  if (timeEl) {
    const dt = normalizeWhitespace(timeEl.getAttribute('datetime'))
    if (dt) {
      return dt
    }
    const text = normalizeWhitespace(timeEl.textContent)
    if (text) {
      return text
    }
  }

  const metaSelectors = [
    'meta[name="date"]',
    'meta[property="article:published_time"]',
  ]
  for (const sel of metaSelectors) {
    const content = normalizeWhitespace(
      doc.querySelector(sel)?.getAttribute('content'),
    )
    if (content) {
      return content
    }
  }

  const ld = getJsonLdNewsArticle(root)
  if (ld) {
    const ldDate = ld.datePublished || ld.dateCreated
    if (typeof ldDate === 'string' && ldDate.trim()) {
      return ldDate.trim()
    }
  }

  return normalizeWhitespace(
    (root.querySelector('article time') || root.querySelector('time'))
      ?.textContent,
  )
}

const getFazHeadline = (root: HTMLElement): string => {
  const doc = getDocumentRoot(root)

  // 1. Visible FAZ article headline (matches Genios article title most accurately)
  const visibleCandidates = [
    'article header [data-external-selector="header-title"]',
    '[data-external-selector="header-title"]',
  ]
  for (const sel of visibleCandidates) {
    const text = normalizeWhitespace(root.querySelector(sel)?.textContent)
    if (text && isValidSearchQuery(cleanHeadlineQuery(text))) {
      return text
    }
  }

  // 2. OpenGraph title meta tag
  const ogTitle = normalizeWhitespace(
    doc.querySelector('meta[property="og:title"]')?.getAttribute('content'),
  ).replace(/\s*[|–-]\s*F\.?A\.?Z\.?(?:\.NET)?$/i, '')
  if (ogTitle && isValidSearchQuery(cleanHeadlineQuery(ogTitle))) {
    return ogTitle
  }

  // 3. JSON-LD NewsArticle headline
  const ld = getJsonLdNewsArticle(root)
  if (ld && typeof ld.headline === 'string') {
    const headline = normalizeWhitespace(ld.headline)
    if (headline && isValidSearchQuery(cleanHeadlineQuery(headline))) {
      return headline
    }
  }

  // 4. Semantic DOM fallbacks (h1, header h2 without screen-reader paywall label)
  const h1Text = normalizeWhitespace(
    (root.querySelector('article h1') || root.querySelector('h1'))?.textContent,
  )
  if (h1Text) {
    return h1Text
  }

  const h2Text = normalizeWhitespace(
    root.querySelector('article header h2')?.textContent,
  ).replace(/^FAZ\+\s*\([^)]*\)\s*;\s*/i, '')
  if (h2Text) {
    return h2Text
  }

  return normalizeWhitespace(
    root.querySelector('[data-external-selector="header-title"]')?.textContent,
  )
}

const getFazTeaser = (root: HTMLElement): string => {
  const doc = getDocumentRoot(root)

  const domTeaser = normalizeWhitespace(
    (
      root.querySelector(
        'article header [data-external-selector="header-teaser"]',
      ) || root.querySelector('[data-external-selector="header-teaser"]')
    )?.textContent,
  )
  if (domTeaser) {
    return domTeaser
  }

  const metaSelectors = [
    'meta[name="description"]',
    'meta[property="og:description"]',
  ]
  for (const sel of metaSelectors) {
    const content = normalizeWhitespace(
      doc.querySelector(sel)?.getAttribute('content'),
    )
    if (content) {
      return content
    }
  }

  const ld = getJsonLdNewsArticle(root)
  if (ld && typeof ld.description === 'string') {
    return normalizeWhitespace(ld.description)
  }

  return ''
}

const getFazDate = (root: HTMLElement): string => {
  const doc = getDocumentRoot(root)

  // Skip non-date <time> elements such as reading duration ("3m")
  const timeEls = Array.from(
    root.querySelectorAll(
      'article header time[datetime], article time[datetime], time[datetime]',
    ),
  )
  for (const timeEl of timeEls) {
    const dt = normalizeWhitespace(timeEl.getAttribute('datetime'))
    if (dt && /\d{4}-\d{2}-\d{2}/.test(dt)) {
      return dt
    }
  }

  const ld = getJsonLdNewsArticle(root)
  if (ld) {
    const ldDate = ld.datePublished || ld.dateCreated
    if (typeof ldDate === 'string' && ldDate.trim()) {
      return ldDate.trim()
    }
  }

  const metaSelectors = [
    'meta[property="article:published_time"]',
    'meta[name="date"]',
  ]
  for (const sel of metaSelectors) {
    const content = normalizeWhitespace(
      doc.querySelector(sel)?.getAttribute('content'),
    )
    if (content) {
      return content
    }
  }

  const fallbackTimes = Array.from(root.querySelectorAll('article time, time'))
  for (const timeEl of fallbackTimes) {
    const text = normalizeWhitespace(timeEl.textContent)
    if (text && /\d{1,2}\.\d{1,2}\.\d{4}/.test(text)) {
      return text
    }
  }

  return ''
}

const removeClass = (node: HTMLElement, className: string) => {
  const el = node.querySelector(`.${className}`)
  if (el) {
    el.classList.remove(className)
  }
}

const RND: PartialSite = {
  selectors: {
    query: makeQueryFunc('article h2', false),
    headline: '#article header h2',
    date: 'time',
    paywall: '[data-testid="piano-container"]',
    main: 'div[class*="ArticleHeadstyled__ArticleTeaserContainer"]',
  },
  waitOnLoad: 2000,
  start: (root) => {
    const main = root.querySelector(
      'div[class*="ArticleHeadstyled__ArticleTeaserContainer"]',
    ) as HTMLElement | null
    if (main) {
      main.style.height = 'auto'
      main.style.overflow = 'auto'
    }
  },
  mimic: (content) => {
    const pClassName = document.querySelector(
      'div[class*="ArticleHeadstyled__ArticleTeaserContainer"] p',
    )?.className
    return content.replace(/<p>/g, `<p class="${pClassName}">`)
  },
  source: 'genios.de',
}

// Regionalzeitungen von FUNKE. Genios führt Druck- und Onlineausgabe getrennt.
const FUNKE: PartialSite = {
  selectors: {
    query: makeQueryFunc('article h2', false, 0, END_SLICE, true),
    date: 'time',
    paywall: '#paywall-container',
    main: '.article-body',
  },
  source: 'genios.de',
  insertContent: (siteBot, main, content) => {
    siteBot.hideBot()

    const div = document.createElement('div')
    div.innerHTML = content

    // fix heading formatting
    const headings = div.querySelectorAll('.sub-header.h-1')
    for (const divHeading of headings) {
      const headingText = divHeading.textContent
      const heading = document.createElement('h3')
      heading.textContent = headingText
      divHeading.outerHTML = heading.outerHTML
    }

    // add genios host to image urls
    const images = div.querySelectorAll('img')
    for (const image of images) {
      image.src = image.src.replace(
        `${window.location.origin}/`,
        'https://genios.de/',
      )
    }

    main.innerHTML = div.innerHTML
  },
}

const GA: PartialSite = {
  selectors: {
    query: makeQueryFunc('[data-cy="article_content"] p'),
    date: 'time',
    paywall: '.paid-content ',
    main: '[data-cy="article_content"] > div',
  },
  paragraphStyle: {
    selector: '[data-cy="article_content"] > div p',
  },
  source: 'genios.de',
  waitOnLoad: 300,
}

const KSTA: PartialSite = {
  selectors: {
    query: makeQueryFunc('.dm-article__intro'),
    date: 'time',
    paywall: '.dm-paywall-wrapper',
    main: '.dm-article-content-width',
  },
  waitOnLoad: 500,
  source: 'genios.de',
}

// Tamedia unitycms template (tagesanzeiger.ch, bernerzeitung.ch, derbund.ch,
// landbote.ch): shared article ids across domains. The lead paragraph sits
// in article > div.ContentHead > p.lead, so the selector must use descendant
// semantics ('article p span', see #754). The query uses makeQueryFunc
// instead of the raw lead text for the same reason (punctuation in leads).
const TAMEDIA: PartialSite = {
  selectors: {
    query: makeQueryFunc('article p span', false),
    date: 'time',
    paywall: '#piano-premium',
    main: 'article',
  },
  mimic: (content, main) => {
    const className = main.parentNode?.querySelector('article p')?.className
    return content.replace(/<p>/g, `<p class="${className}">`)
  },
  insertContent: (siteBot, main, content) => {
    siteBot.hideBot()
    const paras = main.parentNode?.querySelectorAll(
      'article figure + p, article p + p',
    )
    Array.from(paras ?? []).forEach((p) => p.remove())
    // unitycms renders `article` as a multi-column CSS grid: bare <p>
    // children land in single narrow tracks and print text would render
    // as thin staggered columns (verified 2026-12-20 on bernerzeitung.ch).
    // One full-span wrapper keeps the paragraphs flowing normally.
    const wrapper = document.createElement('div')
    wrapper.style.gridColumn = '1 / -1'
    wrapper.innerHTML = content
    main.appendChild(wrapper)
  },
  source: 'genios.de',
}

// CH Media Janus CMS (tagblatt.ch and sister papers): shared article ids
// (ld.<id>), articles appear in several regional Genios databases at once
// (verified 2026-12-20: Lütisburg article in STG, TOTA, TGZ, WILZ, APZT).
// The paywall UI (.paywall-wrapper) is injected client-side (Limio), hence
// waitOnLoad. The print text diverges from the online text (rewrites and
// hyphenation in the page layout), so the query uses only the first 10
// words of the lead (verified 2026-12-20 against Genios).
const CHM: PartialSite = {
  selectors: {
    query: makeQueryFunc('article p', false, 0, 10),
    date: 'time@datetime',
    paywall: '.paywall-wrapper, .paywall-limio',
    main: 'article.js-main-article',
  },
  // Without a matching class the inserted paragraphs render as browser-default
  // 16px sans-serif; the site body text is 25px chm-serif. The first `article
  // p` is the lead, which carries the body typography classes.
  paragraphStyle: {
    selector: 'article p',
  },
  insertContent: (siteBot, main, content) => {
    siteBot.hideBot()
    main
      .querySelectorAll('.paywall-wrapper, .paywall-limio')
      .forEach((el) => el.remove())
    // #article-header carries a transparent-to-white gradient over its whole
    // box (the paywall teaser fade); it would wash out the inserted full
    // text, so the before:* classes are removed here.
    const header = document.querySelector('#article-header')
    if (header) {
      header.classList.remove(
        ...Array.from(header.classList).filter((c) => c.startsWith('before:')),
      )
      // article.js-main-article is a flex row container: bare <p> tags
      // appended to it become stretched flex items. The body text flows in
      // #article-header's parent element instead.
      const target = header.parentElement ?? main
      target.innerHTML += content
      return
    }
    main.innerHTML += content
  },
  waitOnLoad: 5000,
  source: 'genios.de',
}

// Bei Bezahlartikeln entfernt die Seite den Text und lädt das Angebot in den
// vorher leeren Container. Übrig bleiben Überschrift und Vorspann.
const KURIER_HEADLINE = 'h1 span'
const KURIER: Sites[string] = {
  selectors: {
    query: makeQueryFunc(KURIER_HEADLINE, false, 0),
    headline: KURIER_HEADLINE,
    teaser: ['.headerComp-intro', 'h1 + p'],
    date: [
      getMeta('article:published_time'),
      '.article-main time@datetime',
      '.headerComp-author-date',
    ],
    paywall: '#cfs-paywall-container:not(:empty)',
    main: '#cfs-paywall-container',
  },
  insertAfterMain: true,
  insertContent: (siteBot, main, content) => {
    siteBot.hideBot()
    main.className =
      'paragraph copy grid-span-content grid-fullWidth text-paragraph'
    main.innerHTML = content
  },
  source: 'genios.de',
  sourceParams: {
    dbShortcut: 'KUR',
    // Genios führt die APA-Titel inzwischen ohne den Zusatz „(APA)“
    sourceNames: ['Kurier', 'Kurier (APA)'],
  },
  waitOnLoad: true,
}

const sites: Sites = {
  'www.spiegel.de': {
    testSetup: getConsentCdnSetup({
      framePart: 'sp-spiegel-de',
      button: '.primary-button',
    }),
    examples: [
      {
        url: 'https://www.spiegel.de/politik/deutschland/klara-geywitz-ueber-sanierungspflicht-von-immobilien-neuen-wohnraum-und-fluechtlinge-a-6aeb319e-fc25-4efa-a0cf-66e10ed49969',
        selectors: {
          query:
            'Es wird nicht ohne Ordnungsrecht gehen wenn wir die Klimaziele erreichen wollen',
        },
      },
      {
        url: 'https://www.spiegel.de/start/arbeitsmarkt-fuer-welche-jungen-akademiker-die-jobsuche-immer-schwerer-wird-a-003279ec-e410-4a3d-830a-666366670b74',
        selectors: {
          query:
            'Für welche Akademiker die Jobsuche immer schwerer wird und wer noch gute Chancen hat',
        },
      },
    ],
    selectors: {
      query: (root) =>
        cleanHeadlineQuery(getSpiegelHeadline(root) || getSpiegelTeaser(root)),
      headline: getSpiegelHeadline,
      teaser: getSpiegelTeaser,
      date: getSpiegelDate,
      main: [
        'article [data-area="body"]',
        'article section.relative',
        'article',
      ],
      paywall:
        "article [data-area='paywall'], div[data-area='paywall'], div[data-component='Paywall'], div[data-target-id='paywall'], div[data-target-id*='paywall']",
    },
    mimic: (content) => {
      return `
      <div class="lg:mt-32 md:mt-32 sm:mt-24 md:mb-48 lg:mb-48 sm:mb-32">
        <div class="RichText RichText--iconLinks lg:w-8/12 md:w-10/12 lg:mx-auto md:mx-auto lg:px-24 md:px-24 sm:px-16 break-words word-wrap">
        ${content}
        </div>
      </div>
      `
    },
    dateRange: [7, 1], // search from 7 days before to one day after given date
    source: 'genios.de',
    waitOnLoad: 1500,
    sourceParams: {
      dbShortcut: 'SPPL,SPII,KULS,SPIE,SSPE,UNIS,LISP,SPBE',
      sourceNames: [
        'SPIEGEL Plus',
        'kulturSPIEGEL',
        'DER SPIEGEL',
        'SPIEGEL special',
        'uniSPIEGEL',
        'LiteraturSPIEGEL',
        'SPIEGEL Bestseller',
      ],
    },
  },
  'www.faz.net': {
    examples: [
      {
        url: 'https://www.faz.net/premium/weltwirtschaft/weltwissen/deutsche-mittelstaendler-testen-die-maerkte-in-afrika-accg-201716005.html',
        selectors: {
          query: 'Die Hidden Champions von Afrika',
        },
      },
      {
        url: 'https://www.faz.net/aktuell/wirtschaft/die-fetten-jahre-sind-vorbei-hans-werner-sinn-ueber-die-zukunft-deutschlands-accg-201716573.html',
        selectors: {
          query: 'Die fetten Jahre sind vorbei',
        },
      },
    ],
    selectors: {
      query: (root) =>
        cleanHeadlineQuery(getFazHeadline(root) || getFazTeaser(root)),
      headline: getFazHeadline,
      teaser: getFazTeaser,
      date: getFazDate,
      main: [
        'article [data-external-selector="body-elements"]',
        'article [data-selector="body-elements-container"]',
        'article',
      ],
      // body-elements liegt position: absolute in div.overflow-hidden; im
      // manuellen Modus lief start() noch nicht und der Button würde überdeckt
      loader: [
        'article [data-external-selector="upper-toolbar"]',
        'article > header',
      ],
      paywall:
        '.wall.paywall, #faz-paywall, [data-external-selector*="paywall-article"]',
    },
    start: (root, paywall) => {
      if (paywall) {
        paywall.style.display = 'none'
      }
      const body = root.querySelector(
        'article [data-external-selector="body-elements"]',
      ) as HTMLElement | null
      if (body) {
        body.style.position = 'static'
        body.style.height = 'auto'
        body.style.maxHeight = 'none'
        body.style.overflow = 'visible'
      }
    },
    mimic: (content, main) => {
      const samplePara = main.querySelector(
        '[data-selector="body-paragraph"]',
      ) as HTMLElement | null
      const pClass = samplePara
        ? samplePara.className.replace(/\bdropcap\b/g, '').trim()
        : 'p1 sm:p1-medium pb-[20px]'
      const styled = content.replace(
        /<p>/g,
        `<p class="${pClass}" style="margin-bottom: 1.25rem; line-height: 1.65;">`,
      )
      return `
      <div data-selector="body-elements-container" style="max-width: 43rem; margin: 0 auto; padding: 0 1.25rem;">
        ${styled}
      </div>
      `
    },
    dateRange: [7, 2],
    source: 'genios.de',
    waitOnLoad: 1000,
    maxLoadWait: 5000,
    sourceParams: {
      dbShortcut: 'FPLU,FAZN,FAZ,FAS,FAZE,FAQ',
      sourceNames: [
        'FAZ.NET F+',
        'FAZ.NET',
        'F.A.Z. Frankfurter Allgemeine Zeitung (FAZ)',
        'Frankfurter Allgemeine Sonntagszeitung (FAS)',
        'F.A.Z. Einspruch',
        'Frankfurter Allgemeine Quarterly',
      ],
    },
  },
  'www.manager-magazin.de': {
    selectors: {
      query: makeQueryFunc('header h2~div:nth-of-type(1)'),
      date: 'time',
      headline: 'h2 span.align-middle',
      paywall: '[data-area="paywall"]',
      main: '[data-area="body"]',
    },
    source: 'genios.de',
    sourceParams: {
      dbShortcut: 'MM,MMAG',
    },
    mimic: (content) => {
      return content.replace(
        /<p>/g,
        '<p style="margin-block: revert !important;">',
      )
    },
  },
  'www.tagesspiegel.de': {
    examples: [
      {
        url: 'https://www.tagesspiegel.de/kultur/comics/im-sumpf-der-verschworungsideologien-es-wurde-immer-schwieriger-mit-meinem-vater-ein-gesprach-zu-fuhren-11626376.html',
        selectors: {
          query:
            'kommt diesmal beim Einräumen der Spülmaschine „Wach endlich auf “ ruft der Vater seiner',
        },
      },
    ],
    selectors: {
      query: makeQueryFunc('#story-elements p', false),
      main: '#story-elements',
      paywall: '#paywall',
      date: 'time',
    },
    source: 'genios.de',
    sourceParams: {
      dbShortcut: 'TSP,TPCP,TSPO',
      sourceNames: [
        'Der Tagesspiegel',
        'Tagesspiegel CHECKPOINT',
        'tagesspiegel.de',
      ],
    },
  },
  'www.zeit.de': {
    testSetup: getConsentCdnSetup({}),
    examples: [
      {
        url: 'https://www.zeit.de/2021/11/soziale-ungleichheit-identitaetspolitik-diskriminierung-armut-bildung',
        selectors: {
          query:
            '"eine gesellschaftliche Gruppe ihre Anliegen vorbringt ihren Schmerz ausspricht wird davor gewarnt dies"',
        },
      },
    ],
    selectors: {
      query: makeQueryFunc([
        '.article__item .paragraph:nth-child(2)',
        '.article__item .paragraph',
        '.article__item .summary',
      ]),
      edition: '.metadata__source',
      date: '.metadata__source.encoded-date, time',
      paywall: '.article-page:not([hidden]) #paywall, .gate',
      main: '.article-page',
    },
    start: (root, paywall) => {
      if (paywall) {
        paywall.style.display = 'none'
      }
      try {
        root
          .querySelector('.paragraph--faded')
          ?.classList.remove('paragraph--faded')
      } catch {
        console.error('Could not unfade article')
      }
    },
    mimic: (content) => {
      return content.replace(/<p>/g, '<p class="paragraph article__item">')
    },
    source: 'genios.de',
    sourceParams: {
      dbShortcut: 'ZEIT,ZEIO,ZTCS,ZTGS,ZTWI,CUW',
      sourceNames: [
        'DIE ZEIT',
        'DIE ZEIT online',
        'ZEIT Campus',
        'ZEIT Geschichte',
        'ZEIT Wissen',
        'Christ und Welt',
      ],
    },
  },
  'www.welt.de': {
    selectors: {
      query: makeQueryFunc('.c-article-page__intro'),
      headline: 'h2.c-article-header__headline',
      date: '.c-article-header__date',
      paywall: 'div[data-component="ArticlePaywall"]',
      main: '.c-article-page__intro',
    },
    start(root) {
      window.setTimeout(() => {
        const pageWrapper = root.querySelector(
          '.page-content-wrapper',
        ) as HTMLElement
        if (pageWrapper) {
          pageWrapper.setAttribute('style', '')
        }
      }, 1000)
      root.querySelector('.q-grey-background:has(ps-lefty-next-web)')?.remove()
      return false
    },
    waitOnLoad: 2000,
    source: 'genios.de',
    sourceParams: {
      dbShortcut: 'WEPL,WAMS,WELT,WEON',
      sourceNames: ['WELTplus', 'WELT am SONNTAG', 'DIE WELT', 'WELT ONLINE'],
    },
  },
  'www.sueddeutsche.de': {
    testSetup: getConsentCdnSetup({}),
    examples: [
      {
        url: 'https://www.sueddeutsche.de/kultur/milch-ernaehrung-klimawandel-1.5521054?reduced=true',
        selectors: {
          query:
            'Zeit um die Mitte der Sechziger hörte die Jugend des Westens einen Song',
        },
      },
      {
        url: 'https://www.sueddeutsche.de/projekte/artikel/politik/lkw-unfaelle-beim-abbiegen-im-toten-winkel-e744638/?reduced=true',
        selectors: {
          query:
            'Lastwagen in die Konstanzer Straße biegt obwohl er doch eigentlich anhalten müsste hat',
        },
      },
    ],
    selectors: {
      // query: "article > header > h2 > span:last-child",
      query: (root) => {
        const normalArticle = root.querySelector(
          '[itemprop="articleBody"] > p',
        ) as HTMLElement | null
        if (normalArticle) {
          return extractQuery(normalArticle, false)
        }
        const reportage = root.querySelector(
          '.module-text .text p',
        ) as HTMLElement | null
        if (reportage) {
          return extractQuery(reportage, false)
        }
        return ''
      },
      date: 'time',
      paywall: '#sz-paywall',
      main: (root) => {
        const normalMain = root.querySelector(
          "div[itemprop='articleBody']",
        ) as HTMLElement | null
        if (normalMain) {
          return normalMain
        }
        return root.querySelector('.module-text .text')
      },
    },
    start: (root) => {
      const p: HTMLElement = root.querySelector(
        '.sz-article-body__paragraph--reduced',
      )
      if (p) {
        p.className = 'sz-article-body__paragraph'
      }
      const offer: HTMLElement = root.querySelector('#sz-paywall')
      if (offer) {
        offer.style.display = 'none'
      }
    },
    mimic: '.sz-article-body__paragraph',
    paragraphStyle: {
      style: 'margin-bottom: 1rem',
    },
    waitOnLoad: 500,
    source: 'genios.de',
    sourceParams: {
      dbShortcut: 'SZ,SZDE,SZPT,SZPW,SZRE,SZW,SZMA,SZMO',
      sourceNames: [
        'Süddeutsche Zeitung (SZ)',
        'sueddeutsche.de',
        'Süddeutsche Zeitung PRIMETIME',
        'Süddeutsche Zeitung Plan W',
        'Süddeutsche Zeitung - Regionalteile',
        'Süddeutsche Zeitung WISSEN',
        'Süddeutsche Zeitung Magazin',
        'Süddeutsche Zeitung Magazin Online',
      ],
    },
  },
  'sz-magazin.sueddeutsche.de': {
    selectors: {
      query: makeQueryFunc('.articlemain__content'),
      date: 'time',
      paywall: '.offerpage-container',
      main: '.articlemain__content',
    },
    start: (root) => {
      removeClass(root, 'paragraph--reduced')
      removeClass(root, 'articlemain__inner--reduced')
      const paywall = root.querySelector(
        '.offerpage-container',
      ) as HTMLElement | null
      if (paywall) {
        paywall.style.display = 'none'
      }
    },
    mimic: (content) => {
      return content.replace(/<p>/g, '<p class="paragraph text__normal">')
    },
    waitOnLoad: true,
    source: 'genios.de',
    sourceParams: {
      dbShortcut: 'SZMA,SZMO',
      sourceNames: [
        'Süddeutsche Zeitung Magazin',
        'Süddeutsche Zeitung Magazin Online',
      ],
    },
  },
  'www.handelsblatt.com': {
    selectors: {
      query: makeQueryFunc(
        'app-storyline-element app-storyline-paragraph app-rich-text p',
        true,
        4,
      ),
      date: 'app-story-date',
      paywall: 'app-paywall, hb-paywall-hplus',
      main: 'app-storyline-elements',
    },
    // start: (root) => {
    //   Array.from(root.querySelectorAll('.c-paywall')).forEach((el: HTMLElement) => {
    //     el.style.display = 'none'
    //   })
    // },
    dateRange: [40, 5],
    waitOnLoad: 4000,
    source: 'genios.de',
    sourceParams: {
      dbShortcut: 'HBLATE,HBONLATE,HBGM,HBLI,HBMA,HBMBLATE,HBZ',
      sourceNames: [
        'Handelsblatt',
        'Handelsblatt online',
        'Handelsblatt Global Magazin',
        'Handelsblatt Live',
        'Handelsblatt Magazin',
        'Handelsblatt Morning Briefing',
        'Handelsblatt10',
      ],
    },
  },
  'www.berliner-zeitung.de': {
    examples: [
      {
        url: 'https://www.berliner-zeitung.de/mensch-metropole/unterwegs-mit-der-mutter-des-satans-der-sprengstoff-mann-vom-bahnhof-neukoelln-li.2326828',
        selectors: {
          query:
            '"Geldautomaten aufgesprengt haben und der Komplize des lange gesuchten „Bomben-Mannes“ vom S-Bahnhof Neukölln"',
        },
      },
    ],
    selectors: {
      query: makeQueryFunc('.prose p'),
      main: 'article .prose',
      paywall: 'div#paywall-tabs',
    },
    waitOnLoad: 500,
    source: 'genios.de',
    sourceParams: {
      dbShortcut: 'BEZE',
      sourceNames: ['Berliner Zeitung'],
    },
  },
  'www.morgenpost.de': {
    testSetup: getCmpBoxConsent(),
    examples: [
      {
        url: 'https://www.morgenpost.de/bezirke/pankow/article234644603/Hindernisstrecke-Schoenhauser-Allee.html',
        selectors: {
          query:
            '"Die Schönhauser Allee in Prenzlauer Berg gilt als Unfallschwerpunkt für Radfahrer Eine Tour auf der"',
        },
      },
    ],
    selectors: {
      query: makeQueryFunc('span.text-copy-primary', true, 0),
      main: '.article-body',
      paywall: '#paywall-container',
      date: 'time',
    },
    source: 'genios.de',
    sourceParams: {
      dbShortcut: 'BMP,BMPO',
      sourceNames: ['Berliner Morgenpost', 'Berliner Morgenpost online'],
    },
  },
  'www.moz.de': {
    selectors: {
      query: makeQueryFunc('main article .u-article-header .fw-normal', false),
      main: 'main article > figure',
      date: 'main article time',
      paywall: 'main article .u-paywall',
    },
    dateRange: [8, 8],
    waitOnLoad: 1000,
    source: 'genios.de',
    sourceParams: {
      dbShortcut: 'MOZ',
      sourceNames: ['Märkische Oderzeitung'],
    },
  },
  'www.maz-online.de': {
    ...RND,
    sourceParams: {
      dbShortcut: 'MAER',
      sourceNames: ['Märkische Allgemeine'],
    },
  },
  'www.lr-online.de': {
    selectors: {
      query: makeQueryFunc('main article .u-article-header .fw-normal', false),
      paywall: 'main article .u-paywall',
      date: 'main article time',
      main: 'main article > figure',
    },
    dateRange: [4, 3],
    source: 'genios.de',
    sourceParams: {
      dbShortcut: 'LR',
      sourceNames: ['Lausitzer Rundschau - Elbe-Elster-Rundschau'],
    },
  },

  'www.nordkurier.de': {
    selectors: {
      // Satzzeichen in der Überschrift stören die Suche in Genios
      query: (root) =>
        cleanHeadlineQuery(root.querySelector('article h1')?.textContent),
      main: '.article-content',
      paywall: '.nk-plus-subscription-options-breaker',
    },
    source: 'genios.de',
    sourceParams: {
      dbShortcut: 'NKU',
      sourceNames: ['Nordkurier'],
    },
  },
  'www.noz.de': {
    testSetup: getConsentCdnSetup({ pageChanges: false }),
    examples: [
      {
        url: 'https://www.noz.de/lokales/hasbergen/artikel/im-angesicht-des-kriegs-ausstellung-am-augustaschacht-hasbergen-23451387',
        selectors: {
          query:
            '"an die verstorbenen Kriegsgefangenen legten die Teilnehmer der Gedenkveranstaltung am Augustaschacht Blumen nieder"',
        },
      },
    ],
    selectors: {
      query: makeQueryFunc('.picture__text'),
      main: '.content--group__section:last-child',
      date: '[itemprop="datePublished"]',
      paywall: '.paywall',
    },
    start: (root) => {
      const p = root.querySelector('.p.w-600')
      if (p) {
        p.classList.remove('p.w-600')
        p.classList.add('bibbot-main')
      }
    },

    source: 'genios.de',
    sourceParams: {
      dbShortcut: 'NOZ',
      sourceNames: ['Neue Osnabrücker Zeitung'],
    },
  },
  'www.abendblatt.de': {
    selectors: {
      query: makeQueryFunc('.article-body p, .article-body li'),
      main: '.article-body',
      date: 'time',
      paywall: '#paywall-container',
    },
    source: 'genios.de',
    sourceParams: {
      dbShortcut: 'HA,HABO,BEZG',
      sourceNames: [
        'Hamburger Abendblatt',
        'Hamburger Abendblatt online',
        'Bergedorfer Zeitung',
      ],
    },
  },
  'www.waz.de': {
    examples: [
      {
        url: 'https://www.waz.de/lokales/essen/article413883758/problem-schwimmbad-in-essen-geschlossen-fast-400-stunden-unterricht-fallen-aus.html',
        selectors: {
          query: '"Fast 400 Stunden Unterricht fallen aus"',
        },
      },
      {
        url: 'https://www.waz.de/lokales/moers-und-umland/article413601473/dirk-schauenberg-ein-jahr-im-amt-als-quereinsteiger-ist-das-anspruchsvoll.html',
        selectors: {
          query: '"Als Quereinsteiger ist das anspruchsvoll"',
        },
      },
      {
        url: 'https://www.waz.de/wirtschaft/article413879714/thyssenkrupp-marinekonzern-tkms-verlegt-sitz-von-essen-nach-hamburg.html',
        selectors: {
          query: '"Marinekonzern TKMS verlegt Sitz von Essen nach Hamburg"',
        },
      },
      {
        url: 'https://www.waz.de/wirtschaft/article413796519/hkm-schliesst-seine-anlage-wuerde-am-liebsten-mein-leben-lang-hier-bleiben.html',
        selectors: {
          query: '"Würde am liebsten mein Leben lang hier bleiben"',
        },
      },
    ],
    selectors: {
      query: (root) => {
        const headline =
          root.querySelector('article h2, article h1')?.textContent?.trim() ||
          root
            .querySelector('meta[property="og:title"]')
            ?.getAttribute('content')
            ?.trim() ||
          document.title.replace(/\s+[-|]\s+WAZ$/, '').trim()
        const quote = headline.match(/[„“"]([^„“”"]+)[“”"]/)
        if (quote) {
          return `"${quote[1]}"`
        }
        const parts = headline.split(':')
        const remainder = parts.slice(1).join(':').trim()
        return remainder.split(/\s+/).length >= 3 ? `"${remainder}"` : headline
      },
      date: 'time',
      paywall: '#paywall-container, [data-target-id="article-paywall-slot"]',
      main: 'article .article-body',
    },
    source: 'genios.de',
    sourceParams: {
      dbShortcut: 'WAZ,WAZO',
      sourceNames: [
        'Westdeutsche Allgemeine Zeitung',
        'Westdeutsche Allgemeine Zeitung online',
      ],
    },
  },
  'www.wiwo.de': {
    testSetup: getConsentCdnSetup({ framePart: 'cmp-sp' }),
    examples: [
      {
        url: 'https://www.wiwo.de/my/unternehmen/industrie/mischkonzern-zeppelin-ein-ausschluss-russlands-aus-swift-wuerde-eine-weltwirtschaftskrise-ausloesen/28091946.html',
        selectors: {
          query:
            'Mischkonzern Zeppelin vertreibt unter anderem US-amerikanische Baumaschinen in Russland und der Ukraine Ein',
        },
      },
    ],
    selectors: {
      query: makeQueryFunc('app-header-content-lead-text', false),
      main: 'app-story-detail-page article app-blind-text',
      paywall: 'app-paywall',
      date: 'app-story-date',
    },
    start: (root) => {
      const blindText = root.querySelector('app-blind-text')
      blindText?.classList.remove('blurry-text')
      blindText?.querySelector('app-storyline-elements')?.remove()
      const paywall = root.querySelector('app-paywall') as HTMLElement | null
      if (paywall) {
        paywall.style.display = 'none'
      }
    },
    insertContent: (siteBot, main, content) => {
      siteBot.hideBot()
      main.innerHTML += content
    },
    dateRange: [8, 1], // search from roughly week before
    source: 'genios.de',
    sourceParams: {
      dbShortcut: 'WWLATE,WWONLATE,WWBW,WWGR',
      sourceNames: [
        'WirtschaftsWoche',
        'WirtschaftsWoche online',
        'WirtschaftsWoche Green',
      ],
    },
    waitOnLoad: 2000,
  },
  'www.heise.de': {
    examples: [
      {
        url: 'https://www.heise.de/select/ct/2024/2/2332712400232749829',
        selectors: {
          query:
            '"auf die meistbesuchten Sites eine Übersicht der wichtigsten News eine To-do-Liste der Kalender"',
        },
      },
      {
        url: 'https://www.heise.de/select/mac-and-i/2024/7/2409908264603741326',
        selectors: {
          query:
            '"Intelligenz ahmt menschliche Intelligenz nach um etwa beim Erstellen von Texten und Bildern"',
        },
      },
    ],
    selectors: {
      query: makeQueryFunc([
        '.article-layout__content p:not(:first-child)',
        'article.xp__article p.xp__paragraph',
      ]),
      date: 'time',
      paywall:
        '.js-upscore-article-content-for-paywall,a-paid-content-teaser, #purchase, .accordion__wrapper',
      main: '.article-layout__content .article-content, article.xp__article',
      // select p before paywall element
      loader:
        '.article-layout__content p:has( + a-gift, a-paid-content-teaser, #purchase)',
    },
    dateRange: [8, 1], // search from 7 days before to one day after given date
    source: 'genios.de',
    sourceParams: {
      dbShortcut: 'HEON,MACI,TERE,CT,CTFO,IX,MAKE',
      sourceNames: [
        'Heise online',
        "c't - magazin für computertechnik (CT)",
        "c't Digitale Fotografie",
        'Mac & I',
        'iX - Magazin für professionelle Informationstechnik',
      ],
    },
    waitOnLoad: 2000,
  },
  'www.nachrichten.at': {
    examples: [
      {
        url: 'https://www.nachrichten.at/meinung/kommentare/eine-mahnung;art210749,3586439',
        selectors: {
          query:
            '"nicht schnell eine Lösung für unser Energiesystem finden dann werden Finanzminister Brunner bzw"',
        },
      },
    ],
    selectors: {
      query: makeQueryFunc('.articleDetail__content'),
      date: '.articleDetail .text-teaser.text-darkgrey',
      paywall: '.oonplusOverlay',
      main: '#artikeldetailText',
    },
    start: (root) => {
      if (typeof window.oonObj === 'undefined') {
        root.querySelector('.oonplusOverlay')?.remove()
      } else {
        window.oonObj.isGaa = function () {
          return true
        }
      }
      const p = root.querySelector('#artikeldetailText')
      if (p) {
        p.classList.remove('plusTextFadeout')
      }
    },
    paragraphStyle: {
      className: 'ArtikelText',
    },
    source: 'genios.de',
    sourceParams: {
      dbShortcut: 'OOEN',
      sourceNames: ['Oberösterreichische Nachrichten'],
    },
  },
  'ga.de': {
    ...GA,
    sourceParams: {
      dbShortcut: 'GAZ',
      sourceNames: ['General-Anzeiger Bonn', 'Bonner General-Anzeiger'],
    },
  },
  'www.ksta.de': {
    ...KSTA,
    sourceParams: {
      dbShortcut: 'KSTA',
      sourceNames: ['Kölner Stadt-Anzeiger'],
    },
  },
  'www.rundschau-online.de': {
    ...KSTA,
    sourceParams: {
      dbShortcut: 'KR',
      sourceNames: ['Kölnische Rundschau'],
    },
  },
  'rp-online.de': {
    ...GA,
    sourceParams: {
      dbShortcut: 'RP',
      sourceNames: ['Rheinische Post'],
    },
  },
  'www.tagesanzeiger.ch': {
    ...TAMEDIA,
    examples: [
      {
        url: 'https://www.tagesanzeiger.ch/migros-148-filialen-nach-verkaeufen-von-micasa-und-co-weg-628136857612',
        selectors: {
          query:
            'hat sich radikal verschlankt Was passierte mit den abgestossenen Formaten Und was mit',
        },
      },
    ],
    sourceParams: {
      dbShortcut: 'TAG,TAS',
      sourceNames: ['Tages-Anzeiger', 'Tages-Anzeiger SonntagsZeitung'],
    },
  },
  // Tamedia sister papers, same unitycms template as tagesanzeiger.ch with
  // shared article ids. TAG/TAS serve as fallback for Sunday content
  // (SonntagsZeitung); verified 2026-12-20 with the Migros article, which
  // only appears in TAG/TAS, not in BERN.
  // Note: zuonline.ch (Zürcher Unterländer) redirects to
  // tagesanzeiger.ch/zuercherunterland and is therefore covered by the TA
  // entry above.
  'www.bernerzeitung.ch': {
    ...TAMEDIA,
    sourceParams: {
      dbShortcut: 'BERN,TAG,TAS',
      sourceNames: [
        'Berner Zeitung',
        'Tages-Anzeiger',
        'Tages-Anzeiger SonntagsZeitung',
      ],
    },
    examples: [
      {
        url: 'https://www.bernerzeitung.ch/migros-148-filialen-nach-verkaeufen-von-micasa-und-co-weg-628136857612',
        selectors: {
          query:
            'hat sich radikal verschlankt Was passierte mit den abgestossenen Formaten Und was mit',
        },
      },
    ],
  },
  'www.derbund.ch': {
    ...TAMEDIA,
    sourceParams: {
      dbShortcut: 'BUND,TAG,TAS',
      sourceNames: [
        'Der Bund',
        'Tages-Anzeiger',
        'Tages-Anzeiger SonntagsZeitung',
      ],
    },
  },
  'www.landbote.ch': {
    ...TAMEDIA,
    sourceParams: {
      dbShortcut: 'LAB,TAG,TAS',
      sourceNames: [
        'Landbote',
        'Tages-Anzeiger',
        'Tages-Anzeiger SonntagsZeitung',
      ],
    },
  },
  // CH Media regional papers, see CHM base config above.
  // 'Schweiz am Wochenende' (Saturday insert) is distributed via the
  // regional portals and has no editorial website of its own.
  'www.tagblatt.ch': {
    ...CHM,
    sourceParams: {
      dbShortcut: 'STG',
      sourceNames: ['St.Galler Tagblatt', 'Schweiz am Wochenende'],
    },
  },
  'www.thurgauerzeitung.ch': {
    ...CHM,
    sourceParams: {
      dbShortcut: 'TGZ',
      sourceNames: ['Thurgauer Zeitung', 'Schweiz am Wochenende'],
    },
  },
  'www.appenzellerzeitung.ch': {
    ...CHM,
    sourceParams: {
      dbShortcut: 'APZT',
      sourceNames: ['Appenzeller Zeitung', 'Schweiz am Wochenende'],
    },
  },
  'www.wilerzeitung.ch': {
    ...CHM,
    sourceParams: {
      dbShortcut: 'WILZ',
      sourceNames: ['Wiler Zeitung', 'Schweiz am Wochenende'],
    },
  },
  'www.toggenburgertagblatt.ch': {
    ...CHM,
    sourceParams: {
      dbShortcut: 'TOTA',
      sourceNames: ['Toggenburger Tagblatt', 'Schweiz am Wochenende'],
    },
    examples: [
      {
        url: 'https://www.toggenburgertagblatt.ch/ostschweiz/toggenburg/luetisburg-bleibt-finanziell-ein-problemfall-im-toggenburg-ld.4282863',
        selectors: {
          query:
            'Bis vor drei Jahren rühmte sich die Brückengemeinde Lütisburg als',
        },
      },
    ],
  },
  'www.aargauerzeitung.ch': {
    ...CHM,
    sourceParams: {
      dbShortcut: 'AGZ',
      sourceNames: ['Aargauer Zeitung', 'Schweiz am Wochenende'],
    },
  },
  'www.luzernerzeitung.ch': {
    ...CHM,
    examples: [
      {
        url: 'https://www.luzernerzeitung.ch/zentralschweiz/kanton-luzern/luzerner-experte-gibt-tipps-trotz-familienstreit-und-geschenkflops-so-wird-weihnachten-wirklich-besinnlich-ld.2709797',
        selectors: {
          query: 'Weihnachten soll perfekt sein Oft ist die Zeit aber mit',
        },
      },
    ],
    sourceParams: {
      dbShortcut: 'NLZ',
      sourceNames: ['Luzerner Zeitung', 'Schweiz am Wochenende'],
    },
  },
  'www.zugerzeitung.ch': {
    ...CHM,
    sourceParams: {
      dbShortcut: 'ZUGP',
      sourceNames: ['Zuger Presse', 'Schweiz am Wochenende'],
    },
  },
  'www.zofingertagblatt.ch': {
    ...CHM,
    sourceParams: {
      dbShortcut: 'ZOTA',
      sourceNames: ['Zofinger Tagblatt', 'Schweiz am Wochenende'],
    },
  },
  // Augsburger Allgemeine: Piano/Tinypass paywall with the marker already
  // in the server-side HTML. Most content is free; the paper prints Mon-Sat
  // only, so weekend articles reach Genios with a delay. Query verified
  // 2026-12-20 via reverse lookup (3/3 round trips, incl. paywalled article).
  'www.augsburger-allgemeine.de': {
    selectors: {
      query: makeQueryFunc('#article-body-paid-content p', false),
      date: 'time@datetime',
      // Beide Elemente sind gemeldet, siehe stefanw/bibbot PR 739 und 755
      paywall: '#piano-inline-paywall, #piano-inline-bottom',
      main: '#article-body-paid-content',
    },
    source: 'genios.de',
    sourceParams: {
      dbShortcut:
        'AAUG,AIAN,DOZG,DOWZ,FRAG,GBZG,ITZG,KBZT,LBTB,MHZG,MSNR,NUZG,NBRS,RSNR,SMAG,WGZG',
      sourceNames: [
        'Augsburger Allgemeine',
        'Aichacher Nachrichten',
        'Donau Zeitung',
        'Donauwörther Zeitung',
        'Friedberger Allgemeine',
        'Günzburger Zeitung',
        'Illertisser Zeitung',
        'Königsbrunner Zeitung',
        'Landsberger Tagblatt',
        'Mindelheimer Zeitung',
        'Mittelschwäbische Nachrichten',
        'Neu-Ulmer Zeitung',
        'Neuburger Rundschau',
        'Rieser Nachrichten',
        'Schwabmünchner Allgemeine',
        'Wertinger Zeitung',
      ],
    },
    examples: [
      {
        url: 'https://www.augsburger-allgemeine.de/augsburg/tourismusmanager-goetz-beck-geht-in-rente-wie-er-augsburg-zur-sehenswuerdigkeit-machte-3-115894156',
        selectors: {
          query:
            'sie wieder die großen Visionen die Götz Beck in knapp 30 Jahren so',
        },
      },
    ],
  },
  'www.mainpost.de': {
    selectors: {
      query: makeQueryFunc('#article-body-paid-content p', false),
      date: 'time@datetime',
      paywall: '#piano-inline-paywall',
      main: '#article-body-paid-content',
    },
    source: 'genios.de',
    sourceParams: {
      dbShortcut: 'MPW,BVH,SWT,VBW,VZS',
      sourceNames: [
        'Main-Post',
        'Bote vom Haßgau',
        'Schweinfurter Tagblatt',
        'Volksblatt Würzburg',
        'Volkszeitung Schweinfurt',
      ],
    },
    examples: [
      {
        url: 'https://www.mainpost.de/franken/wuerzburg-ich-habe-den-schoensten-beruf-der-welt-warum-der-chef-der-uni-kinderklinik-nichts-vom-jammern-haelt-112796335',
        selectors: {
          query:
            'kam sterbend auf seine Station er wurde zu früh und ohne Leberfunktion geboren',
        },
      },
    ],
  },
  'www.falter.at': {
    testSetup: async (page) => {
      await page.locator('#didomi-notice-disagree-button').click()
    },
    examples: [
      {
        url: 'https://www.falter.at/zeitung/20220223/sie-reden-vom-krieg/_27de9dfaf4',
        selectors: {
          query:
            '"Staatsflaggen und wuchtigen Festnetztelefonen sitzt Russlands Präsident Wladimir Putin am Montagabend als er"',
        },
      },
    ],
    selectors: {
      query: makeQueryFunc('article > p'),
      date: 'time',
      paywall:
        'main article section.not-prose:has(a[href*="https://mein.falter.at/falter/sales-funnel-frontend"])',
      main: 'article > p',
    },
    source: 'genios.de',
    sourceParams: {
      dbShortcut: 'FALT',
      sourceNames: ['Falter', 'Falter (APA)'],
    },
  },
  'www.stuttgarter-zeitung.de': {
    testSetup: getConsentCdnSetup({ pageChanges: false }),
    examples: [
      {
        url: 'https://www.stuttgarter-zeitung.de/lokales/leonberg/anschlag-auf-israelladen-in-korntal-muenchingen-hagel-wir-sind-hier-mit-viel-glueck-einer-katastrophe-entkommen-79879298.html',
        selectors: {
          query:
            'Innenminister Hagel „Wir sind hier mit viel Glück einer Katastrophe entkommen“',
        },
      },
    ],
    selectors: {
      query: makeQueryFunc(
        'article h1 span.u-article-header__headline',
        false,
        0,
      ),
      headline: 'article h1 span.u-article-header__headline',
      teaser: 'article section.u-article-header > div.fs-4',
      date: 'article span.u-article-header__time',
      paywall: '.u-paywall',
      main: ['article figure', 'article section.u-article-header'],
    },
    insertAfterMain: true,
    waitOnLoad: 1000,
    source: 'genios.de',
    sourceParams: {
      dbShortcut: 'STZ,STZO,STN,STNO,ESZ,ESZO',
      sourceNames: [
        'Stuttgarter Zeitung',
        'Stuttgarter Zeitung online',
        'Stuttgarter Nachrichten',
        'Stuttgarter Nachrichten online',
        'Eßlinger Zeitung',
        'esslinger-zeitung.de',
      ],
    },
  },
  'www.stuttgarter-nachrichten.de': {
    testSetup: getConsentCdnSetup({ pageChanges: false }),
    examples: [
      {
        url: 'https://www.stuttgarter-nachrichten.de/lokales/stuttgart/weihnachtssingen-auf-der-waldau-dieses-mal-singt-auch-der-g-block-im-gazi-stadion-mit-79880641.html',
        selectors: {
          query: 'Dieses Mal singt auch der G-Block im Gazi-Stadion mit',
        },
      },
    ],
    selectors: {
      query: makeQueryFunc(
        'article h1 span.u-article-header__headline',
        false,
        0,
      ),
      headline: 'article h1 span.u-article-header__headline',
      teaser: 'article section.u-article-header > div.fs-4',
      date: 'article span.u-article-header__time',
      paywall: '.u-paywall',
      main: ['article figure', 'article section.u-article-header'],
    },
    insertAfterMain: true,
    waitOnLoad: 1000,
    source: 'genios.de',
    sourceParams: {
      dbShortcut: 'STZ,STZO,STN,STNO,ESZ,ESZO',
      sourceNames: [
        'Stuttgarter Zeitung',
        'Stuttgarter Zeitung online',
        'Stuttgarter Nachrichten',
        'Stuttgarter Nachrichten online',
        'Eßlinger Zeitung',
        'esslinger-zeitung.de',
      ],
    },
  },
  'www.ostsee-zeitung.de': {
    testSetup: getConsentCdnSetup({ pageChanges: false, framePart: 'cmp-sp' }),
    examples: [
      {
        url: 'https://www.ostsee-zeitung.de/Mecklenburg/Rostock/Zu-gefaehrlich-fuer-Radfahrer-Kommt-Tempo-30-fuer-die-Rostocker-Dethardingstrasse',
        selectors: {
          query:
            '"gerne eine Radfahrer-Stadt Doch für diesen Anspruch gibt es noch zu viele heikle"',
        },
      },
    ],
    selectors: {
      query: makeQueryFunc('.paywalledContent > p'),
      date: 'time',
      paywall: '#piano-lightbox-article-oz',
      main: 'header .paywalledContent',
    },
    waitOnLoad: true,
    start: (root) => {
      const main = root.querySelector(
        'header div[class*="ArticleHeadstyled__ArticleTeaserContainer"]',
      ) as HTMLElement | null
      if (main) {
        main.style.height = 'auto'
        main.style.overflow = 'auto'
      }
      //   const obj = JSON.parse(document.evaluate('//script[@type="application/ld+json" and contains(./text(), "mainEntityOfPage")]', document, null, XPathResult.FIRST_ORDERED_NODE_TYPE, null).singleNodeValue.textContent)
      //   paywall.textContent = obj.articleBody
      //   return true
    },
    mimic: '*[class*="Textstyled__InlineText"]',
    source: 'genios.de',
    sourceParams: {
      dbShortcut: 'OSZ',
      sourceNames: ['Ostsee-Zeitung'],
    },
  },
  'www.stimme.de': {
    testSetup: async (page) => {
      await page.locator('#cmpwrapper').evaluate((node) => {
        const el = node.shadowRoot?.querySelector(
          '#cmpwelcomebtnyes',
        ) as HTMLAnchorElement | null
        el?.click()
      })
    },
    examples: [
      {
        url: 'https://www.stimme.de/regional/region/informationsfreiheit-wenn-in-akten-blaettern-10000-euro-kostet-art-4598515',
        selectors: {
          query:
            '"die Schwarz-Stiftung Wenn in Akten blättern 10.000 Euro kostet"',
        },
      },
    ],
    start: (root) => {
      root.querySelector('.fadeOut')?.remove()
      root.querySelector('#wl-container')?.remove()
      root.querySelector('.paywall-element style')?.remove()
    },
    selectors: {
      // body is server-side truncated behind the Piano paywall (no lead
      // paragraph in the DOM); the headline is the best available query
      query: makeQueryFunc('h1'),
      date: 'time',
      paywall: '.paywall-element',
      main: '.art-text',
    },
    source: 'genios.de',
    sourceParams: {
      dbShortcut: 'HST',
      sourceNames: ['Heilbronner Stimme'],
    },
    waitOnLoad: 5000,
  },
  'kurier.at': {
    ...KURIER,
    examples: [
      {
        url: 'https://kurier.at/chronik/niederoesterreich/baeckerei-koll-expansion/403215275',
        selectors: {
          query:
            'Expansion während andere schließen Bäckerei aus NÖ investiert kräftig',
        },
      },
    ],
  },
  // Leitet seit 2026 auf kurier.at/freizeit um
  'freizeit.at': KURIER,
  'www.diepresse.com': {
    examples: [
      {
        url: 'https://www.diepresse.com/6103269/das-home-office-gesetz-laesst-vieles-im-dunkeln',
        selectors: {
          query:
            '"praxistauglich ist das Home-Office-Gesetz Schon vor einem Jahr wurde darüber heftig diskutiert Anlass"',
        },
      },
    ],
    selectors: {
      query: makeQueryFunc('#article-body p:not(.lead)'),
      date: '.meta__date',
      paywall: '.paywall-container',
      main: '#article-body',
    },
    insertContent: (siteBot, main, content) => {
      siteBot.hideBot()

      const div = document.createElement('div')
      div.innerHTML = content
      div.querySelector('p:first-of-type').classList.add('lead')
      const contentArray = Array.from(div.childNodes)

      main.querySelectorAll('#article-body > p').forEach((p) => p.remove())
      main.prepend(...contentArray)
    },
    source: 'genios.de',
    sourceParams: {
      dbShortcut: 'PRE',
      sourceNames: ['Die Presse - Österreichische Tageszeitung'],
    },
  },
  'www.sn.at': {
    // FIXME: page never finishes loading...
    // testSetup: async (page) => {
    //   await page.getByRole('button', { name: 'Akzeptieren' }).click()
    // },
    // examples: [
    //   {
    //     url: 'https://www.sn.at/salzburg/chronik/nach-toedlichem-unfall-mit-polizeibus-im-lungau-verfahren-gegen-lenker-eingestellt-117530491',
    //     selectors: {
    //       query:
    //         '"nach dem Unfalldrama im Lungau bei dem ein 15-jähriger Mopedlenker getötet wurde ist"',
    //     },
    //   },
    // ],
    selectors: {
      query: makeQueryFunc('.article-body-text'),
      date: '.article-publication-date',
      paywall: '.article-sections__paywall',
      main: '.article-body-text',
    },
    source: 'genios.de',
    sourceParams: {
      dbShortcut: 'SN',
      sourceNames: ['Salzburger Nachrichten', 'Salzburger Nachrichten (APA)'],
    },
  },
  'www.kleinezeitung.at': {
    testSetup: getConsentCdnSetup({
      framePart: 'cmp-consent-tool.privacymanager',
      button: '#save',
    }),
    examples: [
      {
        url: 'https://www.kleinezeitung.at/steiermark/weiz/6100137/Gefaehrlicher-Trend_Uebelkeit-Herzrasen_Nikotinbeutel-machen-bei',
        selectors: {
          query:
            '"aber nicht minder gefährlich Seit zwei Jahren sind sogenannte Nic-Bags im Vormarsch Da"',
        },
      },
    ],
    selectors: {
      query: makeQueryFunc('p.klz-text-article-lead'),
      date: 'time',
      paywall: '#pianoPaywall',
      main: 'section.klz-article-content-type-main',
    },
    source: 'genios.de',
    sourceParams: {
      dbShortcut: 'KLEI',
      sourceNames: ['Kleine Zeitung', 'Kleine Zeitung (APA)'],
    },
  },
  'www.thueringer-allgemeine.de': {
    testSetup: getCmpBoxConsent(),
    examples: [
      {
        url: 'https://www.thueringer-allgemeine.de/sport/kommentar-von-wegen-sportstadt-erfurt-id234487935.html',
        selectors: {
          query: 'Von wegen Sportstadt Erfurt',
        },
      },
    ],
    selectors: {
      // startSlice 1: commentary headlines carry a "Kommentar:" kicker,
      // which should stay out of the query (verified 2026-12-20)
      query: makeQueryFunc('article h2', false, 1),
      date: 'time',
      paywall: '#paywall-container',
      main: '.article-body',
    },
    source: 'genios.de',
    sourceParams: {
      dbShortcut: 'TA',
      sourceNames: ['Thüringer Allgemeine'],
    },
  },
  'www.otz.de': {
    ...FUNKE,
    testSetup: getCmpBoxConsent(),
    examples: [
      {
        url: 'https://www.otz.de/sport/science-city-jena/article411265264/der-beste-verein-in-jena-praktikantin-clara-gibt-einblicke-zum-alltag-bei-science-city.html',
        selectors: {
          query:
            'Der beste Verein in Jena Praktikantin Clara gibt Einblicke zum Alltag bei Science City',
        },
      },
    ],
    sourceParams: {
      dbShortcut: 'OTZ,OTZO',
      sourceNames: ['Ostthüringer Zeitung', 'Ostthüringer Zeitung online'],
    },
  },
  'www.tlz.de': {
    ...FUNKE,
    testSetup: getCmpBoxConsent(),
    examples: [
      {
        url: 'https://www.tlz.de/regionen/jena/keine-panik-wegen-der-waermewende-in-jena-id238772689.html',
        selectors: {
          query: 'Keine Panik wegen der Wärmewende in Jena',
        },
      },
    ],
    sourceParams: {
      dbShortcut: 'TLZ,TLZO',
      sourceNames: [
        'Thüringische Landeszeitung',
        'Thüringische Landeszeitung online',
      ],
    },
  },
  'www.braunschweiger-zeitung.de': {
    ...FUNKE,
    testSetup: getCmpBoxConsent(),
    examples: [
      {
        url: 'https://www.braunschweiger-zeitung.de/kultur/article240042778/Cafe-und-Andenken-das-Braunschweiger-Cafe-Mamio-in-Oelper.html',
        selectors: {
          query: 'Café und Andenken das Braunschweiger Café Mamio in Ölper',
        },
      },
    ],
    sourceParams: {
      dbShortcut: 'BRZE,BRZO',
      sourceNames: ['Braunschweiger Zeitung', 'Braunschweiger Zeitung online'],
    },
  },
  'www.die-glocke.de': {
    examples: [
      {
        url: 'https://www.die-glocke.de/kreis-warendorf/oelde/artikel/mitarbeiter-nehmen-in-oelde-gemeinsam-abschied-vom-marienhospital-1798654203',
        selectors: {
          query:
            '"Der Regen schien am späten Nachmittag nicht enden zu wollen Die Traurigkeit"',
        },
      },
    ],
    selectors: {
      // Die Überschriften weichen vom Druck ab, der Textanfang nicht. Autor,
      // Ort und Kürzel davor gehören nicht in die Suche: "Oelde (gl) - Der …"
      query: (root) => {
        const text = (
          root.querySelector('#paywallContainer .boxOverlay p') as HTMLElement
        )?.innerText
        return text
          ? createQuery(
              text.replace(/^[^]{0,80}?\(\w+\)\s*-\s*/, ''),
              true,
              0,
              12,
              true,
            )
          : ''
      },
      date: '.metaInformation time@datetime',
      paywall: '#paywallContainer .cardPw',
      main: '#paywallContainer',
    },
    // Über Wochenenden und Feiertage erscheint der Druck erst Tage später
    dateRange: [2, 4],
    source: 'genios.de',
    sourceParams: {
      dbShortcut: 'DGL',
      sourceNames: ['Die Glocke'],
    },
  },
  'www.cicero.de': {
    examples: [
      {
        url: 'https://www.cicero.de/wirtschaft/jim-rogers-im-portrat-der-investment-biker',
        selectors: {
          query:
            '"ich nicht mehr leben  Jim Rogers hält inne und nippt an einem Glas"',
        },
      },
    ],
    selectors: {
      // Ohne Datum: Heftartikel erscheinen online bis zu Wochen nach dem Druck
      query: makeQueryFunc(
        '.paywall-text p',
        true,
        START_SLICE,
        END_SLICE,
        true,
      ),
      paywall: '.plenigo-paywall',
      main: '.field-name-field-cc-body',
    },
    source: 'genios.de',
    sourceParams: {
      dbShortcut: 'CICE',
      sourceNames: ['Cicero'],
    },
  },
  // Die Artikel der Vorarlberger Nachrichten stehen seit dem Umzug auf vol.at
  'www.vol.at': {
    examples: [
      {
        url: 'https://www.vol.at/letzter-rundgang-mit-lampe-licht-und-messer/11713730',
        selectors: {
          query: 'Letzter Rundgang mit Lampe Licht und Messer',
        },
      },
    ],
    selectors: {
      query: makeQueryFunc('article h1', false, 0),
      date: 'article time@datetime',
      // Freie Artikel tragen .article-dynamic-paywall und eine leere Schranke
      paywall: 'article:not(.article-dynamic-paywall) .vodl-paywall',
      main: '.paywalled-content',
    },
    waitOnLoad: 2000,
    paragraphStyle: { style: 'margin-bottom: 1em' },
    dateRange: [2, 3],
    mimic: (content) =>
      `<div class="content-block mx-auto max-w-screen-sm">${content}</div>`,
    source: 'genios.de',
    sourceParams: {
      dbShortcut: 'VN',
      sourceNames: ['Vorarlberger Nachrichten'],
    },
  },
  'www.rhein-zeitung.de': {
    examples: [
      {
        url: 'https://www.rhein-zeitung.de/rheinland-pfalz/land-soll-millionen-fuer-jugendherberge-montabaur-zahlen_arid-4180631.html',
        selectors: {
          query:
            '"Millionen Euro soll das marode Rathaus mitten im Zentrum von Montabaur zur zweitgrößten"',
        },
      },
    ],
    selectors: {
      query: makeQueryFunc(
        'article.detail [itemprop="articleBody"]',
        true,
        START_SLICE,
        END_SLICE,
        true,
      ),
      date: 'article.detail time@datetime',
      paywall: '.paywall-delimiter',
      main: 'article.detail [itemprop="articleBody"]',
    },
    dateRange: [3, 5],
    start: (root) => {
      // Diese Klasse lässt den Text durchsichtig auslaufen
      removeClass(root, 'c-paywall-teaser')
    },
    paragraphStyle: { style: 'margin-bottom: 1em' },
    source: 'genios.de',
    sourceParams: {
      dbShortcut: 'RZTG',
      sourceNames: ['Rhein-Zeitung'],
    },
  },
  'www.nw.de': {
    examples: [
      {
        url: 'https://www.nw.de/lokal/bielefeld/brackwede/24496562_Streckensperrung-in-Bielefeld-an-Neujahr-75-Fahrgaeste-mussten-auf-freier-Strecke-aussteigen.html',
        selectors: {
          query:
            '"75 Fahrgäste eines Intercity-Zuges IC 2440 sind am Neujahrsabend 1 Januar aufgrund eines"',
        },
      },
    ],
    selectors: {
      // Der Text beginnt mit dem Ort: "Bielefeld. Rund 75 …"
      query: makeQueryFunc('#absatz1', true, START_SLICE, END_SLICE, true),
      date: '.article-detail-entry-content .nw-text-xs.nw-text-gray-400',
      paywall: '#paywall',
      main: '.article-detail-entry-content > .nw-relative',
    },
    dateRange: [3, 4],
    start: (root, paywall) => {
      if (paywall) {
        paywall.style.display = 'none'
      }
      const main = root.querySelector(
        '.article-detail-entry-content > .nw-relative',
      ) as HTMLElement | null
      if (main) {
        main.style.maxHeight = 'none'
      }
    },
    mimic: '.article-detail-entry-content .nw-leading-relaxed',
    paragraphStyle: { style: 'margin-bottom: 1em' },
    source: 'genios.de',
    sourceParams: {
      dbShortcut: 'NEUW',
      sourceNames: ['Neue Westfälische'],
    },
  },
  'www.suedkurier.de': {
    examples: [
      {
        url: 'https://www.suedkurier.de/kreis-konstanz/das-ist-der-aktuelle-stand-bei-der-innenstadtaufwertung-in-radolfzell-115941265',
        selectors: {
          query:
            '"attraktiver machen Menschen anlocken und damit die Händler unterstützen – dieses Ziel hatte"',
        },
      },
    ],
    selectors: {
      query: makeQueryFunc(
        '#article-body-paid-content > p',
        true,
        START_SLICE,
        END_SLICE,
        true,
      ),
      date: 'article time@datetime',
      // Freie Artikel haben keinen #piano-inline-paywall
      paywall: '#article-body-paid-content #piano-inline-paywall',
      main: '#article-body-paid-content',
    },
    // Manche Artikel stehen schon Tage vorher in der Zeitung
    dateRange: [7, 5],
    paragraphStyle: { selector: '#article-body-paid-content > p' },
    source: 'genios.de',
    sourceParams: {
      dbShortcut: 'SK',
      sourceNames: ['Südkurier'],
    },
  },
  'www.boersen-zeitung.de': {
    examples: [
      {
        url: 'https://www.boersen-zeitung.de/kapitalmaerkte/kfw-will-emissionsvolumen-2027-deutlich-steigern',
        selectors: {
          query: 'KfW will Emissionsvolumen 2027 deutlich steigern',
        },
      },
    ],
    selectors: {
      // Die Schranke ersetzt den ganzen Text, übrig bleibt die Überschrift
      query: makeQueryFunc('.article-header h1', false, 0),
      date: '#publication-date',
      paywall: '.upscore-paywall-placeholder',
      main: '#sprylab_purple_content',
    },
    waitOnLoad: 3000,
    dateRange: [3, 4],
    source: 'genios.de',
    sourceParams: {
      dbShortcut: 'BOEZ',
      sourceNames: ['Börsen-Zeitung'],
    },
  },
  'www.mopo.de': {
    testSetup: consentShadowRoot({}),
    examples: [
      {
        url: 'https://www.mopo.de/hamburg/historisch/makabrer-gehts-nicht-das-steckt-hinter-dem-schaurigen-job-der-hamburger-stadtleichenfrau/4946762',
        selectors: {
          query:
            '"Hamburg im 18 oder frühen 19 Jahrhundert ertrank einem Verbrechen zum Opfer fiel"',
        },
      },
    ],
    selectors: {
      // Davor stehen im selben Bereich noch Ressort und Vorspann
      query: makeQueryFunc('section#main .bodytext > p'),
      date: 'section#main time@datetime',
      // Das leere Element steht auch in freien Artikeln
      paywall: 'body.has-paywall #poool-widget',
      main: 'section#main .bodytext',
    },
    // Die Bezahlschranke setzt die Höhe des Artikeltexts auf null, darin wäre
    // der gefundene Artikel unsichtbar
    insertAfterMain: true,
    insertContent: (siteBot, main, content) => {
      siteBot.hideBot()
      const locked = main.previousElementSibling as HTMLElement
      main.className = locked.className
      locked.style.display = 'none'
      main.innerHTML = content
    },
    waitOnLoad: 1000,
    source: 'genios.de',
    // Die gedruckte Ausgabe erscheint wöchentlich, oft erst nach dem Artikel
    dateRange: [14, 7],
    sourceParams: {
      dbShortcut: 'MOPO',
      sourceNames: ['Hamburger Morgenpost'],
    },
  },
  'www.saechsische.de': {
    testSetup: getConsentCdnSetup({ framePart: 'cmp-sp' }),
    examples: [
      {
        url: 'https://www.saechsische.de/lokales/dresden/ocg-sekte-dresdner-lehrerin-gehoert-zum-fuehrungskreis-W6O37RLLZLV4K3G7WI3DPTAV3E.html',
        selectors: {
          query:
            '"in einer Sekte war teils bekannt Jetzt kommt heraus Die Lehrerin aus Dresden"',
        },
      },
    ],
    selectors: {
      query: makeQueryFunc('.paywalledContent', true),
      headline: 'h2',
      paywall: 'div[data-testid="piano-container"]',
      main: 'div[data-testid="article-teaser-content"]',
    },
    start: (root) => {
      const blur = root.querySelector('.plus-overlay-blur')
      if (blur) {
        blur.remove()
      }
      const paywall = root.querySelector('#piano-inline') as HTMLElement | null
      if (paywall) {
        paywall.style.display = 'none'
      }
    },
    waitOnLoad: true,
    source: 'genios.de',
    sourceParams: {
      dbShortcut: 'SZO,SSDE',
      sourceNames: ['Sächsische Zeitung', 'sächsische.de'],
    },
  },
  'www.freiepresse.de': {
    testSetup: getConsentCdnSetup({ framePart: 'cmp2.freiepresse.de' }),
    examples: [
      {
        url: 'https://www.freiepresse.de/chemnitz/einwohnerversammlungen-in-chemnitz-kuenftig-wieder-vor-ort-artikel13507031',
        selectors: {
          query:
            'wird es künftig wieder Einwohnerversammlungen in den Stadtteilen geben Das hat der neu',
        },
      },
    ],
    selectors: {
      query: makeQueryFunc('.article__shorttext', false),
      headline: '.article__headline',
      paywall: '.upscore-paywall-placeholder, .default-paywall',
      date: ['.article__etag div', '.article__content-wrapper time'],
      main: '#artikel-content',
    },
    waitOnLoad: true,
    dateRange: [8, 5], // search from roughly week before
    source: 'genios.de',
    sourceParams: {
      dbShortcut: 'FEPR',
      sourceNames: ['Freie Presse'],
    },
  },
  'www.haz.de': {
    testSetup: getConsentCdnSetup({ framePart: 'cmp-sp.haz.de' }),
    examples: [
      {
        url: 'https://www.haz.de/der-norden/tour-mit-9-euro-ticket-auf-dem-sofa-bei-hitzacker-ueber-die-elbe-schippern-UO2T7PN7TB73CND54EVFCMYVA4.html',
        selectors: {
          query:
            'dem 9-Euro-Ticket Bei Hitzacker auf dem Sofa über die Elbe schippern',
        },
      },
    ],
    ...RND,
    sourceParams: {
      dbShortcut: 'HAZ',
      sourceNames: ['Hannoversche Allgemeine Zeitung'],
    },
  },
  'www.kn-online.de': {
    ...RND,
    testSetup: getConsentCdnSetup({ framePart: 'cmp-sp.kn-online.de' }),
    examples: [
      {
        url: 'https://www.kn-online.de/lokales/segeberg/toedlicher-unfall-bei-wakendorf-trecker-draengte-weiteren-radfahrer-ab-RNZ5EITKNCPBHLF2VHHPUYMQE4.html',
        selectors: {
          query: 'bei Wakendorf Trecker drängte weiteren Radfahrer ab',
        },
      },
    ],
    sourceParams: {
      dbShortcut: 'KN,SEGZ',
      sourceNames: ['Kieler Nachrichten', 'Segeberger Zeitung'],
    },
  },
  'www.lvz.de': {
    testSetup: getConsentCdnSetup({ framePart: 'cmp-sp.lvz.de' }),
    examples: [
      {
        url: 'https://www.lvz.de/lokales/leipzig/lvb-letzte-xl-strassenbahn-ist-da-tatras-verabschieden-sich-aus-leipzig-KJTZK5LMTYO7SABWWZTM2CT37A.html',
        selectors: {
          query:
            '"LVB-Zentrum Heiterblick ist am Dienstag die letzte XL-Straßenbahn aus Polen angekommen Damit ist"',
        },
      },
    ],
    selectors: {
      query: makeQueryFunc('.paywalledContent > p'),
      date: 'time',
      paywall: '#piano-lightbox-article-lvz',
      main: 'header .paywalledContent',
    },
    waitOnLoad: true,
    start: (root) => {
      const main = root.querySelector(
        'div[class*="ArticleHeadstyled__ArticleTeaserContainer"]',
      ) as HTMLElement | null
      if (main) {
        main.style.height = 'auto'
        main.style.overflow = 'auto'
      }
    },
    insertContent: (siteBot, main, content) => {
      siteBot.hideBot()
      const container = main.querySelector(
        'span[class*="Textstyled__InlineText"]',
      )
      if (container) {
        container.innerHTML = content
      }
      main.parentElement?.childNodes.forEach((node, i) => {
        if (i > 0) {
          node.remove()
        }
      })
    },
    source: 'genios.de',
    sourceParams: {
      dbShortcut: 'LVZ',
      sourceNames: ['Leipziger Volkszeitung'],
    },
  },
  'www.dnn.de': {
    testSetup: getConsentCdnSetup({ framePart: 'cmp-sp.dnn.de' }),
    examples: [
      {
        url: 'https://www.dnn.de/lokales/dresden/laesst-dresden-800-wartehaeuschen-schreddern-FCEJWIVOHYVCWZ7OYHCO42YBVE.html',
        selectors: {
          query:
            '"800 Wartehäuschen bieten in Dresden den Fahrgästen von Bussen und Straßenbahnen Schutz vor"',
        },
      },
    ],
    selectors: {
      query: makeQueryFunc('.paywalledContent > p'),
      paywall: '#piano-lightbox-article-dnn',
      main: 'header .paywalledContent',
    },
    waitOnLoad: true,
    start: (root) => {
      const main = root.querySelector(
        'div[class*="ArticleHeadstyled__ArticleTeaserContainer"]',
      ) as HTMLElement | null
      if (main) {
        main.style.height = 'auto'
        main.style.overflow = 'auto'
      }
    },
    insertContent: (siteBot, main, content) => {
      siteBot.hideBot()
      const elem = main.querySelector(
        'span[class*="Textstyled__InlineText"]',
      ) as HTMLElement | null
      if (elem) {
        elem.innerHTML = content
      }
      main.parentElement?.childNodes.forEach((node, i) => {
        if (i > 0) {
          node.remove()
        }
      })
    },
    source: 'genios.de',
    sourceParams: {
      dbShortcut: 'DNN',
      sourceNames: ['Dresdner Neueste Nachrichten'],
    },
  },
  'www.swp.de': {
    testSetup: getConsentCdnSetup({ framePart: 'cdn.privacy-mgmt.com' }),
    examples: [
      {
        url: 'https://www.swp.de/lokales/ulm/mobilitaet-in-ulm-verkehrswende-in-ulm_-es-ist-noch-viel-luft-nach-oben-65149611.html',
        selectors: {
          query: 'Verkehrswende in Ulm Es ist noch viel Luft nach oben',
        },
      },
    ],
    selectors: {
      query: makeQueryFunc(
        'article h1 span.u-article-header__headline',
        false,
        0,
      ),
      headline: 'article h1 span.u-article-header__headline',
      paywall: '.u-paywall',
      main: 'article figure',
    },
    insertAfterMain: true,
    waitOnLoad: 1000,
    source: 'genios.de',
    sourceParams: {
      dbShortcut: 'SWP',
      sourceNames: ['SÜDWEST PRESSE'],
    },
  },
  'www.ruhrnachrichten.de': {
    testSetup: getCmpBoxConsent(),
    selectors: {
      query: makeQueryFunc('.entry__content > p'),
      headline: 'h1.entry__title',
      date: 'time',
      paywall: '.PremiumContent',
      main: '.entry__content',
    },
    source: 'genios.de',
    sourceParams: {
      dbShortcut: 'RN',
      sourceNames: ['Ruhr Nachrichten'],
    },
  },
  'www.businessinsider.de': {
    testSetup: getConsentCdnSetup({
      pageChanges: false,
      framePart: 'cdn.privacy-mgmt.com',
      button: 'sp_choice_type_11',
    }),
    selectors: {
      query: makeQueryFunc('.piano-article__content > p'),
      headline: 'h2.entry-title',
      date: 'time',
      paywall: '.piano-article__paywall',
      main: '.piano-article__content',
    },
    source: 'genios.de',
    sourceParams: {
      dbShortcut: 'BUIN',
      sourceNames: ['BUSINESS INSIDER DEUTSCHLAND'],
    },
  },
  'www.badische-zeitung.de': {
    selectors: {
      query: makeQueryFunc('.artikelPreview'),
      headline: 'h1',
      date: 'p.article__header__info-area__txt a[href*="/archiv"]',
      paywall: '#articleWall',
      main: '.artikelPreview',
    },
    source: 'genios.de',
    sourceParams: {
      dbShortcut: 'BADZ',
      sourceNames: ['Badische Zeitung'],
    },
  },
  'www.stern.de': {
    testSetup: consentShadowRoot({}),
    examples: [
      {
        url: 'https://www.stern.de/hochzeitsplanung--was-ich-gerne-gewusst-haette--bevor-ich-heirate-35439596.html',
        selectors: {
          query:
            '"mich schon lange vor dem Antrag auf meine Hochzeit gefreut Dann fing ich"',
        },
      },
    ],
    selectors: {
      query: makeQueryFunc([
        '.article__body p.is-initial',
        '.intro.u-richtext',
      ]),
      headline: 'h2 .title__headline',
      date: 'time',
      paywall: '.article__body .paid-barrier',
      main: '.article__body',
    },
    dateRange: [50, 2],
    source: 'genios.de',
    sourceParams: {
      dbShortcut: 'STER,STGL,GEO,GEOS,GEOW,GESP,GEOE,CAPI',
      sourceNames: [
        'Stern',
        'STERN Gesund leben',
        'GEO',
        'GEO Saison',
        'GEO Wissen',
        'GEO Special',
        'GEO SAISON Extra',
        'Capital',
      ],
    },
    mimic: (content) => {
      return content.replace(
        /<p>/g,
        '<p style="margin-block: revert !important;">',
      )
    },
  },
  'www.mittelbayerische.de': {
    testSetup: consentShadowRoot({}),
    examples: [
      {
        url: 'https://www.mittelbayerische.de/lokales/stadt-regensburg/geister-parkhaus-am-regensburger-tech-campus-die-nutzungsquote-steigt-14904402',
        selectors: {
          query:
            '"„vollkommen lächerlichen“ Nutzungsquote machte im Sommer das neue Parkhaus am Regensburger Tech-Campus Schlagzeilen"',
        },
      },
    ],
    selectors: {
      query: makeQueryFunc('.article-detail-entry-content'),
      headline: '.article-detail-headline',
      date: '.date-published',
      paywall: '.paywall-layer',
      main: '.article-detail-entry-content',
    },
    source: 'genios.de',
    sourceParams: {
      dbShortcut: 'MIB',
      sourceNames: ['Mittelbayerische Zeitung'],
    },
  },
  'www.tagblatt.de': {
    selectors: {
      query: makeQueryFunc('h1'),
      headline: 'h1',
      date: '.artikelhead > span',
      main: '.StoryShowBody',
      paywall: '.Paywall',
    },
    source: 'genios.de',
    sourceParams: {
      dbShortcut: 'STT',
      sourceNames: ['Schwäbisches Tagblatt'],
    },
  },
  'www.mz.de': {
    selectors: {
      query: makeQueryFunc('article .fp-paragraph'),
      headline: 'article .fp-article-heading__title',
      date: 'article .fp-article-heading__date',
      main: 'article .fp-article-body',
      paywall: 'article .fp-paywall',
    },
    mimic: (content) => {
      return content.replace(/<p>/g, '<p class="fp-paragraph">')
    },
    source: 'genios.de',
    sourceParams: {
      dbShortcut: 'MZ',
      sourceNames: ['Mitteldeutsche Zeitung'],
    },
  },
  'www.capital.de': {
    selectors: {
      query: makeQueryFunc('.article__body p.text-element'),
      headline: '.title__headline',
      date: 'time',
      main: '.article__body',
      paywall:
        'html:not(.has-paid-access):not(.has-full-access) .title__logo--capital_plus',
    },
    dateRange: [10, 1],
    paragraphStyle: {
      selector: 'p.text-element',
    },
    source: 'genios.de',
    sourceParams: {
      dbShortcut: 'CAPI',
      sourceNames: ['Capital'],
    },
  },
  'www.geo.de': {
    selectors: {
      query: makeQueryFunc('.article__body p.text-element'),
      headline: '.title__headline',
      date: 'time',
      main: '.article__body',
      paywall:
        'html:not(.has-paid-access):not(.has-full-access) .title__logo--geo_plus',
    },
    dateRange: [10, 1],
    paragraphStyle: {
      selector: 'p.text-element',
    },
    source: 'genios.de',
    sourceParams: {
      dbShortcut: 'GEO,GEOS,GEOW,GESP,GEOE',
      sourceNames: [
        'GEO',
        'GEO Saison',
        'GEO Wissen',
        'GEO Special',
        'GEO SAISON Extra',
      ],
    },
  },
  'www.iz.de': {
    selectors: {
      query: makeQueryFunc('.ArticleCopy'),
      headline: '.ArticleHeader_headline',
      date: '.PublishDate_date',
      main: '.ArticleCopy',
      paywall: '.Paywall',
    },
    dateRange: [10, 1],
    source: 'genios.de',
    sourceParams: {
      dbShortcut: 'IMMO',
      sourceNames: ['Immobilien Zeitung'],
    },
  },
  'www.shz.de': {
    selectors: {
      // Die Seite liefert Überschrift und Text nicht mehr mit. Online- und
      // Druckfassung sind oft anders betitelt, die Bildunterschrift bleibt gleich
      query: (node) =>
        makeQueryFunc('article .picture__text', false, 1, 8)(node) ||
        createQuery(getMeta('og:title')(node), false, 0),
      headline: getMeta('og:title'),
      date: getMeta('article:published_time'),
      main: [
        '.content--group__article .content--stage',
        '.content--group__article section',
      ],
      paywall: '.paywall',
    },
    insertAfterMain: true,
    examples: [
      {
        url: 'https://www.shz.de/lokales/eutin-ostholstein/artikel/verein-gibt-auf-und-stellt-buergerbus-ein-trotz-grosser-nachfrage-50536920',
        selectors: {
          query: 'gemeinsam das Aus für den Malenter Bürgerbus',
        },
      },
    ],
    source: 'genios.de',
    sourceParams: {
      dbShortcut:
        'ELNA,PBTB,QBTB,SHTB,UENR,WETB,BSZG,WIZE,SYR,STTB,SCHN,SCHB,OHAN,NRU,NFTB,SHL,IB,HN,HCOU,GF,FTB,ECTB',
      sourceNames: [
        'Elmshorner Nachrichten',
        'Pinneberger Tageblatt',
        'Quickborner Tageblatt',
        'Schenefelder Tageblatt',
        'Uetersener Nachrichten',
        'Wedel-Schulauer Tageblatt',
        'Barmstedter Zeitung',
        'Wilstersche Zeitung',
        'Sylter Rundschau',
        'Stormarner Tageblatt',
        'Schleswiger Nachrichten',
        'Schlei-Bote',
        'Ostholsteiner Anzeiger',
        'Norddeutsche Rundschau',
        'Nordfriesland Tageblatt',
        'Schleswig-Holsteinische Landeszeitung',
        'Der Insel-Bote',
        'Husumer Nachrichten',
        'Holsteinischer Courier',
        'Glückstädter Fortuna',
        'Flensburger Tageblatt',
        'Eckernförder Zeitung',
      ],
    },
  },
  'www.abendzeitung-muenchen.de': {
    examples: [
      {
        url: 'https://www.abendzeitung-muenchen.de/muenchen/essenundtrinken/frueher-szene-bar-jetzt-paulanerwirt-das-ist-der-neue-paechter-am-kapuzinerplatz-art-1109288',
        selectors: {
          query: 'übernimmt das Paulaner Bräuhaus am Kapuzinerplatz Im April',
        },
      },
    ],
    selectors: {
      query: makeQueryFunc('.artdetail_short', false, 2, 10),
      headline: '.artdetail_header h1',
      date: '.artdetail_time time@datetime',
      main: ['.artdetail .image-container', '.artdetail_short'],
      paywall: '.artdetail_paywall',
    },
    insertAfterMain: true,
    source: 'genios.de',
    sourceParams: {
      dbShortcut: 'MUAZ',
      sourceNames: ['Abendzeitung (AZ)'],
    },
  },
  'www.insuedthueringen.de': {
    examples: [
      {
        url: 'https://www.insuedthueringen.de/inhalt.rennsteiglauf-die-neue-pressesprecherin-fuer-den-thueringer-wald.5c429dda-e5cb-4507-b6a4-ea2de0365276.html',
        selectors: {
          query:
            'für das Paradies Julia Heier liebt den Thüringer Wald nicht nur sie schwärmt',
        },
      },
    ],
    selectors: {
      query: makeQueryFunc('.intro-text .content p', false),
      headline: '.article-headline',
      date: '[itemprop="datePublished"]@content',
      main: '#article-container .article-text .content',
      paywall: '.article-plus .paywall-delimiter',
    },
    start: (root) => {
      // Das Abo-Angebot wird erst später nachgeladen
      const style = document.createElement('style')
      style.textContent =
        '.upscore-paywall-placeholder { display: none !important }'
      root.querySelector('.article-plus')?.append(style)
    },
    source: 'genios.de',
    sourceParams: {
      dbShortcut: 'ISTO',
      sourceNames: [
        'Freies Wort',
        'Meininger Tageblatt',
        'Südthüringer Zeitung',
      ],
    },
  },
  'www.aerztezeitung.de': {
    selectors: {
      query: makeQueryFunc('.StoryShowBox p'),
      date: (root) =>
        root
          .querySelector<HTMLMetaElement>("meta[name='date']")
          ?.getAttribute('content') ?? '',
      headline: '.article-heading',
      main: '.StoryShowBox',
      paywall: '.AZLoginModule',
    },
    waitOnLoad: true,
    dateRange: [25, 1],
    source: 'genios.de',
    sourceParams: {
      dbShortcut: 'AEZT',
      sourceNames: ['Ärzte Zeitung'],
    },
  },
  'www.nzz.ch': {
    selectors: {
      // NZZ switched its article template in 2026-12 (verified 2026-12-20
      // against ld.10087289): body paragraphs carry only "articlecomponent"
      // (the separate "text" token is gone), the registration wall lives in
      // #paywall_container inside div.barrier (old .dynamic-regwall is gone)
      // and the headline is a plain h1 inside section[data-nzz-tid="article"]
      // (old .headline__title is gone).
      query: makeQueryFunc('p.articlecomponent'),
      date: 'time',
      headline: 'section[data-nzz-tid="article"] h1',
      main: 'section[data-nzz-tid="article"]',
      paywall: '#paywall_container, .dynamic-regwall',
    },
    waitOnLoad: 1500,
    insertContent: (siteBot, main, content) => {
      siteBot.hideBot()
      // Keep the article header widget (h1, byline, date) and replace
      // everything below it (paywalled body, wall barrier, subscription
      // cards) with the library text, styled like the site's paragraphs.
      const header = main.querySelector(':scope > div[id^="id-doc"]')
      const example = main.querySelector('p.articlecomponent')
      const className = example ? example.className : ''
      let node = header ? header.nextSibling : main.firstChild
      while (node) {
        const next = node.nextSibling
        node.remove()
        node = next
      }
      const container = document.createElement('div')
      container.innerHTML = content
      container.querySelectorAll('p').forEach((p) => {
        if (className) {
          p.className = className
        }
      })
      while (container.firstChild) {
        main.appendChild(container.firstChild)
      }
    },
    examples: [
      {
        url: 'https://www.nzz.ch/wirtschaft/275-prozent-die-ezb-erhoeht-die-leitzinsen-zum-dritten-mal-in-diesem-jahr-ld.10087289',
        selectors: {
          query:
            '"Zentralbank hebt die Leitzinsen zum dritten Mal in diesem Jahr um einen Viertelprozentpunkt"',
        },
      },
    ],
    source: 'genios.de',
    sourceParams: {
      dbShortcut: 'NZZ,NZZS',
      sourceNames: ['Neue Zürcher Zeitung (NZZ)', 'NZZ am Sonntag'],
    },
  },
  'www.nwzonline.de': {
    examples: [
      {
        url: 'https://www.nwzonline.de/oldenburg/kauf-uebernahme-und-erwartungen_a_4,0,3585174512.html',
        selectors: {
          query: 'Die Übernahme – und der Standort Oldenburg',
        },
      },
    ],
    selectors: {
      query: () =>
        document
          .querySelector('meta[property="cleverpush:description"]')
          ?.getAttribute('content') ?? '',
      date: 'time',
      main: '.article-body',
      paywall: '.piano.piano-target',
    },
    waitOnLoad: true,
    source: 'genios.de',
    sourceParams: {
      dbShortcut: 'NOW',
      sourceNames: ['Nordwest-Zeitung'],
    },
  },
  'www.saarbruecker-zeitung.de': {
    selectors: {
      query: makeQueryFunc('div[data-cy="article-content-text"]'),
      date: 'time',
      main: 'div[data-cy="article-content-text"]',
      paywall: '.park-article-reduced-overlay',
    },
    mimic: 'div[data-cy="article-content-text"] p',
    source: 'genios.de',
    sourceParams: {
      dbShortcut: 'SAAR',
      sourceNames: ['Saarbrücker Zeitung'],
    },
    start: () => {
      const fadingEffectClass = 'article-content--reduced'
      ;[...document.getElementsByClassName(fadingEffectClass)].forEach(
        (element) => {
          element.classList.remove(fadingEffectClass)
        },
      )
    },
  },
  'www.idowa.de': {
    selectors: {
      query: (root) => {
        const article = root.querySelector('.copy.paywal') as HTMLElement | null
        if (article) {
          return extractQuery(article)
        }
        return ''
      },
      date: 'time',
      paywall: '.paywall-call-to-action-box',
      main: '.copy.paywal',
    },
    start: (root) => {
      const paywall = root.querySelector(
        '.paywall-call-to-action-box',
      ) as HTMLElement | null
      if (paywall) {
        paywall.style.display = 'none'
      }
    },
    mimic: (content) => {
      return content
    },
    waitOnLoad: true,
    source: 'genios.de',
    sourceParams: {
      dbShortcut: 'LAZ,REGZ,STAG',
      sourceNames: [
        'Landshuter Zeitung',
        'Regensburger Zeitung',
        'Straubinger Tagblatt',
      ],
    },
  },
  'www.aachener-zeitung.de': {
    selectors: {
      query: makeQueryFunc('article h1', false),
      date: 'article time',
      paywall: 'div[data-testid="paywall-position-popover"]',
      main: 'main article section',
    },
    start: (root) => {
      // Entferne alle Klassen, die auf "disable-scroll-popup" enden, von <body>
      const body = document.body
      for (const cls of Array.from(body.classList)) {
        if (/disable-scroll-popup/i.test(cls)) {
          body.classList.remove(cls)
        }
      }
      const paywall = root.querySelector(
        'div[data-testid="paywall-position-popover"]',
      ) as HTMLElement | null
      if (paywall) {
        paywall.style.display = 'none'
      }
      root
        .querySelector('main .paywalled-article')
        ?.classList.remove('paywalled-article')
    },
    waitOnLoad: true,
    source: 'genios.de',
    sourceParams: {
      dbShortcut: 'AAZ',
      sourceNames: ['Aachener Zeitung'],
    },
  },
  'www.nn.de': {
    selectors: {
      query: makeQueryFunc('.headline.headline--h2', false),
      date: '.article__release',
      paywall: '.paywall',
      main: '.article__richtext > div > div',
    },
    waitOnLoad: false,
    dateRange: [30, 5],
    source: 'genios.de',
    sourceParams: {
      dbShortcut: 'NN',
      sourceNames: ['Nürnberger Nachrichten'],
    },
  },
  'www.echo-online.de': {
    examples: [
      {
        url: 'https://www.echo-online.de/lokales/kreis-darmstadt-dieburg/seeheim-jugenheim/jugenheimer-freibad-eroeffnete-vor-95-jahren-4697827',
        selectors: {
          query: 'Jugenheimer Freibad eröffnete vor 95 Jahren',
        },
      },
    ],
    selectors: {
      query: makeQueryFunc('[data-testid="articleHeader-title"]', false, 0),
      date: '.storylineIntro__date time',
      paywall: '.paywall__paywallContainer',
      main: '.storyPage__mainContent',
    },
    mimic: (content) => {
      return `<div style="max-width: 620px; margin: auto;">${content}</div>`
    },
    waitOnLoad: 1000,
    source: 'genios.de',
    sourceParams: {
      dbShortcut: 'DECH',
      sourceNames: ['Darmstädter Echo'],
    },
  },
}

export default sites
