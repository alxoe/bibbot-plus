import * as browser from 'webextension-polyfill'

import { storageDefaults } from './const.js'
import {
  getDisabledSites,
  getReportUrl,
  REASONS,
  setSiteDisabled,
  siteName,
} from './disabled_sites.js'
import { setupLibrarySearch } from './library_search.js'
import providers from './providers.js'
import { getNeededOrigins } from './safari.js'
import sites from './sites.js'
import { DisabledReason, StorageItems } from './types.js'
import { checkVersion } from './version.js'

type InputOptions = {
  provider?: HTMLInputElement
  keepStats?: HTMLInputElement
  checkUpdates?: HTMLInputElement
  saveArticle?: HTMLInputElement
  manualTrigger?: HTMLInputElement
}

let currentPermissions: browser.Permissions.AnyPermissions | null = null

function showOptions() {
  const provider = (<HTMLInputElement>document.getElementById('provider')).value
  ;(<HTMLElement[]>[
    ...document.getElementsByClassName('provider-options-container'),
  ]).forEach((el) => {
    el.hidden = true
  })
  document.getElementById(provider + '.options').hidden = null
  document.getElementById('credentials').hidden =
    Object.keys(providers[provider].options).length === 0
  checkPermissions()
}

function getCityInput(provider: string) {
  const option = Object.values(providers[provider].options).find(
    ({ suggestions }) => suggestions,
  )
  return (
    option &&
    <HTMLInputElement>(
      document.getElementById(`${provider}.options.${option.id}`)
    )
  )
}

const librarySearch = setupLibrarySearch(({ provider, city }) => {
  const select = getInputs().provider
  select.value = provider
  const cityInput = getCityInput(provider)
  if (cityInput) {
    cityInput.value = city
  }
  resetSaveButton()
  showSaveStatus('')
  // Blendet die passenden Felder ein und speichert
  select.dispatchEvent(new Event('change'))
})

function showLibrary() {
  const provider = getInputs().provider.value
  librarySearch.show(provider, getCityInput(provider)?.value)
}

function getInputs() {
  const inputs: InputOptions = {}
  ;[
    'provider',
    'keepStats',
    'checkUpdates',
    'saveArticle',
    'manualTrigger',
  ].forEach((id) => {
    inputs[id] = <HTMLInputElement | HTMLSelectElement>(
      document.getElementById(id)
    )
  })
  return inputs
}

function restore() {
  browser.storage.sync.get(storageDefaults).then(function (items) {
    const inputs = getInputs()
    inputs.provider.value = items.provider
    inputs.keepStats.checked = items.keepStats
    inputs.checkUpdates.checked = items.checkUpdates
    inputs.manualTrigger.checked = items.manualTrigger
    inputs.saveArticle.value = items.saveArticle || ''

    if (items.providerOptions) {
      for (const providerKey in providers) {
        const provider = providers[providerKey]
        for (const optionKey in provider.options) {
          const option = provider.options[optionKey]
          const input = <HTMLInputElement>(
            document.getElementById(providerKey + '.options.' + option.id)
          )
          input.value =
            items.providerOptions[providerKey + '.options.' + option.id] || ''
        }
      }
    }
    showOptions()
    showLibrary()

    if (items.installDate === null) {
      // first run
      browser.storage.sync.set({
        installDate: new Date().getTime(),
      })
      document.querySelector('#setup').setAttribute('open', 'true')
    }
  })

  const sortedProviders = []
  for (const providerKey in providers) {
    sortedProviders.push({
      key: providerKey,
      name: providers[providerKey].name,
    })
  }
  sortedProviders.sort((a, b) => a.name.localeCompare(b.name))

  const providerSelect = document.getElementById('provider')
  const providerList = document.getElementById('providers')
  const providerOptions = document.getElementById('provider-options')
  for (const sortedProvider of sortedProviders) {
    const providerKey = sortedProvider.key
    const provider = providers[providerKey]
    const option = document.createElement('option')
    option.value = providerKey
    option.innerText = provider.name
    providerSelect.appendChild(option)

    const listItem = document.createElement('li')
    const listItemA = document.createElement('a')
    listItemA.href = provider.web
    listItemA.innerText = provider.name
    listItem.appendChild(listItemA)
    providerList.appendChild(listItem)

    const optionsContainer = document.createElement('div') as HTMLElement
    optionsContainer.classList.add('provider-options-container')
    optionsContainer.id = providerKey + '.options'
    optionsContainer.hidden = true
    for (const optionKey in provider.options) {
      const option = provider.options[optionKey]

      const label = document.createElement('label')
      label.innerText = option.display
      const input = document.createElement('input')
      input.type = option.type
      input.name = providerKey + '.options.' + option.id
      input.id = providerKey + '.options.' + option.id

      // Die Bibliothek selbst wird über das Suchfeld gesetzt
      label.hidden = input.hidden = !!option.suggestions
      optionsContainer.appendChild(label)
      optionsContainer.appendChild(input)

      if (option.suggestions) {
        const libraryList = document.createElement('ul')
        option.suggestions.forEach(({ city, name }) => {
          const library = document.createElement('li')
          library.innerText = name.includes(city) ? name : `${city}: ${name}`
          libraryList.appendChild(library)
        })
        listItem.appendChild(libraryList)
      }
    }
    providerOptions.appendChild(optionsContainer)
  }

  Array.from(
    document.querySelectorAll(
      'form input:not(#library-search), #provider, #checkUpdates',
    ),
  ).forEach((el) => {
    el.addEventListener('change', () => save())
    // Beim Tippen warten: Der Browser erlaubt nur wenige Schreibvorgänge
    let typing: ReturnType<typeof setTimeout> | undefined
    el.addEventListener('input', () => {
      resetSaveButton()
      showSaveStatus('')
      clearTimeout(typing)
      typing = setTimeout(() => save(), 500)
    })
  })

  window
    .fetch('/manifest.json')
    .then((response) => response.json())
    .then((data) => {
      const domains = data.content_scripts[0].matches.map((url) =>
        url.replace('https://', '').replace('/*', ''),
      )
      const ul = document.getElementById('newssites')
      domains.forEach((domain) => {
        const li = document.createElement('li')
        li.innerText = domain
        ul.appendChild(li)
      })
    })

  checkPermissions()
}

