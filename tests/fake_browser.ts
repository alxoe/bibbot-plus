// Muss vor allem anderen geladen werden, was webextension-polyfill einbindet
export const calls: [string, ...unknown[]][] = []
export const loginTab = { active: true }

const api = {
  runtime: {
    id: 'test',
    getBrowserInfo: async () => ({}),
    getManifest: () => ({ version: '1.0' }),
  },
  tabs: {
    get: async (id: number) => ({ id, ...loginTab }),
    update: async (id: number, props: object) =>
      calls.push(['update', id, props]),
    remove: async (id: number) => calls.push(['remove', id]),
  },
}
Object.assign(globalThis, { browser: api, chrome: api })
