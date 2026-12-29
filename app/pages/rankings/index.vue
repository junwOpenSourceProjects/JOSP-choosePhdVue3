<script setup lang="ts">
import type { PageResult, RankingSource } from '~/types'

const { t } = useI18n()
const localePath = useLocalePath()

useHead({ title: () => t('rankings.title') })

const $api = useApi()
const route = useRoute()
const router = useRouter()

const tabs = computed(() => [
  { label: t('rankings.all'), value: '' },
  { label: t('rankings.comprehensive'), value: '1' },
  { label: t('rankings.regional'), value: '2' },
  { label: t('rankings.subject'), value: '3' },
  { label: t('rankings.trend'), value: '4' },
])

const kindLabel = (kind: number) => {
  if (kind === 1) return t('rankings.comprehensive')
  if (kind === 2) return t('rankings.regional')
  if (kind === 3) return t('rankings.subject')
  if (kind === 4) return t('rankings.trend')
  return t('rankings.other')
}

const layout = ref<'table' | 'card'>('table')
const kind = computed({
  get: () => (route.query.kind as string) || '',
  set: (v) => {
    pageNum.value = 1
    router.push({ query: { ...route.query, kind: v || undefined, page: undefined } })
  },
})

const searchInput = ref((route.query.q as string) || '')
const ownerFilter = ref('')
const pageNum = ref(1)
const pageSize = 16

const { data: allSources, pending, error, refresh } = await useAsyncData<RankingSource[]>(
  'all-ranking-sources',
  async () => {
    const all: RankingSource[] = []
    let p = 1
    const size = 500
    while (true) {
      const res = await $api<PageResult<RankingSource>>('/api/v1/sources', {
        query: { page: p, size },
      })
      all.push(...(res.list || []))
      if (!res.list?.length || all.length >= res.total || p >= 20) break
      p += 1
    }
    return all
  },
  { server: true, default: () => [] },
)

const ownerOptions = computed(() => {
  const orgs = new Set((allSources.value || []).map((s) => s.ownerOrg).filter(Boolean))
  return Array.from(orgs).sort()
})

const filteredSources = computed(() => {
  const q = searchInput.value.trim().toLowerCase()
  return (allSources.value || []).filter((source) => {
    if (kind.value && String(source.kind) !== kind.value) return false
    if (ownerFilter.value && source.ownerOrg !== ownerFilter.value) return false
    if (q) {
      const haystack = `${source.nameZh} ${source.nameEn} ${source.ownerOrg} ${source.slug}`.toLowerCase()
      if (!haystack.includes(q)) return false
    }
    return true
  })
})

const totalPages = computed(() => Math.max(1, Math.ceil(filteredSources.value.length / pageSize)))
const displayPage = computed(() => Math.min(pageNum.value, totalPages.value))
const pagedSources = computed(() => {
  const start = (displayPage.value - 1) * pageSize
  return filteredSources.value.slice(start, start + pageSize)
})

watch([searchInput, ownerFilter], () => { pageNum.value = 1 })

const onSearch = () => {
  router.replace({ query: { ...route.query, q: searchInput.value.trim() || undefined } })
}

const colorForSource = (source: RankingSource): 'coral' | 'magenta' | 'blue' | 'purple' => {
  const key = `${source.slug}-${source.ownerOrg}-${source.nameEn}`.toLowerCase()
  if (key.includes('qs')) return 'coral'
  if (key.includes('the') || key.includes('times')) return 'magenta'
  if (key.includes('arwu') || key.includes('shanghai')) return 'blue'
  if (key.includes('usnews') || key.includes('us news')) return 'purple'
  const colors: Array<'coral' | 'magenta' | 'blue' | 'purple'> = ['coral', 'magenta', 'blue', 'purple']
  return colors[Math.abs(source.id) % colors.length] || 'purple'
}

const dotColor = (source: RankingSource) => {
  const map = {
    coral: 'var(--color-brand-coral)',
    magenta: 'var(--color-brand-magenta)',
    blue: 'var(--color-brand-blue)',
    purple: 'var(--color-brand-purple)',
  }
  return map[colorForSource(source)]
}

const sourceDisplay = (source: RankingSource) => {
  const cleanEn = source.nameEn?.trim().includes(' ')
    ? source.nameEn.trim()
    : source.slug.replace(/-/g, ' ')
  return {
    primary: source.nameZh || source.nameEn || '—',
    secondary: source.nameZh ? cleanEn : '',
  }
}

const columns = computed(() => [
  { key: 'nameZh', label: t('rankings.sourceName') },
  { key: 'ownerOrg', label: t('rankings.ownerOrg') },
  { key: 'kind', label: t('rankings.kind'), width: '120px' },
  { key: 'action', label: '', align: 'right' as const, width: '120px' },
])

const onPageUpdate = (value: number) => {
  pageNum.value = value
  window.scrollTo({ top: 180, behavior: 'smooth' })
}
</script>

