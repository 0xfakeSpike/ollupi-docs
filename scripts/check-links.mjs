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

const pages = new Map()
for (const file of await files(dist, '.html')) {
  const html = await readFile(join(dist, file), 'utf8')
  const route = file.replace(/(^|\/)index\.html$/, '$1').replace(/\.html$/, '')
  const ids = new Set([...html.matchAll(/\sid="([^"]+)"/g)].map(m => m[1]))
  const links = [...html.matchAll(/<a\s[^>]*?href="([^"]+)"/g)].map(m => m[1])
  pages.set(route, { ids, links })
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
