<script setup lang="ts">
// Says which engine release the engine pages were checked against, and whether
// the engine has moved on since. The numbers come from engine.json and from
// drift.json, which scripts/drift.mjs writes at build time.
import { computed } from 'vue'
import { useData } from 'vitepress'
import engine from '../engine.json'

type Drift = { desktopVersion: string; verified: string; latest: string | null; protocolChanged: boolean; commits: string[] }

// drift.json is not committed; without it the page only names its version.
const found = import.meta.glob<Drift>('../drift.json', { eager: true, import: 'default' })
const drift: Drift | undefined = Object.values(found)[0]

const { page } = useData()
const repository = 'https://github.com/0xfakeSpike/ollupi'

const zh = computed(() => page.value.relativePath.startsWith('zh/'))
// The same page in either language.
const file = computed(() => page.value.relativePath.replace(/^zh\//, ''))
const desktop = computed(() => /^(app|desktop)\//.test(file.value))
const shown = computed(() => /^(engine|desktop|integrate|operate)\//.test(file.value) ||
  file.value === 'intro/concepts.md' || (desktop.value && !!drift && drift.desktopVersion !== engine.desktop))
const behind = computed(() => drift?.latest && drift.latest !== engine.version)
const desktopBehind = computed(() => desktop.value && drift?.desktopVersion && drift.desktopVersion !== engine.desktop)
const changed = computed(() => drift?.protocolChanged && file.value.startsWith('integrate/'))
</script>

<template>
  <div v-if="shown" class="engine-version" :class="{ behind: behind || desktopBehind || changed }">
    <template v-if="desktop">
      <a :href="`${repository}-desktop/tree/${engine.desktop}`">Desktop {{ engine.desktop }}</a> ·
    </template>
    <a :href="`${repository}/tree/${engine.version}`">{{ zh ? '引擎' : 'Engine' }} {{ engine.version }}</a>
    <span v-if="desktopBehind"> · {{ zh ? '当前 Desktop' : 'Current Desktop' }} {{ drift?.desktopVersion }}</span>
    <span v-if="behind"> · {{ zh ? '当前引擎' : 'Current engine' }} {{ drift?.latest }}</span>
    <span v-if="changed"> · {{ zh ? '协议已变更，请核对 schema' : 'Protocol changed. Check the schema.' }}</span>
  </div>
</template>

<style scoped>
.engine-version {
  margin-bottom: 24px;
  padding: 8px 12px;
  border-left: 3px solid var(--vp-c-divider);
  font-size: 13px;
  line-height: 1.6;
  color: var(--vp-c-text-2);
}
.engine-version.behind {
  border-left-color: var(--vp-c-warning-1);
  background: var(--vp-c-warning-soft);
  color: var(--vp-c-text-1);
}
</style>
