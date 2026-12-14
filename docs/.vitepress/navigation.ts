import type { DefaultTheme } from 'vitepress'

type Label = { en: string; zh: string }
type Article = Label & { link: string }
type Group = Label & { items: Article[]; collapsed?: boolean }
type Section = Label & { paths: string[]; groups: Group[] }

// Public routes can span several source directories. The same section owns the
// top tab, its first article, the local reading order and the mobile label.
const runtime: Group[] = [
  {
    en: 'Overview', zh: '设计概览',
    items: [
      { en: 'Why pool agents?', zh: '为什么要池化 Agent', link: 'intro/why' },
      { en: 'Core concepts', zh: '核心概念', link: 'intro/concepts' },
      { en: 'Engine architecture', zh: '引擎架构', link: 'engine/architecture' },
      { en: 'Glossary', zh: '术语表', link: 'reference/glossary' },
    ],
  },
  {
    en: 'Execution and recovery', zh: '调度与恢复',
    items: [
      { en: 'Execution model', zh: '执行模型', link: 'engine/execution' },
      { en: 'Persistence and recovery', zh: '持久化与崩溃恢复', link: 'engine/persistence' },
      { en: 'Shards and leases', zh: '分片与租约', link: 'engine/sharding' },
      { en: 'Execution traces', zh: '执行轨迹', link: 'engine/traces' },
    ],
  },
  {
    en: 'Models and context', zh: '模型与上下文',
    items: [
      { en: 'Model connections', zh: '模型接入', link: 'engine/models' },
      { en: 'Context management', zh: '上下文管理', link: 'engine/context' },
      { en: 'Memory', zh: '记忆', link: 'engine/memory' },
      { en: 'Search', zh: '搜索', link: 'engine/search' },
    ],
  },
  {
    en: 'Tools and tasks', zh: '工具与任务', collapsed: true,
    items: [
      { en: 'Tools', zh: '工具系统', link: 'engine/tools' },
      { en: 'Skills and MCP', zh: '技能与 MCP', link: 'engine/skills-mcp' },
      { en: 'Scheduled tasks', zh: '定时任务', link: 'engine/cron' },
      { en: 'Hub', zh: '中枢', link: 'engine/hub' },
    ],
  },
  {
    en: 'Isolation and permissions', zh: '隔离与权限', collapsed: true,
    items: [
      { en: 'Security overview', zh: '安全总览', link: 'engine/security' },
      { en: 'Workspaces', zh: '工作区', link: 'engine/workspace' },
      { en: 'Approvals and permissions', zh: '审批与权限', link: 'engine/permissions' },
      { en: 'Sandbox', zh: '沙箱', link: 'engine/sandbox' },
      { en: 'Redaction', zh: '脱敏', link: 'engine/redaction' },
    ],
  },
]

