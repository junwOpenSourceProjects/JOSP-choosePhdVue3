<script setup lang="ts">
import type { PageResult, RankingEntryVo, UniversityDetail } from '~/types'

const localePath = useLocalePath()
const { t } = useI18n()
const route = useRoute()
const router = useRouter()
const $api = useApi()
const authStore = useAuthStore()
const shortlistStore = useShortlistStore()
const { isRanked, rankValue, colorAt, buildTrendOption } = useRankingChart()
const { isCoreRanking } = useCoreRankings()

const urlId = computed(() => String(route.params.urlId))
const { copy } = useCopyToClipboard()
const copied = ref(false)

const activeTab = computed({
  get: () => (route.query.tab as string) || 'rankings',
  set: (v) => router.push({ query: { ...route.query, tab: v } }),
})

const { data: detail, pending: uniPending, error: uniError, refresh: refreshUniversity } = await useAsyncData<UniversityDetail | null>(
  () => `university-${urlId.value}`,
  async () => $api<UniversityDetail>(`/api/v1/universities/${encodeURIComponent(urlId.value)}`),
  { server: true, watch: [urlId], default: () => null },
)

const university = computed(() => detail.value?.university || null)
const sources = computed(() => detail.value?.sources || [])
const hasLockedData = computed(() => sources.value.some((s) => String(s.latestRankDisplay || '').includes('月度解锁')))
const isLoggedIn = computed(() => authStore.isLoggedIn)
const showSubjects = ref(false)
const PAGE_SIZE = 20

// 来源筛选与分页跟随 URL query，支持从具体榜单/学科榜单点入后直接定位该来源
const sourceFilter = computed<number>({
  get: () => {
    const raw = Array.isArray(route.query.sourceId) ? route.query.sourceId[0] : route.query.sourceId
    const n = Number(raw)
    return Number.isFinite(n) && n > 0 ? Math.trunc(n) : 0
  },
  set: (v) => {
    router.push({
      query: {
        ...route.query,
        sourceId: v > 0 ? String(v) : undefined,
        page: undefined,
      },
    })
  },
})

const tablePage = computed<number>({
  get: () => Math.max(1, Number(route.query.page) || 1),
  set: (v) => {
    router.push({
      query: {
        ...route.query,
        page: v > 1 ? String(v) : undefined,
      },
    })
  },
})

const rankingsBlock = ref<HTMLElement | null>(null)

const { data: rankingsData, pending: rankingsLoading, error: rankingsError, refresh: refreshRankings } = await useAsyncData<PageResult<RankingEntryVo>>(
  () => `university-rankings-${urlId.value}-${sourceFilter.value}-${showSubjects.value}-${tablePage.value}`,
  () => $api<PageResult<RankingEntryVo>>(`/api/v1/universities/${encodeURIComponent(urlId.value)}/rankings`, {
    query: sourceFilter.value
      ? { sourceId: sourceFilter.value, page: tablePage.value, size: PAGE_SIZE }
      : { overallOnly: !showSubjects.value, page: tablePage.value, size: PAGE_SIZE },
  }),
  {
    server: true,
    watch: [urlId, sourceFilter, showSubjects, tablePage],
    default: () => ({ list: [], total: 0, page: tablePage.value, size: PAGE_SIZE }),
  },
)

// 趋势图独立取前 50 条（不随表格翻页变化），保证折线有足够年份跨度
const { data: chartData } = await useAsyncData<PageResult<RankingEntryVo>>(
  () => `university-rankings-chart-${urlId.value}-${sourceFilter.value}-${showSubjects.value}`,
  () => $api<PageResult<RankingEntryVo>>(`/api/v1/universities/${encodeURIComponent(urlId.value)}/rankings`, {
    query: sourceFilter.value
      ? { sourceId: sourceFilter.value, page: 1, size: 50 }
      : { overallOnly: !showSubjects.value, page: 1, size: 50 },
  }),
  {
    server: true,
    watch: [urlId, sourceFilter, showSubjects],
    default: () => ({ list: [], total: 0, page: 1, size: 50 }),
  },
)

