<script setup lang="ts">
const localePath = useLocalePath()
const route = useRoute()

const items = [
  { to: '/admin/scrape-audit', label: '反爬虫审计' },
  { to: '/admin/university-tags', label: '标签管理' },
  { to: '/admin/import', label: '数据导入' },
]
</script>

<template>
  <nav aria-label="后台导航" class="mb-7 flex flex-wrap gap-2 rounded-[var(--rounded-xl)] border border-[var(--color-hairline)] bg-[var(--color-surface)] p-2">
    <NuxtLink
      v-for="item in items"
      :key="item.to"
      :to="localePath(item.to)"
      class="rounded-full px-4 py-2 text-xs font-medium transition-colors"
      :class="route.path.startsWith(localePath(item.to))
        ? 'bg-[var(--color-primary)] text-white'
        : 'bg-white text-[var(--color-steel)] hover:text-[var(--color-ink)]'"
    >
      {{ item.label }}
    </NuxtLink>
  </nav>
</template>
