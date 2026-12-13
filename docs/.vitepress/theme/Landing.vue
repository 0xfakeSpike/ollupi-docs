<script setup lang="ts">
import { computed, ref } from 'vue'
import { useData, withBase } from 'vitepress'

const { lang } = useData()
const zh = computed(() => lang.value.startsWith('zh'))
const t = (cn: string, en: string) => zh.value ? cn : en
const url = (path: string) => withBase(t('/zh/', '/') + path)
const limited = ref(true)
const results = 'https://github.com/0xfakeSpike/ollupi/blob/6a9c074e127139bbe4fe27f6d122465dda15359d/bench/results/v0.35.19/'
const designs = computed(() => [
  [
    t('调度', 'Scheduling'),
    t('一把模型密钥耗尽配额，为什么会拖住其他用户？', 'How can one API key stall other users?'),
    t('会话等待模型名额时仍占用执行槽位。Ollupi 分别限制会话、在途模型请求和后台工具，再按用户限制可占用的槽位。为重度用户设好上限，其他人仍有机会开始工作。', 'A conversation waiting for a model permit still occupies a slot. Ollupi bounds conversation slots, in-flight model calls and background tools independently. Per-user caps keep one backlog from taking every slot.'),
    'journal/fairness', t('拆解多用户实验', 'Examine the experiment'),
  ],
  [
    t('持久化', 'Persistence'),
    t('一项审批要等三天，进程需要陪它等吗？', 'Should a process wait three days for approval?'),
    t('引擎把每一步追加到会话日志。等待审批、用户输入或子任务报告时，执行槽位交还给池。答复落库后，调度器重新选取就绪会话，重启也走同一条路径。', 'The engine appends each step to a conversation log. Waiting for approval, input or reports releases the slot. Once an answer commits, the scheduler picks up runnable work through the same path it uses after restart.'),
    'engine/persistence', t('查看日志与恢复路径', 'Follow the log'),
  ],
  [
    t('执行隔离', 'Isolation'),
    t('哪些工作必须离开共享进程？', 'What belongs outside the shared process?'),
    t('多个用户共享 Agent 循环。文件与命令交给执行环境的沙箱。慢工具可以单独排队，结果回到发起它的轮次。单条命令的 CPU 和内存限制仍需执行环境提供。', 'The agent loop is shared. A sandbox handles files and commands. Eligible slow tools queue separately and report to their originating turn. CPU and memory enforcement belongs to the execution environment.'),
    'journal/slots', t('看慢工具如何影响交互延迟', 'Measure the latency cost'),
  ],
  [
    t('扩展与容错', 'Scale and recovery'),
    t('备用进程接管后，旧进程又醒了呢？', 'What if the old owner wakes up after takeover?'),
    t('路由按用户定位分片。新持有者取得租约，把递增的代次写入分片库。旧进程再提交时，存储层会拒绝过时代次的写入。已经发往外部的操作需要另行核实。', 'Routing maps a user to a shard. The new lease holder records a higher epoch in the shard database. The store rejects stale writes. External actions already in flight still need reconciliation.'),
    'journal/takeover', t('读租约与写入保护的实现', 'Inspect the write fence'),
  ],
])
</script>