const rankings = computed(() => rankingsData.value?.list || [])
const rankingsTotal = computed(() => rankingsData.value?.total || 0)
const totalPages = computed(() => Math.max(1, Math.ceil(rankingsTotal.value / PAGE_SIZE)))

// URL 手工输入越界页码时自动收敛到最后一页
watch([rankingsTotal, rankingsLoading], ([total, loading]) => {
  if (!loading && total > 0 && tablePage.value > totalPages.value) tablePage.value = totalPages.value
})

const toggleSubjects = () => {
  showSubjects.value = !showSubjects.value
  if (tablePage.value !== 1) tablePage.value = 1
}

const onSourceSelect = (event: Event) => {
  sourceFilter.value = Number((event.target as HTMLSelectElement).value) || 0
}

const onPageChange = (value: number) => {
  tablePage.value = value
  if (import.meta.client) {
    window.setTimeout(() => rankingsBlock.value?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 80)
  }
}

const sourceOptions = computed(() => {
  const seen = new Set<number>()
  return sources.value.filter((s) => {
    if (!s.sourceId || seen.has(s.sourceId)) return false
    seen.add(s.sourceId)
    return true
  })
})

const activeSourceName = computed(() => {
  if (!sourceFilter.value) return ''
  const fromDetail = sources.value.find((s) => s.sourceId === sourceFilter.value)
  return fromDetail?.sourceNameZh || fromDetail?.sourceNameEn || rankings.value[0]?.sourceName || `榜单 #${sourceFilter.value}`
})

useHead({ title: () => university.value ? `${university.value.nameZh} · ${t('universityDetail.title')}` : t('universityDetail.title') })

const hasScoreData = computed(() => rankings.value.some((r) => r.score != null))

const columns = computed(() => {
  const base: Array<{ key: string; label: string; align?: 'left' | 'center' | 'right'; width?: string }> = [
    { key: 'rankDisplay', label: t('universityDetail.rankColumn'), align: 'left' as const, width: '96px' },
    { key: 'sourceName', label: t('universityDetail.sourceColumn') },
    { key: 'subjectName', label: t('universityDetail.subjectColumn') },
    { key: 'year', label: t('universityDetail.yearColumn'), align: 'center' as const, width: '100px' },
  ]
  if (hasScoreData.value) base.push({ key: 'score', label: t('universityDetail.scoreColumn'), align: 'right' as const, width: '110px' })
  base.push({ key: 'rankDelta', label: t('universityDetail.changeColumn'), align: 'right' as const, width: '110px' })
  return base
})

