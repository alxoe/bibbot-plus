import {
  test as base,
  chromium,
  type BrowserContext,
  type Page,
} from '@playwright/test'
import { execFileSync } from 'child_process'
import { mkdtempSync, readFileSync, rmSync } from 'fs'
import { createServer } from 'https'
import type { AddressInfo } from 'net'
import { tmpdir } from 'os'
import path from 'path'

export type TestServer = {
  port: number
  respond: (url: URL) => string
}

// Zertifikat nur für diesen Testlauf, der Browser prüft es nicht
const makeCertificate = () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'bibbot-test-'))
  const [key, cert] = ['key.pem', 'cert.pem'].map((f) => path.join(dir, f))
  try {
    execFileSync(
      'openssl',
      `req -x509 -newkey rsa:2048 -nodes -days 2 -subj /CN=localhost -keyout ${key} -out ${cert}`.split(
        ' ',
      ),
      { stdio: 'pipe' },
    )
    return { key: readFileSync(key), cert: readFileSync(cert) }
  } finally {
    rmSync(dir, { recursive: true })
  }
}

export const test = base.extend<{
  server: TestServer | null
  context: BrowserContext
  extensionId: string
}>({
  // Vertritt alle Adressen im Internet. page.route reicht dafür nicht: Tabs,
  // die die Erweiterung öffnet, laden schon, bevor die Umleitung greift.
  // eslint-disable-next-line no-empty-pattern
  server: async ({}, use, testInfo) => {
    if (testInfo.tags.includes('@live')) {
      await use(null)
      return
    }
    const testServer: TestServer = { port: 0, respond: () => '' }
    const server = createServer(makeCertificate(), (request, response) => {
      response.setHeader('Content-Type', 'text/html; charset=utf-8')
      response.end(
        testServer.respond(
          new URL(request.url, `https://${request.headers.host}`),
        ),
      )
    })
    await new Promise<void>((resolve) =>
      server.listen(0, '127.0.0.1', () => resolve()),
    )
    testServer.port = (server.address() as AddressInfo).port
    await use(testServer)
    server.closeAllConnections()
    server.close()
  },
  context: async ({ server }, use) => {
    // Die Erweiterung läuft direkt aus dem Repository, braucht vorher
    // `npm run build`
    const pathToExtension = path.join(__dirname, '..')
    const context = await chromium.launchPersistentContext('', {
      headless: false,
      args: [
        // Nur der neue Headless-Modus lädt Erweiterungen
        ...(process.env.HEADED ? [] : ['--headless=new']),
        `--disable-extensions-except=${pathToExtension}`,
        `--load-extension=${pathToExtension}`,
        ...(server
          ? [
              '--no-proxy-server',
              '--ignore-certificate-errors',
              `--host-resolver-rules=MAP * 127.0.0.1:${server.port}`,
            ]
          : []),
      ],
    })
    // Nach der Installation öffnen sich die Einstellungen, manchmal erst mitten
    // im Test und im Tab des Tests
    const isOptions = (page: Page) => page.url().includes('/options/')
    await expect.poll(() => context.pages().some(isOptions)).toBe(true)
    await context.pages().find(isOptions).goto('about:blank')
    await use(context)
    await context.close()
  },
  extensionId: async ({ context }, use) => {
    // for manifest v2:
    // let [background] = context.backgroundPages()
    // if (!background) {
    //   background = await context.waitForEvent('backgroundpage')
    // }

    // for manifest v3:
    let [background] = context.serviceWorkers()
    if (!background) {
      background = await context.waitForEvent('serviceworker')
    }

    const extensionId = background.url().split('/')[2]
    await use(extensionId)
  },
})
export const expect = test.expect
