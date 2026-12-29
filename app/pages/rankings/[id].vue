<script setup lang="ts">
import type { PageResult, RankingEntryVo, RankingSource } from '~/types'

const localePath = useLocalePath()
const { t } = useI18n()
const route = useRoute()
const router = useRouter()
const rankingsStore = useRankingsStore()
const { isRanked, rankValue, colorAt, buildTopBarOption, buildTrendOption } = useRankingChart()

const id = computed(() => Number(route.params.id))
type ViewSize = 20 | 50 | 100

interface DetailBundle {
  source: RankingSource
  years: number[]
  entries: PageResult<RankingEntryVo>
}

const viewSizes: { label: string; value: ViewSize }[] = [
  { label: 'Top 20', value: 20 },
  { label: 'Top 50', value: 50 },
  { label: 'Top 100', value: 100 },
]

const viewSize = computed<ViewSize>({
  get: () => {
    const n = Number(route.query.size)
    return [20, 50, 100].includes(n) ? (n as ViewSize) : 20
  },
  set: (v) => router.push({ query: { ...route.query, size: String(v), page: undefined } }),
})

const page = computed({
  get: () => Number(route.query.page) || 1,
  set: (v) => router.push({ query: { ...route.query, page: v } }),
})

const year = computed({
  get: () => (route.query.year as string) || '',
  set: (v) => router.push({ query: { ...route.query, year: v || undefined, page: undefined } }),
})

const yearsCache = ref<Record<number, number[]>>({})
const activeView = ref<'list' | 'insights'>('list')

const { data: bundle, pending: loading, error: loadError, refresh: refreshAll } = await useAsyncData<DetailBundle>(
  () => `ranking-detail-${id.value}-${year.value}-${page.value}-${viewSize.value}`,
  async () => {
    const cachedYears = yearsCache.value[id.value]
    const [source, years] = await Promise.all([
      rankingsStore.fetchSource(id.value),
      cachedYears ? Promise.resolve(cachedYears) : rankingsStore.fetchSourceYears(id.value),
    ])
    if (!cachedYears) yearsCache.value = { ...yearsCache.value, [id.value]: years || [] }

    const targetYear = year.value === 'all'
      ? ''
      : (year.value || String(years?.[0] || ''))

    const entries = await rankingsStore.fetchEntries(id.value, {
      ...(targetYear ? { year: targetYear } : {}),
      page: page.value,
      size: viewSize.value,
    })
    return { source, years: years || [], entries }
  },
  { server: true, watch: [id, year, page, viewSize] },
)

const source = computed(() => bundle.value?.source || null)
const entries = computed(() => bundle.value?.entries || null)
const totalPages = computed(() => Math.max(1, Math.ceil((entries.value?.total || 0) / viewSize.value)))
const sourceYears = computed(() => bundle.value?.years || [])

const trendLoading = ref(false)
const trendEntries = ref<Record<number, RankingEntryVo[]>>({})
const trendCacheKey = ref('')

const fetchTrendData = async () => {
  if (activeView.value !== 'insights') return
  if (!id.value || !sourceYears.value.length || !entries.value?.list.length) return
  const topIds = entries.value.list.slice(0, 10).map((e) => e.universityId).filter(Boolean)
  if (!topIds.length) return

  const targetYears = [...sourceYears.value].sort((a, b) => b - a).slice(0, 5).sort((a, b) => a - b)
  const cacheKey = `${id.value}:${topIds.join(',')}:${targetYears.join(',')}`
  if (trendCacheKey.value === cacheKey) return
  trendCacheKey.value = cacheKey

  trendLoading.value = true
  try {
    const topIdSet = new Set(topIds)
    const results: Array<{ year: number; list: RankingEntryVo[] }> = []
    for (const y of targetYears) {
      const res = await rankingsStore.fetchEntries(id.value, { year: String(y), page: 1, size: 200 })
      results.push({ year: y, list: (res.list || []).filter((e) => topIdSet.has(e.universityId)) })
    }
    trendEntries.value = Object.fromEntries(results.map((r) => [r.year, r.list]))
  } catch {
    trendEntries.value = {}
  } finally {
    trendLoading.value = false
  }
}

watch([activeView, entries, sourceYears], fetchTrendData)

useHead({ title: () => source.value ? `${source.value.nameZh || source.value.nameEn} · ${t('rankings.detail')}` : t('rankings.detail') })

const isCsr = computed(() => (source.value?.ownerOrg || '').toUpperCase() === 'CSR')