const rankingSummary = computed(() => {
  // 趋势榜的 rankValue 是名次升降值（可能为负），展示名次优先取 rankDisplay 的数值
  const values = rankings.value.map((r) => {
    const fromDisplay = Number(String(r.rankDisplay || '').replace(/^#/, '').trim())
    if (Number.isFinite(fromDisplay) && fromDisplay > 0 && fromDisplay < 9999) return fromDisplay
    return typeof r.rankValue === 'number' && r.rankValue > 0 && r.rankValue < 9999 ? r.rankValue : null
  }).filter((v): v is number => v !== null)
  const years = sources.value.map((s) => Number(s.latestYear) || 0).filter(Boolean)
  return {
    pageBest: values.length ? Math.min(...values) : null,
    latestYear: years.length ? Math.max(...years) : null,
    records: rankingsTotal.value,
    sourceCount: sources.value.length,
  }
})

const topSummaries = computed(() => sources.value.slice(0, 4))

const formatRankLabel = (value?: string | null) => {
  if (value?.includes('月度解锁')) return isLoggedIn.value ? '会员解锁' : '登录解锁'
  return value || '—'
}

const deltaText = (row: RankingEntryVo | Record<string, unknown>) => {
  const delta = (row as { rankDelta?: unknown }).rankDelta
  if (typeof delta !== 'number' || !delta) return '—'
  return `${delta > 0 ? '+' : ''}${delta}`
}

const seriesKey = (r: RankingEntryVo) => {
  const base = r.sourceName || '未知榜单'
  return r.subjectName ? `${base} · ${r.subjectName}` : base
}

const trendChartOption = computed(() => {
  const ranked = (chartData.value?.list || []).filter(isRanked)
  if (!ranked.length) return null

  // 未指定来源时优先保留核心榜单序列，避免折线过多或过杂
  const freq = new Map<string, number>()
  ranked.forEach((r) => freq.set(seriesKey(r), (freq.get(seriesKey(r)) || 0) + 1))
  let keys = Array.from(freq.keys())
  if (!sourceFilter.value) {
    const coreKeys = new Set(ranked.filter((r) => isCoreRanking(r)).map(seriesKey))
    keys = keys.filter((k) => coreKeys.has(k))
  }
  keys = keys.sort((a, b) => (freq.get(b) || 0) - (freq.get(a) || 0)).slice(0, sourceFilter.value ? 3 : 8)
  if (!keys.length) return null

  const keySet = new Set(keys)
  const scoped = ranked.filter((r) => keySet.has(seriesKey(r)))
  const years = Array.from(new Set(scoped.map((r) => r.year))).sort((a, b) => a - b)
  if (years.length < 2) return null

  const series = keys.map((name, idx) => ({
    name,
    color: colorAt(idx),
    data: years.map((year) => {
      const entry = scoped.find((r) => r.year === year && seriesKey(r) === name)
      return entry ? rankValue(entry) : null
    }),
  }))
  return buildTrendOption(years, series)
})

const hasMaskedRows = computed(() =>
  rankings.value.some((r) => String(r.rankDisplay || '').includes('月度解锁')),
)

const onCopy = async () => {
  if (!university.value) return
  await copy(university.value.nameZh)
  copied.value = true
  window.setTimeout(() => { copied.value = false }, 1600)
}

const openShortlistTab = () => { activeTab.value = 'shortlist' }

const priority = ref<number>(2)
const note = ref('')
const submitting = ref(false)
const submitted = ref(false)
const shortlistError = ref('')

const priorityOptions = computed(() => [
  { value: 1, label: t('universityDetail.priorityStrong') },
  { value: 2, label: t('universityDetail.priorityMedium') },
  { value: 3, label: t('universityDetail.priorityWeak') },
  { value: 4, label: t('universityDetail.priorityNone') },
])

const submitShortlist = async () => {
  if (!university.value) return
  if (!authStore.isLoggedIn) {
    await navigateTo(localePath(`/login?redirect=${encodeURIComponent(route.fullPath)}`))
    return
  }
  submitting.value = true
  shortlistError.value = ''
  try {
    await shortlistStore.addToShortlist({ universityId: university.value.urlId, priority: priority.value, note: note.value })
    submitted.value = true
    note.value = ''
  } catch (e) {
    shortlistError.value = (e as Error)?.message || t('common.errorDesc')
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <div class="container-page py-10 md:py-14">
    <div v-if="uniPending" class="space-y-4">
      <div class="h-5 w-40 animate-pulse rounded bg-[var(--color-surface)]" />
      <div class="h-64 animate-pulse rounded-[var(--rounded-hero)] bg-[var(--color-surface)]" />
    </div>

    <div v-else-if="uniError" class="card-base py-20 text-center">
      <h1 class="heading-sm">{{ $t('common.errorTitle') }}</h1>
      <p class="mt-2 text-sm text-[var(--color-steel)]">{{ $t('common.errorDesc') }}</p>
      <AppButton variant="primary" class="mt-6" @click="refreshUniversity()">{{ $t('common.retry') }}</AppButton>
    </div>

    <div v-else-if="!university" class="card-base py-20 text-center text-[var(--color-steel)]">
      {{ $t('universityDetail.notFound') }}
    </div>

    <template v-else>
      <NuxtLink :to="localePath('/universities')" class="mb-5 inline-flex items-center gap-1.5 text-xs font-medium text-[var(--color-steel)] hover:text-[var(--color-ink)]">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="m15 18-6-6 6-6" /></svg>
        {{ $t('universityDetail.backToList') }}
      </NuxtLink>

      <!-- Identity header + summary card -->
      <div class="grid items-stretch gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        <section class="rounded-[var(--rounded-hero)] bg-[var(--color-surface)] p-7 md:p-10">
          <div class="flex flex-wrap items-center gap-2">
            <AppBadge variant="neutral" :label="university.country || '—'" />
            <AppBadge v-if="university.region" variant="neutral" :label="university.region" />
            <UniversityTagBadge v-for="tag in (detail?.tags || []).slice(0, 4)" :key="tag.id" :tag="tag" />
          </div>

          <div class="mt-5 flex items-start gap-3">
            <h1 class="text-[32px] font-semibold leading-[1.2] tracking-[-0.025em] text-[var(--color-ink)] md:text-[44px]">{{ university.nameZh }}</h1>
            <button type="button" class="btn-icon-circular mt-1 h-9 w-9 shrink-0" :title="copied ? $t('common.copySuccess') : $t('universityDetail.copyName')" @click="onCopy">
              <svg v-if="!copied" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="11" height="11" rx="2" /><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" /></svg>
              <span v-else class="text-xs text-[var(--color-success-text)]">✓</span>
            </button>
          </div>
          <p class="mt-2 text-[17px] leading-7 text-[var(--color-steel)]">{{ university.nameEn }}</p>

          <dl class="mt-8 grid grid-cols-1 gap-4 border-t border-[var(--color-hairline)] pt-6 text-sm sm:grid-cols-2">
            <div v-if="university.foundedDate">
              <dt class="text-xs text-[var(--color-stone)]">{{ $t('universityDetail.foundedDate') }}</dt>
              <dd class="mt-1 font-medium text-[var(--color-charcoal)]">{{ university.foundedDate }}</dd>
            </div>
            <div v-if="university.website" class="min-w-0">
              <dt class="text-xs text-[var(--color-stone)]">{{ $t('universityDetail.website') }}</dt>
              <dd class="mt-1 truncate font-medium">
                <a :href="university.website" target="_blank" rel="noopener noreferrer" class="text-[var(--color-brand-blue-deep)] hover:underline">{{ university.website.replace(/^https?:\/\//, '') }}</a>
              </dd>
            </div>
            <div v-if="university.address" class="sm:col-span-2">
              <dt class="text-xs text-[var(--color-stone)]">{{ $t('universityDetail.address') }}</dt>
              <dd class="mt-1 text-[var(--color-charcoal)]">{{ university.address }}</dd>
            </div>
            <div v-if="university.motto" class="sm:col-span-2">
              <dt class="text-xs text-[var(--color-stone)]">{{ $t('universityDetail.motto') }}</dt>
              <dd class="mt-1 text-[var(--color-charcoal)]">{{ university.motto }}</dd>
            </div>
          </dl>

          <div class="mt-7 flex flex-wrap items-center gap-3">
            <AppButton variant="primary" size="sm" @click="openShortlistTab">+ {{ $t('universityDetail.submitShortlist') }}</AppButton>
            <AppButton variant="secondary" size="sm" :to="localePath(`/compare?ids=${encodeURIComponent(university.urlId)}`)">{{ $t('nav.compare') }}</AppButton>
          </div>
        </section>

        <!-- Dark 32px product card for cross-source snapshot -->
        <aside class="relative flex flex-col justify-between overflow-hidden rounded-[var(--rounded-hero)] bg-[var(--color-primary)] p-8 text-white">
          <div>
            <p class="text-[11px] font-semibold uppercase tracking-[0.15em] text-white/55">Cross-Ranking Snapshot</p>
            <h2 class="mt-3 text-2xl font-semibold tracking-tight text-white">各榜单最新表现</h2>
          </div>

          <div v-if="topSummaries.length" class="my-7 divide-y divide-white/12">
            <div v-for="s in topSummaries" :key="s.sourceId" class="flex items-center justify-between gap-4 py-4">
              <span class="truncate text-sm text-white/75">{{ s.sourceNameZh || `Source #${s.sourceId}` }}</span>
              <div class="shrink-0 text-right">
                <span class="text-lg font-semibold tabular-nums text-white">{{ formatRankLabel(s.latestRankDisplay) }}</span>
                <span class="ml-2 text-xs text-white/45">{{ s.latestYear }}</span>
              </div>
            </div>
          </div>
          <p v-else class="my-10 text-sm leading-6 text-white/60">登录或稍后重试，即可查看该校在多个榜单中的最新位置。</p>

          <AppButton variant="tertiary" size="sm" :to="localePath(`/compare?ids=${encodeURIComponent(university.urlId)}`)" class="self-start">
            放入对比 →
          </AppButton>
        </aside>
      </div>

      <!-- Unlock banner -->
      <div v-if="hasLockedData || hasMaskedRows" class="card-base mt-6 flex flex-col items-start justify-between gap-4 border-[#cfd8ea] bg-[#f5f8ff] sm:flex-row sm:items-center">
        <div>
          <div class="flex items-center gap-2">
            <AppBadge variant="beta" label="PRO" />
            <p class="font-semibold text-[var(--color-ink)]">{{ $t('universityDetail.lockedTitle').replace(/^🔒\s*/, '') }}</p>
          </div>
          <p class="mt-1.5 text-sm text-[var(--color-steel)]">
            {{ isLoggedIn ? '免费版仅展示部分年份与名次，升级标准版或高级版可查看完整排名明细。' : $t('universityDetail.lockedDesc') }}
          </p>
        </div>
        <AppButton variant="primary" size="sm" :to="localePath(isLoggedIn ? '/pricing' : '/login')" class="shrink-0">
          {{ isLoggedIn ? '查看会员方案' : $t('universityDetail.lockedCTA') }}
        </AppButton>
      </div>

      <!-- Underline tabs per DESIGN.md -->
      <div class="mt-10 flex gap-6 border-b border-[var(--color-hairline)]" role="tablist">
        <button
          type="button"
          role="tab"
          :aria-selected="activeTab === 'rankings'"
          class="border-b-2 px-1 py-4 text-sm font-semibold transition-colors"
          :class="activeTab === 'rankings' ? 'border-[var(--color-ink)] text-[var(--color-ink)]' : 'border-transparent text-[var(--color-steel)] hover:text-[var(--color-ink)]'"
          @click="activeTab = 'rankings'"
        >
          {{ $t('universityDetail.tabRankings') }}
          <span v-if="rankingsTotal" class="ml-1.5 text-xs font-normal text-[var(--color-stone)]">{{ rankingsTotal.toLocaleString() }}</span>
        </button>
        <button
          type="button"
          role="tab"
          :aria-selected="activeTab === 'shortlist'"
          class="border-b-2 px-1 py-4 text-sm font-semibold transition-colors"
          :class="activeTab === 'shortlist' ? 'border-[var(--color-ink)] text-[var(--color-ink)]' : 'border-transparent text-[var(--color-steel)] hover:text-[var(--color-ink)]'"
          @click="activeTab = 'shortlist'"
        >
          {{ $t('universityDetail.tabShortlist') }}
        </button>
      </div>

      <!-- Rankings -->
      <div v-if="activeTab === 'rankings'" class="mt-7 space-y-6">
        <!-- Summary metrics -->
        <div ref="rankingsBlock" class="grid scroll-mt-24 grid-cols-2 gap-4 sm:grid-cols-4">
          <div class="rounded-[var(--rounded-xl)] border border-[var(--color-hairline)] p-5">
            <div class="text-[28px] font-semibold tabular-nums text-[var(--color-ink)]">{{ rankingSummary.sourceCount }}</div>
            <div class="mt-1 text-xs text-[var(--color-steel)]">覆盖榜单来源</div>
          </div>
          <div class="rounded-[var(--rounded-xl)] border border-[var(--color-hairline)] p-5">
            <div class="text-[28px] font-semibold tabular-nums text-[var(--color-ink)]">{{ rankingSummary.latestYear || '—' }}</div>
            <div class="mt-1 text-xs text-[var(--color-steel)]">最新数据年份</div>
          </div>
          <div class="rounded-[var(--rounded-xl)] border border-[var(--color-hairline)] p-5">
            <div class="text-[28px] font-semibold tabular-nums text-[var(--color-ink)]">{{ rankingSummary.records.toLocaleString() }}</div>
            <div class="mt-1 text-xs text-[var(--color-steel)]">当前筛选记录数</div>
          </div>
          <div class="rounded-[var(--rounded-xl)] border border-[var(--color-hairline)] p-5">
            <div class="text-[28px] font-semibold tabular-nums text-[var(--color-ink)]">{{ rankingSummary.pageBest ? `#${rankingSummary.pageBest}` : '—' }}</div>
            <div class="mt-1 text-xs text-[var(--color-steel)]">当前页最佳名次</div>
          </div>
        </div>

        <!-- Filter bar -->
        <div class="flex flex-wrap items-center justify-between gap-3 rounded-[var(--rounded-xl)] bg-[var(--color-surface)] px-4 py-3.5">
          <div class="flex flex-wrap items-center gap-3">
            <label class="flex w-full flex-wrap items-center gap-2 text-xs text-[var(--color-steel)] sm:w-auto">
              <span class="shrink-0">榜单来源</span>
              <select
                class="text-input !h-9 w-full min-w-0 max-w-full !rounded-full !px-4 !py-0 text-xs font-medium sm:w-auto sm:max-w-[380px] sm:min-w-[210px]"
                aria-label="榜单来源筛选"
                :value="sourceFilter"
                @change="onSourceSelect"
              >
                <option :value="0">全部榜单来源</option>
                <option v-for="s in sourceOptions" :key="s.sourceId" :value="s.sourceId">
                  {{ s.sourceNameZh || s.sourceNameEn || `榜单 #${s.sourceId}` }}
                </option>
              </select>
            </label>
            <button
              v-if="!sourceFilter"
              type="button"
              class="pill-tab"
              :class="{ 'pill-tab-active': showSubjects }"
              @click="toggleSubjects"
            >
              {{ showSubjects ? $t('universityDetail.includeSubjects') : $t('universityDetail.comprehensiveOnly') }}
            </button>
          </div>
          <span class="text-xs text-[var(--color-stone)]">显示 {{ rankings.length }} 条 · 共 {{ rankingsTotal.toLocaleString() }} 条</span>
        </div>

        <!-- Active source context banner (from ranking / subject click-through) -->
        <div v-if="sourceFilter" class="flex flex-wrap items-center justify-between gap-3 rounded-[var(--rounded-xl)] border border-[var(--color-hairline)] bg-white px-4 py-3">
          <div class="flex flex-wrap items-center gap-2 text-sm">
            <AppBadge variant="beta" label="当前榜单" />
            <span class="font-semibold text-[var(--color-ink)]">{{ activeSourceName }}</span>
            <span class="text-xs text-[var(--color-stone)]">仅展示该榜单的历年记录</span>
          </div>
          <AppButton variant="tertiary" size="sm" @click="sourceFilter = 0">查看全部榜单 ×</AppButton>
        </div>

        <div v-if="rankingsError" class="card-base py-12 text-center">
          <p class="font-medium">{{ $t('common.errorTitle') }}</p>
          <AppButton variant="secondary" size="sm" class="mt-4" @click="refreshRankings()">{{ $t('common.retry') }}</AppButton>
        </div>

        <template v-else>
          <AppDataTable :columns="columns" :rows="rankings" :loading="rankingsLoading" min-width="780px">
            <template #rankDisplay="{ row }">
              <span class="text-base font-semibold tabular-nums text-[var(--color-ink)]">{{ formatRankLabel(row.rankDisplay) }}</span>
            </template>
            <template #sourceName="{ row }">
              <span class="font-medium text-[var(--color-charcoal)]">{{ row.sourceName || '—' }}</span>
            </template>
            <template #subjectName="{ row }">
              <span class="text-[var(--color-steel)]">{{ row.subjectName || '综合' }}</span>
            </template>
            <template #year="{ row }">
              <span class="tabular-nums text-[var(--color-slate)]">{{ row.year }}</span>
            </template>
            <template #score="{ row }">
              <span class="tabular-nums text-[var(--color-ink)]">{{ row.score != null ? Number(row.score).toFixed(3) : '—' }}</span>
            </template>
            <template #rankDelta="{ row }">
              <span class="caption-bold tabular-nums" :class="{ 'text-[var(--color-success-text)]': row.rankDelta && row.rankDelta < 0, 'text-[var(--color-error)]': row.rankDelta && row.rankDelta > 0, 'text-[var(--color-stone)]': !row.rankDelta || row.rankDelta === 0 }">
                {{ row.rankDelta && row.rankDelta < 0 ? '↑' : row.rankDelta && row.rankDelta > 0 ? '↓' : '' }} {{ deltaText(row) }}
              </span>
            </template>
          </AppDataTable>

          <AppPagination :page="tablePage" :total-pages="totalPages" @update:page="onPageChange" />

          <div v-if="trendChartOption" class="card-base">
            <div class="mb-4">
              <h3 class="heading-sm text-[var(--color-ink)]">{{ $t('universityDetail.trendTitle') }}</h3>
              <p class="mt-1 text-xs text-[var(--color-stone)]">{{ sourceFilter ? activeSourceName : '核心榜单近年走势（最多展示 8 个来源）' }} · 纵轴反向，位置越高代表排名越靠前</p>
            </div>
            <LazyChartVChart :option="trendChartOption" height="360px" />
          </div>
        </template>
      </div>

      <!-- Shortlist -->
      <AppCard v-else variant="feature" class="mt-7">
        <div class="max-w-2xl">
          <h3 class="heading-sm text-[var(--color-ink)]">{{ $t('universityDetail.tabShortlist') }}</h3>
          <p class="mt-2 text-sm text-[var(--color-steel)]">记录申请优先级、导师方向与套磁进度，之后可在选校清单中集中管理。</p>
          <form class="mt-6 space-y-5" @submit.prevent="submitShortlist">
            <div>
              <label class="mb-2 block text-sm font-medium text-[var(--color-charcoal)]">{{ $t('shortlist.priority') }}</label>
              <USelectMenu v-model="priority" :items="priorityOptions" value-key="value" class="u-select-harmonized w-full" />
            </div>
            <div>
              <div class="mb-2 flex items-center justify-between">
                <label for="shortlist-note" class="text-sm font-medium text-[var(--color-charcoal)]">{{ $t('universityDetail.noteLabel') }}</label>
                <span class="text-xs tabular-nums text-[var(--color-stone)]">{{ note.length }}/500</span>
              </div>
              <textarea id="shortlist-note" v-model="note" rows="5" maxlength="500" class="text-input h-auto py-3 leading-6" :placeholder="$t('universityDetail.notePlaceholder')" />
            </div>
            <div class="flex items-center gap-4">
              <AppButton variant="primary" type="submit" :disabled="submitting">{{ submitting ? $t('universityDetail.submitting') : $t('universityDetail.submitShortlist') }}</AppButton>
              <AppBadge v-if="submitted" variant="success" :label="$t('universityDetail.added')" />
            </div>
            <p v-if="shortlistError" class="text-sm text-[var(--color-error)]">{{ shortlistError }}</p>
          </form>
        </div>
      </AppCard>
    </template>
  </div>
</template>
