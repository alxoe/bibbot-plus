import { StorageItems } from './types.js'

export const LOG_NAME = 'BibBot'
export const PORT_NAME = 'port-from-cs'
export const INIT_MESSAGE = 'init'
export const GOTOTAB_MESSAGE = 'gototab'
export const SUCCESS_MESSAGE = 'success'
export const FAILED_MESSAGE = 'failed'
// Nur im Testmodus: Treffer gefunden, aber nicht geöffnet
export const FOUND_MESSAGE = 'found'
export const ABORT_MESSAGE = 'abort'
export const STATUS_MESSAGE = 'status'
// Hält nur die Verbindung wach, siehe safari.ts
export const KEEP_ALIVE_MESSAGE = 'keepalive'
export const PROJECT_URL = 'https://github.com/alxoe/bibbot-plus'
export const HELP_URL = `${PROJECT_URL}/blob/main/docs/anmeldung.md`
export const COMMUNITY_URL = `${PROJECT_URL}/blob/main/docs/community-test.md`
export const DEFAULT_PROVIDER = 'login.ebibliotheken-hessen.de'

export const storageDefaults: StorageItems = {
  installDate: null,
  provider: DEFAULT_PROVIDER,
  keepStats: true,
  checkUpdates: true,
  stats: {},
  providerOptions: {},
  saveArticle: null,
  disabledSites: [],
  disabledReasons: {},
  manualTrigger: false,
}