const columns = computed(() => {
  const base: Array<{ key: string; label: string; align?: 'left' | 'center' | 'right'; width?: string }> = [
    { key: 'rankDisplay', label: t('rankings.rankColumn'), align: 'left', width: '96px' },
    { key: 'universityNameZh', label: t('rankings.universityColumn') },
    { key: 'country', label: t('rankings.countryColumn'), width: '120px' },
    { key: 'year', label: t('universityDetail.yearColumn'), align: 'center', width: '88px' },
  ]
  if (isCsr.value) base.push({ key: 'score', label: t('rankings.scoreColumn'), align: 'right', width: '120px' })
  base.push({ key: 'rankDelta', label: t('rankings.rankDeltaColumn'), align: 'right', width: '120px' })
  return base
})

const deltaText = (row: RankingEntryVo | Record<string, unknown>) => {
  const delta = (row as { rankDelta?: unknown }).rankDelta
  if (typeof delta !== 'number' || !delta) return '—'
  return `${delta > 0 ? '+' : ''}${delta}`
}

const chartOption = computed(() => {
  const list = (entries.value?.list || []).filter(isRanked).slice(0, 20)
  if (!list.length) return null
  return buildTopBarOption(
    list.map((r) => r.universityNameZh || r.universityNameEn || '—'),
    list.map((r) => r.rankValue!),
  )
})

const trendOption = computed(() => {
  const topList = (entries.value?.list || []).slice(0, 10).filter(isRanked)
  const years = [...sourceYears.value].sort((a, b) => a - b).slice(-5)
  if (!topList.length || years.length < 2) return null
  const series = topList.map((entry, idx) => ({
    name: entry.universityNameZh || entry.universityNameEn || '—',
    color: colorAt(idx),
    data: years.map((y) => {
      const match = trendEntries.value[y]?.find((e) => e.universityId === entry.universityId && e.subjectId === entry.subjectId)
      return match ? rankValue(match) : null
    }),
  }))
  return buildTrendOption(years, series)
})

const bannerTheme = computed(() => {
  const key = `${source.value?.slug}-${source.value?.ownerOrg}-${source.value?.nameEn}`.toLowerCase()
  if (key.includes('qs')) return 'tone-coral'
  if (key.includes('the') || key.includes('times')) return 'tone-magenta'
  if (key.includes('arwu') || key.includes('shanghai')) return 'tone-blue'
  return 'tone-dark'
})

const sourceCode = computed(() => {
  const key = `${source.value?.slug}-${source.value?.nameEn}-${source.value?.nameZh}`.toLowerCase()
  if (key.includes('qs')) return 'QS'
  if (key.includes('usnews') || key.includes('us news')) return 'USN'
  if (key.includes('arwu')) return 'ARWU'
  if (/\bthe\b|泰晤士/.test(key)) return 'THE'
  return (source.value?.ownerOrg || 'IDX').slice(0, 6).toUpperCase()
})
</script>