const PERMISSION_HINT =
  'Bitte noch die Berechtigung für die Login-Seite erlauben.'

function showSaveStatus(text: string, error = false) {
  const status = document.getElementById('save-status')
  status.innerText = text
  status.classList.toggle('error', error)
}

// Eingaben speichert BibBot im Hintergrund, erst der Klick bekommt eine Antwort
let confirmTimer: ReturnType<typeof setTimeout> | undefined
function resetSaveButton() {
  clearTimeout(confirmTimer)
  const button = document.getElementById('save-button')
  button.innerText = 'Speichern'
  button.classList.remove('saved')
}

async function confirmSave() {
  const permissionMissing = await checkPermissions()
  const button = document.getElementById('save-button')
  button.innerText = 'Gespeichert ✓'
  button.classList.add('saved')
  clearTimeout(confirmTimer)
  confirmTimer = setTimeout(resetSaveButton, 4000)
  const missing = getMissingFields()
  if (missing.length > 0) {
    showSaveStatus(`Noch leer: ${missing.join(', ')}`, true)
  } else if (permissionMissing) {
    showSaveStatus(PERMISSION_HINT, true)
  } else {
    showSaveStatus('Fertig, du kannst diese Seite jetzt schließen.')
  }
}

function getMissingFields(): string[] {
  const providerKey = getInputs().provider.value
  return Object.values(providers[providerKey].options)
    .filter(
      ({ id }) =>
        !(<HTMLInputElement>(
          document.getElementById(`${providerKey}.options.${id}`)
        )).value.trim(),
    )
    .map(({ display, suggestions }) =>
      suggestions ? 'Bibliothek' : display.replace(/( \(.*\))?:?$/, ''),
    )
}

async function save(): Promise<boolean> {
  const providerOptions = {}
  for (const providerKey in providers) {
    const provider = providers[providerKey]
    for (const optionKey in provider.options) {
      const option = provider.options[optionKey]
      const input = <HTMLInputElement>(
        document.getElementById(providerKey + '.options.' + option.id)
      )
      providerOptions[providerKey + '.options.' + option.id] = input.value
    }
  }
  const inputs = getInputs()
  const provider = inputs.provider.value

  const values: Partial<StorageItems> = {
    keepStats: inputs.keepStats.checked,
    checkUpdates: inputs.checkUpdates.checked,
    provider,
    providerOptions,
    saveArticle: inputs.saveArticle.value,
    manualTrigger: inputs.manualTrigger.checked,
  }
  if (!values.keepStats) {
    values.stats = {}
  }

  // Zuerst anfragen: Firefox erlaubt das nur direkt nach einem Klick
  requestPermissions(getNeededOrigins(providers[provider].permissions)).catch(
    (e) => console.log('Permissions not requested', e),
  )
  try {
    await browser.storage.sync.set(values)
  } catch (e) {
    console.error(e)
    showSaveStatus('Speichern hat nicht geklappt, bitte noch einmal.', true)
    return false
  }
  return true
}

async function getPermissions(
  refresh = false,
): Promise<browser.Permissions.AnyPermissions> {
  if (currentPermissions !== null && !refresh) {
    return Promise.resolve(currentPermissions)
  }
  return browser.permissions.getAll().then((permissions) => {
    currentPermissions = permissions
    return permissions
  })
}

async function checkPermissions(): Promise<boolean> {
  const inputs = getInputs()
  const provider = inputs.provider.value
  const neededPermissions = await getNeededPermissions(
    getNeededOrigins(providers[provider].permissions),
  )
  console.log('Missing permissions', neededPermissions)
  const needed = neededPermissions.length > 0
  if (needed) {
    document.getElementById('refresh-permissions').hidden = null
  } else {
    document.getElementById('refresh-permissions').hidden = true
  }
  return needed
}

