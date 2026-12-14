// Run after VitePress has applied the English and article URL rewrites.
import { access, readdir, readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../docs/', import.meta.url))
const dist = join(root, '.vitepress/dist')
const base = 'https://0xfakespike.github.io/ollupi-docs/'
const prefix = new URL(base).pathname
const errors = new Set()

async function files(dir, ext) {
  return (await readdir(dir, { recursive: true })).filter(f => f.endsWith(ext))
}
const en = new Set(await files(join(root, 'en'), '.md'))
const zh = new Set(await files(join(root, 'zh'), '.md'))
for (const name of new Set([...en, ...zh])) {
  if (!en.has(name) || !zh.has(name)) errors.add('Missing translation: ' + name)
}

// Check the rendered theme so directory rewrites and locale prefixes are covered.
const menus = new Map()
const owner = new Map()
function checkNavigation(route, html) {
  if (!/class="VPDoc[ "]/.test(html)) return
  const tabs = [...html.matchAll(/<a [^>]*class="[^"]*VPNavBarMenuLink active[^"]*"[^>]*href="([^"]+)"/g)]
  if (tabs.length !== 1) return errors.add(route + ': expected one active section')
  const tab = tabs[0][1]
  owner.set(prefix + route, tab)
  const sidebar = html.match(/<nav [^>]*id="VPSidebarNav"[^>]*>([\s\S]*?)<\/nav>/)?.[1]
  if (route === 'benchmarks/' || route === 'zh/benchmarks/') {
    if (sidebar) errors.add(route + ': single report should have no sidebar')
    return
  }
  const items = [...(sidebar ?? '').matchAll(/<a [^>]*href="([^"]+)"/g)].map(m => m[1])
  if (!items.includes(prefix + route) || new Set(items).size !== items.length) {
    errors.add(route + ': missing article or duplicate sidebar entries')
  }
  const menu = menus.get(tab)
  if (menu && menu.join() !== items.join()) errors.add(route + ': sidebar changes within ' + tab)
  menus.set(tab, items)
}

const pages = new Map()
for (const file of await files(dist, '.html')) {
  const html = await readFile(join(dist, file), 'utf8')
  const route = file.replace(/(^|\/)index\.html$/, '$1').replace(/\.html$/, '')
  checkNavigation(route, html)
  const ids = new Set([...html.matchAll(/\sid="([^"]+)"/g)].map(m => m[1]))
  const links = [...html.matchAll(/<a\s[^>]*?href="([^"]+)"/g)].map(m => m[1])
  pages.set(route, { ids, links })
}
if (owner.size !== 2 * (en.size - 1)) errors.add('Expected one section for every article in both languages')
for (const [tab, items] of menus) {
  for (const item of items) {
    if (owner.get(item) !== tab) errors.add(tab + ': cross-section sidebar link ' + item)
  }
}
if (!pages.has('') || !pages.has('zh/')) throw Error('Build both home pages first')
for (const [route, { links }] of pages) {
  for (const href of links) {
    const url = new URL(href, base + route)
    if (!url.href.startsWith(base)) continue
    const dest = decodeURIComponent(url.pathname.slice(prefix.length)).replace(/\.html$/, '')
    if (/\.[a-z0-9]+$/i.test(dest)) {
      if (dest.startsWith('examples/')) {
        await access(join(dist, dest)).catch(() => errors.add(route + ' -> ' + href))
      }
      continue
    }
    const page = pages.get(dest)
    if (!page || (url.hash && !page.ids.has(decodeURIComponent(url.hash.slice(1))))) {
      errors.add(route + ' -> ' + href)
    }
  }
}
if (errors.size) {
  console.error([...errors].join('\n'))
  process.exitCode = 1
} else {
  console.log('Checked ' + pages.size + ' rendered pages and ' + en.size + ' bilingual source pairs')
}
