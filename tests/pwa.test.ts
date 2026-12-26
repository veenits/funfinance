import { existsSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const manifest = JSON.parse(readFileSync(new URL('../public/manifest.json', import.meta.url), 'utf8')) as {
  name: string
  display: string
  start_url: string
  icons: { src: string; sizes: string; type: string }[]
}
const serviceWorker = readFileSync(new URL('../public/sw.js', import.meta.url), 'utf8')

describe('item 8 — install manifest', () => {
  it('is named Fun Finance and standalone', () => {
    expect(manifest.name).toBe('Fun Finance')
    expect(manifest.display).toBe('standalone')
  })
  it('starts at "/" with 192 and 512 icons', () => {
    expect(manifest.start_url).toBe('/')
    expect(manifest.icons.map((i) => i.sizes).sort()).toEqual(['192x192', '512x512'])
    for (const icon of manifest.icons) {
      expect(icon.type).toBe('image/png')
      expect(() => readFileSync(new URL(`../public${icon.src}`, import.meta.url))).not.toThrow()
    }
  })
  it('links the manifest from the app HTML', () => {
    const sourceHtml = readFileSync(new URL('../index.html', import.meta.url), 'utf8')
    const html = existsSync(new URL('../dist/index.html', import.meta.url))
      ? readFileSync(new URL('../dist/index.html', import.meta.url), 'utf8')
      : sourceHtml
    expect(sourceHtml).toMatch(/<link rel="manifest" href="\/manifest\.json" \/>/)
    expect(html).toMatch(/<link rel="manifest" href="\/manifest\.json" \/>/)
  })
  it('never caches API requests', () => {
    expect(serviceWorker).toContain("url.pathname.startsWith('/api/')")
  })
})