async function getNeededPermissions(
  providerPermissions: string[] | undefined,
): Promise<string[]> {
  if (!providerPermissions) {
    return []
  }
  const neededPermissions = []
  const permissions = await getPermissions()
  console.log(providerPermissions, permissions.origins)
  providerPermissions.forEach((p) => {
    if (!permissions.origins.includes(p)) {
      neededPermissions.push(p)
    }
  })
  return neededPermissions
}

async function requestNeededPermissions() {
  const inputs = getInputs()
  const provider = inputs.provider.value
  await requestPermissions(getNeededOrigins(providers[provider].permissions))
}

async function requestPermissions(providerPermissions) {
  if (!providerPermissions) {
    return
  }
  // Schon erteilte Berechtigungen fragt der Browser nicht noch einmal ab
  const granted = await browser.permissions.request({
    origins: providerPermissions,
  })
  console.log('Permissions granted?', granted)
  await getPermissions(true)
  await checkPermissions()
  // Die Antwort auf die Nachfrage des Browsers kommt oft erst lange nach dem
  // Speichern. Dann darf der Hinweis nicht stehen bleiben.
  if (
    granted &&
    document.getElementById('save-status').textContent === PERMISSION_HINT
  ) {
    await confirmSave()
  }
  return granted
}

async function showVersion(force = false) {
  const { current, latest, updateAvailable, failed } = await checkVersion(force)
  document.getElementById('installed-version').innerText = current
  document.getElementById('latest-version').innerText = latest
  document.getElementById('update-notice').hidden = !updateAvailable
  // Gibt es schon eine neue Version, ist Aktualisieren der nächste Schritt
  const updateButton = document.getElementById('update-button')
  updateButton.hidden = !updateAvailable
  updateButton.innerText = `Auf Version ${latest} aktualisieren`
  document.getElementById('check-version').hidden = updateAvailable
  let status = ''
  if (failed) {
    status = 'Die Prüfung bei GitHub hat nicht geklappt.'
  } else if (updateAvailable) {
    status = `Version ${latest} ist verfügbar.`
  } else if (force) {
    status = 'Das ist die neueste Version ✓'
  }
  document.getElementById('version-status').innerText = status
}

document.querySelector('form').addEventListener('submit', (e) => {
  e.preventDefault()
  resetSaveButton()
  showSaveStatus('')
  save().then((saved) => {
    if (saved) {
      return confirmSave()
    }
  })
})

async function showDisabledSites() {
  const disabled = await getDisabledSites()
  const domains = Object.keys(disabled).sort()
  document.getElementById('disabled-empty').hidden = domains.length > 0
  document.getElementById('disabled-sites').replaceChildren(
    ...domains.map((domain) => {
      const name = document.createElement('strong')
      name.textContent = siteName(domain)
      const reason = document.createElement('select')
      reason.setAttribute('aria-label', `Grund für ${siteName(domain)}`)
      Object.entries(REASONS).forEach(([value, label]) =>
        reason.append(
          new Option(label, value, false, disabled[domain] === value),
        ),
      )
      reason.addEventListener('change', () =>
        setSiteDisabled(domain, reason.value as DisabledReason),
      )
      const enable = document.createElement('button')
      enable.type = 'button'
      enable.textContent = 'Wieder einschalten'
      enable.addEventListener('click', () => setSiteDisabled(domain, null))
      const item = document.createElement('li')
      item.append(name, reason, enable)
      if (disabled[domain] === 'problem') {
        const report = document.createElement('a')
        report.href = getReportUrl(domain)
        report.target = '_blank'
        report.rel = 'noopener'
        report.textContent = 'Problem melden'
        item.append(report)
      }
      return item
    }),
  )
  const select = <HTMLSelectElement>document.getElementById('disable-site')
  select.replaceChildren(
    select.options[0],
    ...Object.keys(sites)
      .filter((domain) => !disabled[domain])
      .sort((a, b) => siteName(a).localeCompare(siteName(b)))
      .map((domain) => new Option(siteName(domain), domain)),
  )
  select.value = ''
}

document.getElementById('disable-site').addEventListener('change', (e) => {
  const domain = (<HTMLSelectElement>e.target).value
  if (domain) {
    setSiteDisabled(domain, 'subscription')
  }
})
// Auch das Popup und der Kasten im Artikel ändern die Liste
browser.storage.onChanged.addListener((changes) => {
  if (changes.disabledSites || changes.disabledReasons) {
    showDisabledSites().catch(console.error)
  }
})
showDisabledSites().catch(console.error)

document.getElementById('provider').addEventListener('change', showOptions)
document.addEventListener('DOMContentLoaded', restore)
document.getElementById('version').innerText =
  'v' + browser.runtime.getManifest().version
document
  .getElementById('refresh-permissions-button')
  .addEventListener('click', requestNeededPermissions)
document
  .getElementById('check-version')
  .addEventListener('click', () => showVersion(true))
showVersion().catch(console.error)