<template>
  <div class="container-page py-10 md:py-14">
    <div v-if="loading && !source" class="space-y-4">
      <div class="h-[260px] animate-pulse rounded-[var(--rounded-hero)] bg-[var(--color-surface)]" />
      <div class="h-12 w-2/3 animate-pulse rounded-lg bg-[var(--color-surface)]" />
    </div>

    <div v-else-if="loadError && !source" class="card-base py-20 text-center">
      <h1 class="heading-sm">{{ $t('rankings.loadErrorTitle') }}</h1>
      <p class="mt-2 text-sm text-[var(--color-steel)]">{{ $t('common.errorDesc') }}</p>
      <div class="mt-6 flex justify-center gap-3">
        <AppButton variant="primary" @click="refreshAll()">{{ $t('common.retry') }}</AppButton>
        <AppButton variant="secondary" :to="localePath('/rankings')">{{ $t('rankings.backToList') }}</AppButton>
      </div>
    </div>

    <div v-else-if="!source" class="card-base py-20 text-center text-[var(--color-steel)]">
      {{ $t('rankings.notFound') }}
    </div>

    <template v-else>
      <NuxtLink :to="localePath('/rankings')" class="mb-5 inline-flex items-center gap-1.5 text-xs font-medium text-[var(--color-steel)] hover:text-[var(--color-ink)]">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="m15 18-6-6 6-6" /></svg>
        {{ $t('rankings.backToList') }}
      </NuxtLink>

      <!-- Product identity hero -->
      <section :class="['relative mb-8 overflow-hidden rounded-[var(--rounded-hero)] p-7 text-white md:p-10', bannerTheme]">
        <svg class="pointer-events-none absolute -right-16 -top-20 h-80 w-80 text-white/10" viewBox="0 0 240 240" fill="none" aria-hidden="true">
          <circle cx="120" cy="120" r="110" stroke="currentColor" stroke-width="1.5" />
          <circle cx="120" cy="120" r="82" stroke="currentColor" stroke-width="1.5" />
          <circle cx="120" cy="120" r="54" stroke="currentColor" stroke-width="1.5" />
          <circle cx="120" cy="120" r="26" stroke="currentColor" stroke-width="1.5" />
        </svg>
        <div class="relative flex flex-wrap items-end justify-between gap-8">
          <div class="max-w-3xl">
            <div class="flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.16em] text-white/80">
              <span>{{ source.ownerOrg || 'RANKING' }}</span>
              <span class="h-1 w-1 rounded-full bg-white/60" />
              <span>{{ source.nameEn }}</span>
            </div>
            <h1 class="mt-4 text-[32px] font-semibold leading-[1.2] tracking-[-0.02em] md:text-[44px]">{{ source.nameZh || source.nameEn }}</h1>
            <p v-if="source.nameEn && source.nameEn !== source.nameZh" class="mt-3 text-[15px] text-white/80">{{ source.nameEn }}</p>
          </div>
          <div class="text-right">
            <div class="text-[52px] font-semibold leading-none tracking-[-0.04em] text-white md:text-[64px]">{{ sourceCode }}</div>
            <div class="mt-2 text-xs uppercase tracking-[0.16em] text-white/70">Ranking Index</div>
          </div>
        </div>
      </section>

      <!-- KPI strip -->
      <div class="mb-7 grid grid-cols-3 gap-3 rounded-[var(--rounded-xl)] border border-[var(--color-hairline)] bg-white px-4 py-5 sm:gap-6 sm:px-6">
        <div>
          <div class="text-2xl font-semibold tabular-nums text-[var(--color-ink)] md:text-[32px]">{{ (entries?.total || 0).toLocaleString() }}</div>
          <div class="mt-1 text-xs text-[var(--color-steel)] sm:text-sm">{{ $t('rankings.entriesLabel') }}</div>
        </div>
        <div class="border-l border-[var(--color-hairline)] pl-4 sm:pl-8">
          <div class="text-2xl font-semibold tabular-nums text-[var(--color-ink)] md:text-[32px]">{{ sourceYears.length || '—' }}</div>
          <div class="mt-1 text-xs text-[var(--color-steel)] sm:text-sm">{{ $t('rankings.yearsLabel') }}</div>
        </div>
        <div class="border-l border-[var(--color-hairline)] pl-4 sm:pl-8">
          <div class="text-2xl font-semibold tabular-nums text-[var(--color-ink)] md:text-[32px]">{{ year === 'all' ? $t('rankings.allYears') : (year || sourceYears[0] || '—') }}</div>
          <div class="mt-1 text-xs text-[var(--color-steel)] sm:text-sm">{{ $t('rankings.selectYear') }}</div>
        </div>
      </div>

      <!-- Controls -->
      <div class="mb-6 space-y-4">
        <div class="flex flex-wrap items-center justify-between gap-4">
          <div class="flex max-w-full gap-2 overflow-x-auto pb-1">
            <button type="button" class="pill-tab" :class="{ 'pill-tab-active': year === 'all' }" @click="year = 'all'">{{ $t('rankings.allYears') }}</button>
            <button v-for="y in sourceYears" :key="y" type="button" class="pill-tab" :class="{ 'pill-tab-active': year === String(y) || (!year && y === sourceYears[0]) }" @click="year = String(y)">{{ y }}</button>
          </div>

          <div class="segmented-control">
            <button type="button" class="segmented-item" :class="{ 'segmented-item-active': activeView === 'list' }" @click="activeView = 'list'">
              {{ $t('rankings.viewData') }}
            </button>
            <button type="button" class="segmented-item" :class="{ 'segmented-item-active': activeView === 'insights' }" @click="activeView = 'insights'">
              {{ $t('rankings.viewInsights') }}
            </button>
          </div>
        </div>

        <div v-if="activeView === 'list'" class="flex flex-wrap items-center justify-between gap-3 rounded-[var(--rounded-xl)] bg-[var(--color-surface)] px-4 py-3">
          <span class="text-xs text-[var(--color-steel)]">{{ $t('rankings.rankHeaderNote') }}</span>
          <div class="flex flex-wrap items-center gap-1.5">
            <span class="mr-1 text-xs text-[var(--color-stone)]">{{ $t('rankings.topCount') }}</span>
            <button
              v-for="opt in viewSizes"
              :key="String(opt.value)"
              type="button"
              class="rounded-full px-3 py-1.5 text-xs font-medium transition-colors"
              :class="viewSize === opt.value ? 'bg-[var(--color-primary)] text-white' : 'bg-white text-[var(--color-steel)] hover:text-[var(--color-ink)]'"
              @click="viewSize = opt.value"
            >
              {{ opt.label }}
            </button>
          </div>
        </div>
      </div>

      <!-- Data list -->
      <template v-if="activeView === 'list'">
        <AppDataTable :columns="columns" :rows="entries?.list || []" :loading="loading" :empty-text="$t('common.noData')" min-width="720px">
          <template #rankDisplay="{ row }">
            <span
