<script setup lang="ts">
import { computed, nextTick } from 'vue'
import { onContentUpdated, useData, withBase, type DefaultTheme } from 'vitepress'
import Theme from 'vitepress/theme'
import EngineVersion from './EngineVersion.vue'

const { page, theme } = useData<DefaultTheme.Config>()
const section = computed(() => theme.value.nav?.find(
  (item): item is DefaultTheme.NavItemWithLink =>
    'link' in item && !!item.activeMatch && new RegExp(item.activeMatch).test('/' + page.value.relativePath),
))

// A direct link can open a previously collapsed group below the fold.
// Move only the sidebar, leaving document and anchor scrolling to VitePress.
onContentUpdated(async () => {
  await nextTick()
  const rail = document.querySelector('.VPSidebar')
  const active = rail?.querySelector('.VPSidebarItem.is-active')
  if (!rail || !active) return
  const bounds = active.getBoundingClientRect()
  const frame = rail.getBoundingClientRect()
  const top = frame.top + parseFloat(getComputedStyle(rail).paddingTop)
  if (bounds.top < top || bounds.bottom > frame.bottom) {
    rail.scrollTop += bounds.top - (top + frame.bottom - bounds.height) / 2
  }
})
</script>

<template>
  <Theme.Layout>
    <template #nav-bar-content-before>
      <a v-if="section" class="mobile-section" :href="withBase(section.link)">
        {{ section.text }}
      </a>
    </template>
    <template #doc-before><EngineVersion /></template>
  </Theme.Layout>
</template>

<style scoped>
.mobile-section {
  margin-right: auto;
  margin-left: 10px;
  padding-left: 10px;
  border-left: 1px solid var(--vp-c-divider);
  font-size: 13px;
  font-weight: 600;
  color: var(--vp-c-brand-1);
}
@media (min-width: 768px) {
  .mobile-section { display: none; }
}
</style>