<template>
  <div class="container-page py-12 md:py-16">
    <AppPageHeader
      :title="$t('rankings.title')"
      :subtitle="$t('rankings.subtitle')"
      :eyebrow="$t('rankings.eyebrow')"
    >
      <template #actions>
        <div class="rounded-full border border-[var(--color-hairline)] bg-[var(--color-surface)] px-4 py-2 text-xs font-medium text-[var(--color-slate)] tabular-nums">
          {{ (allSources || []).length }} SOURCES
        </div>
      </template>
    </AppPageHeader>

    <!-- Filter panel -->
    <div class="mb-8 rounded-[var(--rounded-xl)] border border-[var(--color-hairline)] bg-[var(--color-surface)] p-4 sm:p-5">
      <div class="flex flex-wrap items-center justify-between gap-4">
        <div class="flex flex-wrap gap-2">
          <button
            v-for="tab in tabs"
            :key="tab.value"
            type="button"
            class="pill-tab"
            :class="{ 'pill-tab-active': kind === tab.value }"
            @click="kind = tab.value"
          >
            {{ tab.label }}
          </button>
        </div>

        <div class="segmented-control">
          <button type="button" class="segmented-item" :class="{ 'segmented-item-active': layout === 'table' }" @click="layout = 'table'">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2" /><path d="M3 10h18M9 10v10" /></svg>
            {{ $t('rankings.viewTable') }}
          </button>
          <button type="button" class="segmented-item" :class="{ 'segmented-item-active': layout === 'card' }" @click="layout = 'card'">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="3" width="7" height="7" rx="1.5" /><rect x="3" y="14" width="7" height="7" rx="1.5" /><rect x="14" y="14" width="7" height="7" rx="1.5" /></svg>
            {{ $t('rankings.viewCard') }}
          </button>
        </div>
      </div>

      <div class="mt-4 grid gap-3 border-t border-[var(--color-hairline)] pt-4 md:grid-cols-[minmax(0,1fr)_210px_auto] md:items-center">
        <div class="relative">
          <svg class="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--color-stone)]" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="11" cy="11" r="8" /><path d="m21 21-4.35-4.35" stroke-linecap="round" /></svg>
          <input
            v-model="searchInput"
            type="search"
            class="text-input pl-10 pr-10"
            :placeholder="$t('rankings.searchPlaceholder')"
            @keydown.enter="onSearch"
          >
          <button v-if="searchInput" type="button" class="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--color-stone)] hover:text-[var(--color-ink)]" aria-label="清空搜索" @click="searchInput = ''">×</button>
        </div>

        <select v-model="ownerFilter" class="text-input" :aria-label="$t('rankings.ownerOrg')">
          <option value="">{{ $t('rankings.ownerOrg') }} · {{ $t('rankings.all') }}</option>
          <option v-for="org in ownerOptions" :key="org" :value="org">{{ org }}</option>
        </select>

        <span class="text-xs font-medium text-[var(--color-steel)] tabular-nums">
          {{ $t('rankings.resultCount', { count: filteredSources.length }) }}
        </span>
      </div>
    </div>

    <div v-if="error && !pending" class="card-base py-16 text-center">
      <p class="text-lg font-semibold">{{ $t('rankings.loadErrorTitle') }}</p>
      <p class="mt-2 text-sm text-[var(--color-steel)]">{{ $t('common.errorDesc') }}</p>
      <AppButton variant="primary" class="mt-6" @click="refresh()">{{ $t('common.retry') }}</AppButton>
    </div>

    <div v-else-if="pending" class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <div v-for="i in 8" :key="i" class="card-base h-40 animate-pulse" />
    </div>

    <div v-else-if="!pagedSources.length" class="card-feature py-20 text-center">
      <p class="text-lg font-semibold text-[var(--color-ink)]">{{ $t('rankings.noData') }}</p>
      <p class="mt-2 text-sm text-[var(--color-steel)]">{{ $t('universities.noResultsHint') }}</p>
      <AppButton v-if="searchInput || ownerFilter || kind" variant="secondary" size="sm" class="mt-5" @click="searchInput = ''; ownerFilter = ''; kind = ''">{{ $t('common.reset') }}</AppButton>
    </div>

    <AppDataTable v-else-if="layout === 'table'" :columns="columns" :rows="pagedSources" min-width="680px">
      <template #nameZh="{ row }">
        <NuxtLink :to="localePath(`/rankings/${row.id}`)" class="flex items-center gap-3 group">
          <span class="h-2.5 w-2.5 shrink-0 rounded-full" :style="{ backgroundColor: dotColor(row) }" />
          <span>
            <span class="block font-medium text-[var(--color-ink)] group-hover:underline">{{ sourceDisplay(row).primary }}</span>
            <span v-if="sourceDisplay(row).secondary" class="mt-0.5 block text-xs font-normal text-[var(--color-stone)]">{{ sourceDisplay(row).secondary }}</span>
          </span>
        </NuxtLink>
      </template>
      <template #ownerOrg="{ row }">
        <span class="text-[var(--color-slate)]">{{ row.ownerOrg || '—' }}</span>
      </template>
      <template #kind="{ row }">
        <AppBadge variant="neutral" :label="kindLabel(row.kind)" />
      </template>
      <template #action="{ row }">
        <NuxtLink :to="localePath(`/rankings/${row.id}`)" class="inline-flex items-center gap-1 text-xs font-semibold text-[var(--color-ink)] hover:underline">
          {{ $t('rankings.openSource') }} →
        </NuxtLink>
      </template>
    </AppDataTable>

    <div v-else class="-mx-5 flex snap-x snap-mandatory gap-5 overflow-x-auto px-5 pb-4 sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 lg:grid-cols-4">
      <AppProductCard
        v-for="source in pagedSources"
        :key="source.id"
        :color="colorForSource(source)"
        :title="sourceDisplay(source).primary"
        :tagline="sourceDisplay(source).secondary || source.ownerOrg"
        :category="kindLabel(source.kind).toUpperCase()"
        :to="localePath(`/rankings/${source.id}`)"
        class="w-[285px] shrink-0 sm:w-auto"
      />
    </div>

    <AppPagination :page="displayPage" :total-pages="totalPages" @update:page="onPageUpdate" />
  </div>
</template>