const handbook: Group[] = [
  {
    en: 'Get started', zh: '开始使用',
    items: [
      { en: 'Choose a path', zh: '选择上手路径', link: 'app/' },
      { en: 'Multi-user lab', zh: '无密钥跑多用户实验', link: 'app/experiment' },
      { en: 'Desktop and iOS examples', zh: '应用案例 · Desktop 与 iOS', link: 'app/clients' },
    ],
  },
  {
    en: 'Host in Go', zh: '集成到 Go 服务',
    items: [
      { en: 'Embed the engine', zh: '嵌入引擎', link: 'integrate/embed' },
      { en: 'Extension points', zh: '扩展点', link: 'integrate/extend' },
      { en: 'Host configuration', zh: '宿主配置参考', link: 'integrate/config' },
    ],
  },
  {
    en: 'Deployment', zh: '部署与运维',
    items: [
      { en: 'Standalone service', zh: '独立部署', link: 'operate/server' },
      { en: 'Capacity and limits', zh: '容量与限流', link: 'integrate/capacity' },
      { en: 'Deploy shards', zh: '多分片部署', link: 'integrate/deploy' },
      { en: 'Operations', zh: '运维检查', link: 'integrate/operations' },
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
    en: 'Desktop tasks', zh: 'Desktop 日常操作', collapsed: true,
    items: [
      { en: 'Workspaces and conversations', zh: '文件在哪，如何接着做', link: 'app/sessions' },
      { en: 'Delegate with Super Agent', zh: '把工作分给几个项目', link: 'app/delegate' },
      { en: 'Schedules and memory', zh: '让它定期复查、记住偏好', link: 'app/automation' },
      { en: 'Files, browser and terminal', zh: '检查文件、浏览器和终端', link: 'app/panels' },
      { en: 'Skills and tools', zh: '技能与外部工具', link: 'app/capabilities' },
    ],
  },
  {
    en: 'Settings and help', zh: '设置与帮助', collapsed: true,
    items: [
      { en: 'Where work runs', zh: '关掉窗口后还会工作吗', link: 'intro/overview' },
      { en: 'Settings and backups', zh: '配置和备份', link: 'app/config' },
      { en: 'Troubleshooting', zh: '遇到问题', link: 'app/troubleshooting' },
      { en: 'Task index', zh: '按问题查操作', link: 'reference/features' },
    ],
  },
]

const journal: Group[] = [
  {
    en: 'Project history', zh: '项目记录',
    items: [
      { en: 'Timeline', zh: '开发年表', link: 'journal/' },
      { en: 'Implementation notes', zh: '实现笔记索引', link: 'journal/library' },
      { en: 'Open questions', zh: '后续探索', link: 'roadmap' },
    ],
  },
  {
    en: 'Systems engineering', zh: '系统工程',
    items: [
      { en: 'Per-user limits', zh: '有配额，为什么还会排队？', link: 'journal/fairness' },
      { en: 'Fencing stale writers', zh: '旧进程醒来后还能写吗？', link: 'journal/takeover' },
      { en: 'Ordered delivery', zh: '慢订阅者与单写连接', link: 'journal/ordering' },
      { en: 'A queue for slow tools', zh: '长命令不堵住新会话', link: 'journal/slots' },
      { en: 'Recovering without repeating', zh: '未知结果如何恢复', link: 'journal/recovery' },
    ],
  },
  {
    en: 'Agent behavior', zh: '会话与协作',
    items: [
      { en: 'Which project owns this?', zh: '先读项目，再分派', link: 'journal/routing' },
      { en: 'A lost reply', zh: '断线后，消息发出去了吗？', link: 'journal/submission' },
      { en: 'Keeping fresh input intact', zh: '摘要不能吞掉新附件', link: 'journal/context' },
      { en: 'What to remember', zh: '记忆要经得起复核', link: 'journal/memory' },
    ],
  },
  {
    en: 'Essays', zh: '产品随笔', collapsed: true,
    items: [
      { en: 'All essays', zh: '随笔目录', link: 'articles/' },
      { en: 'AI Knows You. Who Gets Paid?', zh: '你的用户画像会被谁赚走', link: 'articles/user-profile' },
      { en: 'Head in the Cloud, Hands at Home', zh: '水在青天云在瓶', link: 'articles/head-in-the-cloud' },
    ],
  },
  {
    en: 'Inside Desktop', zh: 'Desktop 实现笔记', collapsed: true,
    items: [
      { en: 'Desktop architecture', zh: '桌面端架构', link: 'desktop/architecture' },
      { en: 'Local runtime', zh: '本机运行时', link: 'desktop/sidecar' },
      { en: 'Main process', zh: '主进程', link: 'desktop/main-process' },
      { en: 'Renderer', zh: '渲染进程', link: 'desktop/renderer' },
      { en: 'Configuration internals', zh: '配置的实现', link: 'desktop/config' },
      { en: 'Side panels', zh: '侧边面板', link: 'desktop/side-panels' },
      { en: 'Built-in browser', zh: '内置浏览器', link: 'desktop/browser' },
    ],
  },
]

const sections: Section[] = [
  {
    en: 'Runtime', zh: '运行时设计', groups: runtime,
    paths: ['intro/why', 'intro/concepts', 'engine/', 'reference/glossary'],
  },
  // A single report needs only its on-page outline.
  { en: 'Benchmarks', zh: '性能基准', groups: [], paths: ['benchmarks/'] },
  {
    en: 'Handbook', zh: '使用手册', groups: handbook,
    paths: ['app/', 'operate/', 'integrate/', 'intro/overview', 'reference/features'],
  },
  {
    en: 'Journal', zh: '开发手记', groups: journal,
    paths: ['journal/', 'articles/', 'desktop/', 'roadmap'],
  },
]

export function navigation(lang: 'en' | 'zh') {
  const prefix = lang === 'en' ? '/' : '/zh/'
  const nav: DefaultTheme.NavItem[] = []
  const sidebar: DefaultTheme.SidebarMulti = {}
  for (const section of sections) {
    const groups = section.groups.map(group => ({
      text: group[lang],
      collapsed: group.collapsed ?? false,
      items: group.items.map(item => ({ text: item[lang], link: prefix + item.link })),
    }))
    nav.push({
      text: section[lang],
      link: groups[0]?.items[0].link ?? prefix + section.paths[0],
      activeMatch: '^' + prefix + '(?:' + section.paths.join('|') + ')',
    })
    for (const path of section.paths) sidebar[prefix + path] = groups
  }
  return { nav, sidebar }
}
