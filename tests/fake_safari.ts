// Safari gibt es hier nicht. Nachgestellt ist, was Safari laut Quelltext von
// WebKit anders macht: executeScript liefert Fehler im Ergebnis, statt
// abzubrechen (WebExtensionDynamicScriptsCocoa.mm).
export const HOST = 'https://*.genios.de/*'
export const safari = {
  protocol: '',
  allowed: true,
  injections: [] as object[],
}

const api = {
  runtime: {
    id: 'test',
    getURL: () => `${safari.protocol}//test/`,
    getManifest: () => ({ host_permissions: [HOST] }),
  },
  permissions: { contains: async () => safari.allowed },
  scripting: { executeScript: async () => safari.injections },
}
Object.assign(globalThis, { browser: api, chrome: api })
