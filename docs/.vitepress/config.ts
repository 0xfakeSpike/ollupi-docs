import { mkdir, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { defineConfig, type MarkdownRenderer } from 'vitepress'
import { navigation } from './navigation'

const base = '/ollupi-docs/'
const repository = 'https://github.com/0xfakeSpike/ollupi'

// Runs in the build and in the browser, so it must not use anything from this
// module. The default tokenizer splits on spaces and cannot index Chinese.
function tokenize(text: string) {
  const segmenter = new Intl.Segmenter('zh', { granularity: 'word' })
  return Array.from(segmenter.segment(text))
    .filter((part) => part.isWordLike)
    .map((part) => part.segment)
}

function renderMermaidFences(md: MarkdownRenderer) {
  const fence = md.renderer.rules.fence!
  md.renderer.rules.fence = (tokens, index, options, env, self) => {
    const token = tokens[index]
    if (token.info.trim() !== 'mermaid') return fence(tokens, index, options, env, self)
    return `<MermaidDiagram code="${encodeURIComponent(token.content)}" />`
  }
}

export default defineConfig({
  base,
  title: 'Ollupi',
  cleanUrls: true,
  lastUpdated: true,
  sitemap: { hostname: `https://0xfakespike.github.io${base}` },
  head: [['link', { rel: 'icon', href: `${base}logo/favicon.svg` }]],
  // Link previews on X, LinkedIn, Slack and the like. A page can set `image`
  // in its frontmatter to a file in docs/public; it needs a fixed URL, so it
  // lives there rather than beside the page.
  transformHead({ pageData }) {
    const fm = pageData.frontmatter
    const title = fm.title ?? pageData.title
    const description = fm.description ?? pageData.description
    const path = pageData.relativePath.replace(/(^|\/)index\.md$/, '$1').replace(/\.md$/, '')
    const site = `https://0xfakespike.github.io${base}`
    const tags: [string, Record<string, string>][] = [
      ['meta', { property: 'og:type', content: path.includes('articles/') ? 'article' : 'website' }],
      ['meta', { property: 'og:url', content: site + path }],
      ['meta', { property: 'og:title', content: title }],
      ['meta', { name: 'twitter:title', content: title }],
    ]
    if (description) {
      tags.push(['meta', { property: 'og:description', content: description }])
      tags.push(['meta', { name: 'twitter:description', content: description }])
    }
    if (fm.image) {
      const image = site + String(fm.image).replace(/^\//, '')
      tags.push(['meta', { property: 'og:image', content: image }])
      tags.push(['meta', { name: 'twitter:image', content: image }])
    }
    tags.push(['meta', { name: 'twitter:card', content: fm.image ? 'summary_large_image' : 'summary' }])
    return tags
  },
  // Sources are split by language: docs/en/ and docs/zh/, one mirror of the
  // other. English is served at the root, so docs/en/x.md becomes /x.
  // An article is a folder holding index.md and its figures, named
  // <NN>-<slug> so the folders sort by publication order. It is served as
  // /articles/<slug>, without the number and without a trailing slash, so
  // published links keep working.
  rewrites(id) {
    const article = id.match(/^(en|zh)\/articles\/(?:\d+-)?([^/]+)\/index\.md$/)
    if (article) return `${article[1] === 'en' ? '' : 'zh/'}articles/${article[2]}.md`
    return id.startsWith('en/') ? id.slice('en/'.length) : id
  },
  // GitHub Pages serves static files. Retired URLs stay reachable outside search and the sitemap.
  async buildEnd({ outDir }) {
    const archive = 'https://github.com/0xfakeSpike/ollupi-docs/blob/01d8fcbca5cc8c74e03db9e25e1e3f4cd40600d5/docs/'
    for (const lang of ['en', 'zh']) {
      const prefix = lang === 'en' ? '' : 'zh/'
      const redirects: Record<string, string> = {
        'desktop/release': 'https://github.com/0xfakeSpike/ollupi-desktop/blob/main/docs/releases.md',
        'desktop/brand': 'https://github.com/0xfakeSpike/ollupi-desktop/tree/v0.8.52/assets/brand',
        'desktop/design': 'https://github.com/0xfakeSpike/ollupi-desktop/blob/v0.8.52/packages/ui/DESIGN.md',
        'reference/history': archive + lang + '/reference/history.md',
        'reference/decisions': archive + lang + '/reference/decisions.md',
        'benchmarks/plan': base + prefix + 'roadmap#benchmark-plan',
      }
      if (lang === 'zh') redirects['reference/backlog'] = base + 'zh/roadmap#client-plans'
      for (const [route, target] of Object.entries(redirects)) {
        const file = join(outDir, prefix, route + '.html')
        await mkdir(dirname(file), { recursive: true })
        const label = lang === 'zh' ? '查看文档' : 'View documentation'
        await writeFile(file, `<!doctype html><html lang="${lang}"><meta charset="utf-8"><title>${label}</title><link rel="icon" href="${base}logo/favicon.svg"><meta name="robots" content="noindex"><meta http-equiv="refresh" content="0;url=${target}"><a href="${target}">${label}</a></html>\n`)
      }
    }
  },
  locales: {
    root: {
      lang: 'en',
      label: 'English',
      description:
        'A Go runtime for large-scale cloud agent services. Durable conversations, bounded execution pools and shard recovery.',
      themeConfig: {
        ...navigation('en'),
      },
    },
    zh: {
      lang: 'zh-CN',
      label: '简体中文',
      description: '面向大规模云端 Agent 服务的 Go 运行时。会话持久化、执行资源池化、按用户限流与分片恢复。',
      themeConfig: {
        ...navigation('zh'),
        outline: { label: '本页小节', level: [2, 3] },
        docFooter: { prev: '上一页', next: '下一页' },
        lastUpdated: { text: '最后更新' },
        editLink: {
          pattern: 'https://github.com/0xfakeSpike/ollupi-docs/edit/main/docs/:path',
          text: '修改这一页',
        },
        darkModeSwitchLabel: '外观',
        lightModeSwitchTitle: '切换到浅色',
        darkModeSwitchTitle: '切换到深色',
        sidebarMenuLabel: '栏目目录',
        returnToTopLabel: '回到顶部',
        langMenuLabel: '切换语言',
      },
    },
  },
  themeConfig: {
    logo: { light: '/logo/mark.svg', dark: '/logo/mark.svg', alt: '' },
    socialLinks: [{ icon: 'github', link: repository }],
    footer: { message: 'MIT License' },
    sidebarMenuLabel: 'Section menu',
    outline: { label: 'On this page', level: [2, 3] },
    editLink: {
      pattern: 'https://github.com/0xfakeSpike/ollupi-docs/edit/main/docs/:path',
      text: 'Edit this page',
    },
    search: {
      provider: 'local',
      options: {
        miniSearch: {
          options: { tokenize },
          searchOptions: { combineWith: 'AND', prefix: true },
        },
        locales: {
          zh: {
            translations: {
              button: { buttonText: '搜索', buttonAriaLabel: '搜索' },
              modal: {
                noResultsText: '没有结果',
                resetButtonTitle: '清除',
                displayDetails: '显示详情',
                footer: { selectText: '选择', navigateText: '切换', closeText: '关闭' },
              },
            },
          },
        },
      },
    },
  },
  markdown: { config: renderMermaidFences },
  vite: { optimizeDeps: { include: ['mermaid'] } },
})