<template>
  <main class="landing">
    <section class="lead">
      <div class="pitch">
        <div class="kicker">OLLUPI &nbsp; / &nbsp; GO &nbsp; · &nbsp; MIT</div>
        <h1>{{ t('面向大规模云服务的', 'A cloud runtime for') }}<br>{{ t('Agent 运行时', 'agents at scale') }}</h1>
        <p class="thesis">{{ t('持久化每个会话，让所有用户共享执行池。', 'Durable conversations. A shared execution pool.') }}</p>
        <p>{{ t('Agent 可以等几天，服务器只需在它能继续工作时分配槽位。Ollupi 把调度、模型并发控制和故障恢复放进同一个 Go 运行时，让一组有限的资源承载大量长期会话。', 'An agent can wait days for a decision. It needs a slot only when it can make progress. Ollupi combines scheduling, model concurrency controls and recovery in Go so a bounded pool can serve many long-lived conversations.') }}</p>
        <div class="actions">
          <a :href="url('intro/why')">{{ t('看运行时设计', 'Runtime design') }} →</a>
          <a :href="url('app/experiment')">{{ t('本机跑一次实验', 'Run the lab') }} ↗</a>
        </div>
        <small>{{ t('可嵌入 Go 服务，也可独立部署。实验无需模型密钥。', 'Embed in Go or deploy as a service. No API key for the lab.') }}</small>
      </div>
      <section class="lab">
        <div class="caption">
          <span>{{ t('多用户调度实验', 'MULTI-USER SCHEDULING') }}</span>
          <span>v0.35.19</span>
        </div>
        <h2>{{ t('一个用户维持 1,024 个活跃会话，其他人要等多久？', 'One user keeps 1,024 sessions busy. How long do others wait?') }}</h2>
        <div class="control">
          <span>{{ t('单用户槽位上限', 'Per-user cap') }}</span>
          <div class="switch" role="group" :aria-label="t('切换单用户槽位上限', 'Change per-user slot cap')">
            <button :aria-pressed="!limited" @click="limited = false">512</button>
            <button :aria-pressed="limited" @click="limited = true">64</button>
          </div>
        </div>
        <div aria-live="polite" aria-atomic="true">
          <svg viewBox="0 0 544 136" role="img" :aria-label="t('单用户最多可占用的槽位', 'Maximum slots for one user') + (limited ? ' 64 / 512' : ' 512 / 512')">
            <defs>
              <pattern id="pool" width="17" height="8.5" patternUnits="userSpaceOnUse">
                <rect width="13" height="5.5" rx="1.5" fill="#608479"/>
              </pattern>
              <pattern id="held" width="17" height="8.5" patternUnits="userSpaceOnUse">
                <rect width="13" height="5.5" rx="1.5" fill="#f6c381"/>
              </pattern>
            </defs>
            <rect width="544" height="136" fill="url(#pool)"/>
            <rect :width="limited ? 68 : 544" height="136" fill="url(#held)"/>
          </svg>
          <div class="legend">{{ t('单个用户最多可占', 'One user can hold up to') }} {{ limited ? 64 : 512 }} / 512 {{ t('个槽位', 'slots') }}</div>
          <div class="metrics">
            <div>
              <span>{{ t('其他用户等待中位数', 'Other users · median') }}</span>
              <strong>{{ limited ? '8' : '254.3' }} <em>{{ limited ? 'ms' : 's' }}</em></strong>
            </div>
            <div>
              <span>{{ t('重度用户等待中位数', 'Heavy user · median') }}</span>
              <strong>{{ limited ? '308.3' : '248.0' }} <em>s</em></strong>
            </div>
          </div>
        </div>
        <p>{{ t('单用户上限从 512 调至 64，其他 32 人的等待中位数从 254.3 秒降到 8 毫秒。计时到模拟模型收到首个请求为止。', 'Capping each user at 64 cut the other 32 users’ median wait from 254.3 s to 8 ms. Timing ends at the first request reaching the simulated model.') }}</p>
        <a :href="url('journal/fairness')">{{ t('实验方法与原始数据', 'Method and raw data') }} →</a>
      </section>
    </section>

    <section class="proof">
      <div class="heading">
        <h2>{{ t('一台机器上的三个独立实验', 'Three separate tests on one machine') }}</h2>
        <a :href="url('benchmarks/')">{{ t('查看全部 27 组测量', 'All 27 measurements') }} →</a>
      </div>
      <div class="stats">
        <a :href="results + 'parked.txt'">
          <strong>50,000</strong>
          <b>{{ t('等待用户的会话', 'Conversations waiting for input') }}</b>
          <p>{{ t('进程驻留内存 68.3 MiB，数据库 393.8 MiB。', '68.3 MiB resident memory and 393.8 MiB of database storage.') }}</p>
        </a>
        <a :href="results + 'steady-4096.txt'">
          <strong>4,096</strong>
          <b>{{ t('并发会话', 'Concurrent sessions') }}</b>
          <p>{{ t('单进程每秒完成 94 轮，轮次耗时中位数 40.7 秒。', 'One process completed 94 turns/s. Median turn time was 40.7 s.') }}</p>
        </a>
        <a :href="results + 'crash.txt'">
          <strong>30</strong>
          <b>{{ t('次强制终止进程', 'Forced process exits') }}</b>
          <p>{{ t('700 次工具运行，124 次调用中断，观测到 0 次重复执行。', '700 tool runs, 124 calls cut off, zero duplicate executions observed.') }}</p>
        </a>
      </div>
      <small>{{ t('本页数据来自 v0.35.19，8 核 Apple M1、16 GiB，模拟模型与工具，各工况单次运行。生产容量取决于真实负载和模型配额。', 'All figures use v0.35.19 on an 8-core Apple M1 with 16 GiB, simulated models and tools, one run per configuration. Production capacity depends on workload and provider quotas.') }}</small>
    </section>

    <section class="cases">
      <h2>{{ t('运行时必须解决的四个问题', 'Four problems the runtime has to solve') }}</h2>
      <div v-for="[when, question, body, path, action] of designs" :key="path" class="row">
        <strong>{{ when }}</strong>
        <h3>{{ question }}</h3>
        <div><p>{{ body }}</p><a :href="url(path)">{{ action }} →</a></div>
      </div>
    </section>
    <section class="end">
      <div>
        <h2>{{ t('使用手册', 'Handbook') }}</h2>
        <p>{{ t('先在本机跑一个多用户负载，再选择嵌入 Go 或启动独立服务。Desktop 与 iOS 展示两种应用如何复用同一套会话和审批机制。', 'Run a local workload, embed Ollupi in Go or launch a standalone service. See how Desktop and iOS use the same conversations and approvals.') }}</p>
        <a :href="url('app/')">{{ t('选择上手路径', 'Get started') }} →</a>
      </div>
      <div>
        <h2>{{ t('开发手记', 'Engineering journal') }}</h2>
        <p>{{ t('从调度器到分片接管，沿着提交记录读设计取舍。每篇附回归测试，性能结论可以追到当时的负载和原始输出。', 'Trace decisions from scheduling to shard takeover through commits, regression tests and the original benchmark outputs.') }}</p>
        <a :href="url('journal/')">{{ t('查阅工程记录', 'Explore the journal') }} →</a>
      </div>
    </section>
  </main>
