<script setup lang="ts">
interface TocItem {
  id: string
  label: string
}

interface Props {
  title: string
  subtitle: string
  category?: string
  date?: string
  toc?: TocItem[]
}

withDefaults(defineProps<Props>(), {
  category: '选校研究',
  date: '2026.06.27',
  toc: () => [],
})

const localePath = useLocalePath()
const route = useRoute()

const related = [
  { to: '/articles/phd-application-guide-2026', title: 'PhD 申请完整指南 2026', tag: '申请策略' },
  { to: '/articles/qs-vs-usnews-which-to-trust', title: 'QS vs US News：如何解读', tag: '榜单方法' },
  { to: '/articles/china-phd-vs-overseas-phd', title: '国内读博 vs 海外读博', tag: '路径选择' },
]
</script>

<template>
  <div class="bg-[var(--color-canvas)] pb-[var(--spacing-section-lg)]">
    <div class="border-b border-[var(--color-hairline-soft)] bg-[var(--color-surface)]">
      <div class="container-page py-12 md:py-16">
        <div class="max-w-4xl">
          <div class="flex flex-wrap items-center gap-2 text-[13px] text-[var(--color-steel)]">
            <NuxtLink :to="localePath('/')" class="hover:text-[var(--color-ink)]">{{ $t('nav.home') }}</NuxtLink>
            <span>/</span>
            <span>{{ category }}</span>
            <span>/</span>
            <span class="text-[var(--color-charcoal)]">阅读指南</span>
          </div>
          <div class="mt-6 flex flex-wrap items-center gap-3 text-xs font-medium text-[var(--color-steel)]">
            <AppBadge variant="beta" :label="category" />
            <span>{{ date }}</span>
            <span>·</span>
            <span>choosePhd Research</span>
          </div>
          <h1 class="mt-4 max-w-3xl text-[32px] font-semibold leading-[1.2] tracking-[-0.025em] text-[var(--color-ink)] md:text-[44px]">
            {{ title }}
          </h1>
          <p class="mt-5 max-w-2xl text-lg leading-relaxed text-[var(--color-steel)]">{{ subtitle }}</p>
        </div>
      </div>
    </div>

    <div class="container-page pt-10 md:pt-14">
      <!-- Mobile related nav -->
      <div class="mb-8 flex gap-2 overflow-x-auto pb-2 lg:hidden">
        <NuxtLink
          v-for="item in related"
          :key="item.to"
          :to="localePath(item.to)"
          class="pill-tab"
          :class="{ 'pill-tab-active': route.path.endsWith(item.to) }"
        >
          {{ item.tag }}
        </NuxtLink>
      </div>

      <div class="grid items-start gap-10 lg:grid-cols-[210px_minmax(0,1fr)] xl:grid-cols-[210px_minmax(0,720px)_180px] xl:justify-between">
        <aside class="sticky top-24 hidden lg:block">
          <p class="mb-3 px-3 text-xs font-semibold uppercase tracking-[0.1em] text-[var(--color-stone)]">选校指南</p>
          <nav class="space-y-1">
            <NuxtLink
              v-for="item in related"
              :key="item.to"
              :to="localePath(item.to)"
              class="sidebar-nav-item"
              :class="{ 'sidebar-nav-item-active': route.path.endsWith(item.to) }"
            >
              <span class="truncate">{{ item.tag }}</span>
              <svg v-if="route.path.endsWith(item.to)" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="m9 18 6-6-6-6" /></svg>
            </NuxtLink>
          </nav>
          <div class="mt-8 border-t border-[var(--color-hairline)] px-3 pt-6">
            <p class="body-sm-medium text-[var(--color-ink)]">把数据用起来</p>
            <p class="mt-2 text-xs leading-5 text-[var(--color-steel)]">用跨榜单排名与院校对比验证你的选校假设。</p>
            <AppButton variant="primary" size="sm" class="mt-4" :to="localePath('/compare')">开始对比 →</AppButton>
          </div>
        </aside>

        <article class="prose-doc min-w-0 rounded-[var(--rounded-xl)] border border-[var(--color-hairline)] bg-[var(--color-canvas)] p-6 sm:p-10">
          <slot />
        </article>

        <aside v-if="toc.length" class="sticky top-24 hidden xl:block">
          <p class="mb-3 text-xs font-semibold uppercase tracking-[0.1em] text-[var(--color-stone)]">本页目录</p>
          <nav class="space-y-1 border-l border-[var(--color-hairline)] pl-4">
            <a v-for="item in toc" :key="item.id" :href="`#${item.id}`" class="block py-1.5 text-[13px] leading-5 text-[var(--color-steel)] hover:text-[var(--color-ink)]">
              {{ item.label }}
            </a>
          </nav>
        </aside>
      </div>
    </div>
  </div>
</template>
