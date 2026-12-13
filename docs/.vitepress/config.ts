import { mkdir, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { defineConfig, type DefaultTheme, type MarkdownRenderer } from 'vitepress'

const base = '/ollupi-docs/'
const repository = 'https://github.com/0xfakeSpike/ollupi'

// The site is English first: docs/en/ is served at the root and docs/zh/ under
// /zh/, with the same paths. Each sidebar is written once with both titles and
// built per locale.
type Entry = { en: string; zh: string; link: string }
type Group = { en: string; zh: string; items: Entry[] }

const journal: Group[] = [
  {
    en: 'Engineering journal', zh: '开发手记',
    items: [
      { en: 'Work by date', zh: '开发年表与证据', link: 'journal/' },
      { en: 'Per-user limits', zh: '有配额，为什么还会排队？', link: 'journal/fairness' },
      { en: 'Fencing stale writers', zh: '旧进程醒来后还能写吗？', link: 'journal/takeover' },
      { en: 'Ordered delivery', zh: '慢订阅者与单写连接', link: 'journal/ordering' },
      { en: 'A queue for slow tools', zh: '长命令不堵住新会话', link: 'journal/slots' },
      { en: 'Recovering without repeating', zh: '未知结果如何恢复', link: 'journal/recovery' },
      { en: 'Which project owns this?', zh: '先读项目，再分派', link: 'journal/routing' },
      { en: 'A lost reply', zh: '断线后，这条消息发出去了吗？', link: 'journal/submission' },
      { en: 'Keeping fresh input intact', zh: '摘要不能吞掉新附件', link: 'journal/context' },
      { en: 'What to remember', zh: '记忆要经得起复核', link: 'journal/memory' },
    ],
  },
  {
    en: 'Further reading', zh: '深入阅读',
    items: [
      { en: 'Why pool agents?', zh: '为什么要池化 Agent', link: 'intro/why' },
      { en: 'Experiments and data', zh: '实验与原始数据', link: 'benchmarks/' },
      { en: 'Implementation notes', zh: '实现笔记索引', link: 'journal/library' },
      { en: 'Essays', zh: '产品随笔', link: 'articles/' },
      { en: 'Open questions', zh: '后续探索', link: 'roadmap' },
    ],
  },
]
const handbook: Group[] = [
  {
    en: 'Run Ollupi', zh: '运行 Ollupi',
    items: [
      { en: 'Handbook', zh: '手册目录', link: 'app/' },
      { en: 'Multi-user lab', zh: '无密钥跑多用户实验', link: 'app/experiment' },
      { en: 'Embed in Go', zh: '嵌入 Go 服务', link: 'integrate/embed' },
      { en: 'Standalone service', zh: '独立部署', link: 'operate/server' },
      { en: 'Desktop and iOS', zh: '应用案例 · Desktop 与 iOS', link: 'app/clients' },
    ],
  },
  {
    en: 'Try Desktop', zh: '体验 Desktop',
    items: [
      { en: 'Desktop walkthrough', zh: '第一次用 Desktop', link: 'app/desktop' },
      { en: 'Install and connect a model', zh: '安装并选好模型', link: 'app/install' },
      { en: 'Check a delivery promise', zh: '实战 · 核对交付承诺', link: 'app/review' },
      { en: 'Approvals', zh: '什么操作要先问我', link: 'app/permissions' },
    ],
  },
  {
    en: 'Everyday tasks', zh: '日常使用',
    items: [
      { en: 'Workspaces and conversations', zh: '文件在哪，如何接着做', link: 'app/sessions' },
      { en: 'Delegate with Super Agent', zh: '把工作分给几个项目', link: 'app/delegate' },
      { en: 'Schedules and memory', zh: '让它定期复查、记住偏好', link: 'app/automation' },
      { en: 'Files, browser and terminal', zh: '检查文件、浏览器和终端', link: 'app/panels' },
      { en: 'Skills and tools', zh: '技能与外部工具', link: 'app/capabilities' },
    ],
  },
  {
    en: 'Settings and help', zh: '设置与帮助',
    items: [
      { en: 'Where work runs', zh: '关掉窗口后还会工作吗', link: 'intro/overview' },
      { en: 'Settings and backups', zh: '配置和备份', link: 'app/config' },
      { en: 'Troubleshooting', zh: '遇到问题', link: 'app/troubleshooting' },
      { en: 'Task index', zh: '按问题查手册', link: 'reference/features' },
    ],
  },
]
const runtime: Group[] = [
  { en: 'Runtime design', zh: '运行时设计', items: [
    { en: 'Why pool agents?', zh: '为什么要池化 Agent', link: 'intro/why' },
    { en: 'Architecture', zh: '引擎架构', link: 'engine/architecture' },
    { en: 'Execution model', zh: '执行与调度', link: 'engine/execution' },
    { en: 'Persistence', zh: '日志与恢复', link: 'engine/persistence' },
    { en: 'Shards and leases', zh: '分片与租约', link: 'engine/sharding' },
    { en: 'Sandbox', zh: '沙箱边界', link: 'engine/sandbox' },
  ] },
  { en: 'Evaluate', zh: '评估与验证', items: [
    { en: 'Benchmarks', zh: '性能基准', link: 'benchmarks/' },
    { en: 'Sizing', zh: '容量与限流', link: 'integrate/capacity' },
    { en: 'Run the experiment', zh: '亲自跑一次', link: 'app/experiment' },
    { en: 'Engineering journal', zh: '开发手记', link: 'journal/' },
  ] },
]
const sections: Record<string, Group[]> = {
  app: handbook, journal, operate: handbook, benchmarks: runtime,
  integrate: [
    { en: 'Host notes', zh: '宿主与部署笔记', items: [
      { en: 'Handbook', zh: '返回手册', link: 'app/' },
      { en: 'Host', zh: 'Go 宿主', link: 'integrate/embed' },
      { en: 'Extension points', zh: '扩展点', link: 'integrate/extend' },
      { en: 'Configuration', zh: '配置参考', link: 'integrate/config' },
      { en: 'Shards', zh: '多分片部署', link: 'integrate/deploy' },
      { en: 'Capacity', zh: '容量与限流', link: 'integrate/capacity' },
      { en: 'Operations', zh: '运维', link: 'integrate/operations' },
    ] },
  ],
  engine: [
    {
      en: 'Runtime',
      zh: '运行时',
      items: [
        { en: 'Engine architecture', zh: '引擎架构', link: 'engine/architecture' },
        { en: 'Execution model', zh: '执行模型', link: 'engine/execution' },
        { en: 'Persistence and recovery', zh: '持久化与崩溃恢复', link: 'engine/persistence' },
        { en: 'Shards and leases', zh: '分片与租约', link: 'engine/sharding' },
        { en: 'Execution traces', zh: '执行轨迹', link: 'engine/traces' },
      ],
    },
    {
      en: 'What the agent can do',
      zh: 'agent 能力',
      items: [
        { en: 'Context management', zh: '上下文管理', link: 'engine/context' },
        { en: 'Models', zh: '模型接入', link: 'engine/models' },
        { en: 'Tools', zh: '工具系统', link: 'engine/tools' },
        { en: 'Skills and MCP', zh: '技能与 MCP', link: 'engine/skills-mcp' },
        { en: 'Memory', zh: '记忆', link: 'engine/memory' },
        { en: 'Scheduled tasks', zh: '定时任务', link: 'engine/cron' },
        { en: 'Search', zh: '搜索', link: 'engine/search' },
        { en: 'Hub', zh: '中枢', link: 'engine/hub' },
      ],
    },
    {
      en: 'Workspaces and safety',
      zh: '工作区与安全',
      items: [
        { en: 'Security overview', zh: '安全总览', link: 'engine/security' },
        { en: 'Workspaces', zh: '工作区', link: 'engine/workspace' },
        { en: 'Approvals and permissions', zh: '审批与权限', link: 'engine/permissions' },
        { en: 'Sandbox', zh: '沙箱', link: 'engine/sandbox' },
        { en: 'Redaction', zh: '脱敏', link: 'engine/redaction' },
      ],
    },
  ],
  desktop: [
    {
      en: 'Structure',
      zh: '结构',
      items: [
        { en: 'Desktop architecture', zh: '桌面端架构', link: 'desktop/architecture' },
        { en: 'Local runtime', zh: '本机运行时', link: 'desktop/sidecar' },
        { en: 'Main process', zh: '主进程', link: 'desktop/main-process' },
        { en: 'Renderer', zh: '渲染进程', link: 'desktop/renderer' },
        { en: 'Configuration internals', zh: '配置的实现', link: 'desktop/config' },
      ],
    },
    {
      en: 'Features',
      zh: '功能',
      items: [
        { en: 'Side panels', zh: '侧边面板', link: 'desktop/side-panels' },
        { en: 'Built-in browser', zh: '内置浏览器', link: 'desktop/browser' },
      ],
    },

  ],
  articles: [
    {
      en: 'Articles',
      zh: '文章',
      items: [
        { en: 'All articles', zh: '全部文章', link: 'articles/' },
        { en: 'AI Knows You. Who Gets Paid?', zh: '你的用户画像会被谁赚走', link: 'articles/user-profile' },
        { en: 'Head in the Cloud, Hands at Home', zh: '水在青天云在瓶', link: 'articles/head-in-the-cloud' },
      ],
    },
  ],
  intro: runtime, reference: journal,
}

function sidebar(lang: 'en' | 'zh'): DefaultTheme.SidebarMulti {
  const p = lang === 'en' ? '/' : '/zh/'
  const groups = (items: Group[]) => items.map(group => ({
    text: group[lang], items: group.items.map(item => ({ text: item[lang], link: p + item.link })),
  }))
  const result: DefaultTheme.SidebarMulti = {
    [p + 'reference/features']: groups(handbook),
    [p + 'intro/overview']: groups(handbook),
    [p + 'roadmap']: groups(journal),
  }
  for (const [path, list] of Object.entries(sections)) {
    const back = path === 'engine' ? [{ en: 'Design', zh: '设计与测量', items: [runtime[0].items[0], runtime[1].items[0]] }]
      : ['desktop', 'articles'].includes(path)
      ? [{ en: 'Journal', zh: '开发手记', items: [journal[0].items[0], journal[1].items[2]] }]
      : []
    result[p + path + '/'] = groups([...back, ...list])
  }
  return result
}

function nav(lang: 'en' | 'zh'): DefaultTheme.NavItem[] {
  const p = lang === 'en' ? '/' : '/zh/'
  const zh = lang === 'zh'
  return [
    { text: zh ? '运行时设计' : 'Runtime', link: p + 'intro/why', activeMatch: `^${p}(intro/(why|concepts)|engine/)` },
    { text: zh ? '性能基准' : 'Benchmarks', link: p + 'benchmarks/' },
    { text: zh ? '使用手册' : 'Handbook', link: p + 'app/', activeMatch: `^${p}(app/|operate/|intro/overview|reference/features|integrate/)` },
    { text: zh ? '开发手记' : 'Engineering journal', link: p + 'journal/', activeMatch: `^${p}(journal/|desktop/|reference/glossary|articles/|roadmap)` },
  ]
}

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
        nav: nav('en'),
        sidebar: sidebar('en'),
      },
    },
    zh: {
      lang: 'zh-CN',
      label: '简体中文',
      description: '面向大规模云端 Agent 服务的 Go 运行时。会话持久化、执行资源池化、按用户限流与分片恢复。',
      themeConfig: {
        nav: nav('zh'),
        sidebar: sidebar('zh'),
        outline: { label: '本页内容', level: [2, 3] },
        docFooter: { prev: '上一页', next: '下一页' },
        lastUpdated: { text: '最后更新' },
        editLink: {
          pattern: 'https://github.com/0xfakeSpike/ollupi-docs/edit/main/docs/:path',
          text: '修改这一页',
        },
        darkModeSwitchLabel: '外观',
        lightModeSwitchTitle: '切换到浅色',
        darkModeSwitchTitle: '切换到深色',
        sidebarMenuLabel: '目录',
        returnToTopLabel: '回到顶部',
        langMenuLabel: '切换语言',
      },
    },
  },
  themeConfig: {
    logo: { light: '/logo/mark.svg', dark: '/logo/mark.svg', alt: '' },
    socialLinks: [{ icon: 'github', link: repository }],
    footer: { message: 'MIT License' },
    outline: { level: [2, 3] },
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