</template>

<style scoped>
.landing { width: min(1160px, 90%); margin: auto; padding: 56px 0 88px; }
.lead, .end { display: grid; grid-template-columns: 1fr 1fr; align-items: center; gap: 6%; }
.kicker { font-size: 13px; letter-spacing: .14em; font-weight: 750; }
.kicker, h1, a, .row strong, .stats strong { color: var(--vp-c-brand-1); }
h1 { font-size: clamp(36px, 4.2vw, 55px); letter-spacing: -.04em; line-height: 1.25; margin: 22px 0; font-weight: 780; }
.pitch p { max-width: 29em; font-size: 17px; }
p { color: var(--vp-c-text-2); line-height: 1.8; text-wrap: pretty; }
.pitch .thesis { font-size: 20px; font-weight: 650; color: var(--vp-c-text-1); margin-bottom: 10px; }
a { display: inline-block; font-size: 15px; font-weight: 650; }
a:hover { text-decoration: underline; text-underline-offset: 5px; }
.actions { display: flex; gap: 26px; align-items: center; margin: 32px 0 14px; }
.actions a:first-child { padding: 12px 22px; border-radius: 9px; background: var(--vp-c-brand-1); color: var(--vp-c-bg); }
.actions a:first-child:hover { background: var(--vp-c-brand-2); text-decoration: none; }
small { color: var(--vp-c-text-3); font-size: 13px; line-height: 1.7; display: block; }
h2 { font-size: 29px; letter-spacing: -.025em; line-height: 1.4; font-weight: 700; }
.lab { padding: 30px 36px; border-radius: 18px; color: #f6f8f5; background: linear-gradient(130deg,#243e38,#142924); }
.lab h2 { font-size: 22px; text-wrap: balance; margin: 14px 0 18px; }
.caption, .control, .heading { display: flex; align-items: center; justify-content: space-between; gap: 10px; }
.caption { font: 12px/1.6 var(--vp-font-family-mono); color: #b1d1c6; letter-spacing: .08em; }
.control { font-size: 14px; }
.switch { padding: 3px; background: #11211d; border-radius: 8px; display: flex; }
button { border-radius: 6px; padding: 4px 16px; font-size: 14px; font-weight: 700; width: 62px; }
button[aria-pressed=true] { background: #d7e6d5; color: #1b382d; }
button:hover { text-decoration: underline; }
button:focus-visible { outline: 2px solid #f6c381; }
svg { display: block; width: 100%; margin: 18px 0 7px; }
.legend { color: #f6c381; font-size: 13px; }
.legend::before { content: ''; display: inline-block; width: 10px; height: 6px; background: currentColor; border-radius: 2px; vertical-align: 2px; margin-right: 8px; }
.metrics { margin: 17px 0 12px; border-top: 1px solid #466057; padding-top: 15px; display: grid; grid-template-columns: 1fr 1fr; gap: 10px; font-size: 13px; }
.metrics strong { display: block; font-size: clamp(30px,3vw,40px); line-height: 1.45; letter-spacing: -.03em; }
.metrics em { font-size: .5em; font-style: normal; }
.lab p, .lab a { color: #bad3ca; font-size: 13px; }
.lab a { color: #f6c381; margin-top: 5px; }
.proof { margin: 62px auto 0; padding: 36px 0; border-block: 1px solid var(--vp-c-divider); }
.stats { display: grid; grid-template-columns: repeat(3,1fr); gap: 5%; margin: 28px 0; }
.stats a:hover { text-decoration: none; }
.stats strong { display: block; font-size: 40px; line-height: 1.4; letter-spacing: -.035em; }
.stats b { display: block; margin: 4px 0; font-size: 17px; }
.stats b::after { content: ' ↗'; font-size: .8em; }
.stats a:hover b { text-decoration: underline; }
.stats p { font-weight: 450; }
.cases { margin: 58px auto 40px; }
.cases h2 { margin-bottom: 26px; }
.row { border-top: 1px solid var(--vp-c-divider); padding: 30px 0; display: grid; grid-template-columns: 14fr 32fr 54fr; gap: 4%; }
.row strong { font-size: 15px; padding-top: 4px; }
.row h3 { font-weight: 650; font-size: 22px; line-height: 1.5; text-wrap: pretty; }
.row a, .end a, .end p { margin-top: 12px; }
.end { border-radius: 20px; padding: 40px; background: var(--vp-c-bg-soft); align-items: start; gap: 8%; }
.end h2 { font-size: 23px; }
@media (max-width: 980px) {
  .lab { padding: 22px; }
  .pitch p { font-size: 16px; }
  .pitch .thesis { font-size: 18px; }
  .actions { gap: 16px; }
}
@media (max-width: 800px) {
  .landing { max-width: 600px; padding: 32px 0; }
  .lead, .end, .row, .stats { grid-template-columns: 1fr; gap: 24px; }
  h1 { margin: 16px 0; font-size: clamp(28px, 8.65vw, 46px); }
  .pitch .thesis { font-size: 16px; }
  .actions { margin: 20px 0 10px; flex-wrap: wrap; }
  .actions a:first-child { padding: 10px 14px; }
  .lab { padding: 20px; }
  .lab h2 { font-size: 19px; }
  .metrics { font-size: 12px; line-height: 1.5; }
  .heading { flex-direction: column; align-items: start; }
  .cases, .proof { margin: 36px auto 16px; }
  .cases h2, .heading h2 { font-size: 23px; }
  .row { gap: 8px; padding: 22px 0; }
  .row h3 { font-size: 20px; }
  .end { padding: 24px; }
}
</style>