class="inline-flex min-w-9 items-center justify-center rounded-full px-2.5 py-1 text-sm font-semibold tabular-nums"
              :class="(row.rankValue || 9999) <= 10 ? 'bg-[var(--color-primary)] text-white' : 'bg-[var(--color-surface)] text-[var(--color-ink)]'"
>
              {{ row.rankDisplay }}
            </span>
          </template>
          <template #universityNameZh="{ row }">
            <NuxtLink
              :to="{ path: localePath(`/universities/${encodeURIComponent(row.universityId)}`), query: { sourceId: String(id) } }"
              class="font-medium text-[var(--color-ink)] hover:underline"
            >
              {{ row.universityNameZh || row.universityNameEn || '—' }}
            </NuxtLink>
            <span v-if="row.universityNameZh && row.universityNameEn" class="mt-0.5 block text-xs text-[var(--color-stone)]">{{ row.universityNameEn }}</span>
          </template>
          <template #year="{ row }">
            <span class="tabular-nums text-[var(--color-slate)]">{{ row.year || '—' }}</span>
          </template>
          <template #country="{ row }">
            <span class="text-[var(--color-slate)]">{{ row.country || '—' }}</span>
          </template>
          <template #score="{ row }">
            <span class="tabular-nums text-[var(--color-ink)]">{{ row.score != null ? Number(row.score).toFixed(3) : '—' }}</span>
          </template>
          <template #rankDelta="{ row }">
            <span class="caption-bold tabular-nums" :class="{ 'text-[var(--color-success-text)]': row.rankDelta && row.rankDelta < 0, 'text-[var(--color-error)]': row.rankDelta && row.rankDelta > 0, 'text-[var(--color-stone)]': !row.rankDelta }">
              {{ row.rankDelta && row.rankDelta < 0 ? '↑' : row.rankDelta && row.rankDelta > 0 ? '↓' : '' }} {{ deltaText(row) }}
            </span>
          </template>
        </AppDataTable>

        <AppPagination :page="page" :total-pages="totalPages" @update:page="(v) => page = v" />
      </template>

      <!-- Insights -->
      <div v-else class="grid items-start gap-6 xl:grid-cols-2">
        <div class="card-base">
          <div class="mb-4 flex items-center justify-between">
            <div>
              <h2 class="heading-sm">{{ $t('rankings.topN', { n: Math.min(20, entries?.list.length || 20) }) }}</h2>
              <p class="mt-1 text-xs text-[var(--color-steel)]">{{ year === 'all' ? $t('rankings.allYears') : (year || sourceYears[0]) }} · 条形长度示意名次先后，不代表得分差距</p>
            </div>
          </div>
          <LazyChartVChart v-if="chartOption" :option="chartOption" height="560px" />
          <div v-else class="py-20 text-center text-sm text-[var(--color-steel)]">{{ $t('common.noData') }}</div>
        </div>
        <div class="card-base">
          <div class="mb-4">
            <h2 class="heading-sm">{{ $t('rankings.historicalTrend') }}</h2>
            <p class="mt-1 text-xs text-[var(--color-steel)]">{{ trendLoading ? $t('common.loading') : 'Top 10' }}</p>
          </div>
          <LazyChartVChart v-if="trendOption" :option="trendOption" height="560px" />
          <div v-else class="py-20 text-center text-sm text-[var(--color-steel)]">{{ $t('common.noData') }}</div>
        </div>
      </div>
    </template>
  </div>
</template>

<style scoped>
.tone-coral { background-color: #ff5530; background-image: radial-gradient(circle at 90% 10%, rgba(255, 220, 180, 0.3), transparent 45%); }
.tone-magenta { background-color: #ea5ec1; background-image: radial-gradient(circle at 90% 10%, rgba(255, 220, 245, 0.3), transparent 45%); }
.tone-blue { background-color: #1456f0; background-image: radial-gradient(circle at 90% 10%, rgba(125, 211, 252, 0.3), transparent 45%); }
.tone-dark { background-color: #0a0a0a; background-image: radial-gradient(circle at 90% 10%, rgba(95, 105, 120, 0.45), transparent 48%); }
</style>
