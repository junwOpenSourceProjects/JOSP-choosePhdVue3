<script setup lang="ts">
import type { PageResult, RankingEntryVo, University, UniversityDetail } from '~/types'

const localePath = useLocalePath()
const { t } = useI18n()
const route = useRoute()
const router = useRouter()

useHead({ title: () => t('compare.title') })

const $api = useApi()
const authStore = useAuthStore()
const shortlistStore = useShortlistStore()
const universitiesStore = useUniversitiesStore()
const { isRanked, rankValue, colorAt, buildTrendOption } = useRankingChart()
const { isCoreRanking } = useCoreRankings()

const query = ref('')
const searchInputRef = ref<HTMLInputElement | null>(null)
const searchResults = ref<University[]>([])
const searching = ref(false)
const hasSearched = ref(false)
const searchError = ref(false)

const selected = ref<University[]>([])
const rankingsMap = ref<Record<string, RankingEntryVo[]>>({})
const loadingRankings = ref(false)
const activeSource = ref<string>('')
const showAllSources = ref(false)
const hydratedFromRoute = ref(false)

const syncIdsQuery = () => {
  const ids = selected.value.map((u) => u.urlId).join(',')
  router.replace({ query: { ...route.query, ids: ids || undefined } })
}

const loadFromIds = async (rawIds: string) => {
  const ids = rawIds.split(',').map((s) => s.trim()).filter(Boolean).slice(0, 3)
  const currentIds = selected.value.map((u) => u.urlId)
  if (currentIds.join(',') === ids.join(',')) return

  const missing = ids.filter((id) => !currentIds.includes(id))
  const details = await Promise.all(missing.map(async (id) => {
    try {
      const res = await $api<UniversityDetail>(`/api/v1/universities/${encodeURIComponent(id)}`)
      return res.university
    } catch {
      return null
    }
  }))

  // 以 URL ids 为准双向同步：既添加新院校，也移除浏览器后退/外部跳转后已不在 ids 中的院校
  const byId = new Map(selected.value.map((u) => [u.urlId, u]))
  details.forEach((uni) => { if (uni) byId.set(uni.urlId, uni) })
  const nextSelected = ids.map((id) => byId.get(id)).filter((u): u is University => Boolean(u)).slice(0, 3)
  const nextIdSet = new Set(nextSelected.map((u) => u.urlId))
  selected.value = nextSelected
  Object.keys(rankingsMap.value).forEach((key) => {
    if (!nextIdSet.has(key)) {
      const next = { ...rankingsMap.value }
      delete next[key]
      rankingsMap.value = next
    }
  })
  missing.forEach((id) => {
    if (nextIdSet.has(id) && !rankingsMap.value[id]) fetchRankings(id)
  })
}

onMounted(() => {
  if (authStore.isLoggedIn) shortlistStore.fetchShortlist().catch(() => {})
  const ids = route.query.ids as string
  if (ids) loadFromIds(ids).catch(() => {}).finally(() => { hydratedFromRoute.value = true })
  else hydratedFromRoute.value = true
})

watch(() => route.query.ids, (value) => {
  if (hydratedFromRoute.value) loadFromIds(String(value || '')).catch(() => {})
})

watch(query, () => {
  hasSearched.value = false
})

const searchUniversities = async () => {
  if (!query.value.trim()) return
  searching.value = true
  searchError.value = false
  hasSearched.value = true
  try {
    const res = await universitiesStore.searchUniversities({ keyword: query.value.trim(), page: 1, size: 8 })
    searchResults.value = res?.list || []
  } catch {
    searchResults.value = []
    searchError.value = true
  } finally {
    searching.value = false
  }
}

const addUniversity = (uni: University) => {
  if (selected.value.find((u) => u.urlId === uni.urlId)) return
  if (selected.value.length >= 3) return
  selected.value.push(uni)
  fetchRankings(uni.urlId)
  searchResults.value = []
  hasSearched.value = false
  query.value = ''
  syncIdsQuery()
}

const removeUniversity = (urlId: string) => {
  selected.value = selected.value.filter((u) => u.urlId !== urlId)
  const next = { ...rankingsMap.value }
  delete next[urlId]
  rankingsMap.value = next
  syncIdsQuery()
}

const clearSelection = () => {
  selected.value = []
  rankingsMap.value = {}
  syncIdsQuery()
}

const focusSearch = () => {
  searchInputRef.value?.focus()
  document.getElementById('compare-search-box')?.scrollIntoView({ behavior: 'smooth', block: 'center' })
}

const fetchRankings = async (urlId: string) => {
  loadingRankings.value = true
  try {
    const res = await $api<PageResult<RankingEntryVo>>(`/api/v1/universities/${encodeURIComponent(urlId)}/rankings`, {
      query: { page: 1, size: 200, overallOnly: true },
    })
    rankingsMap.value[urlId] = res?.list || []
  } catch {
    rankingsMap.value[urlId] = []
  } finally {
    loadingRankings.value = false
  }
}

const latestEntry = (urlId: string, sourceName: string) => {
  const list = rankingsMap.value[urlId] || []
  const entries = list.filter((r) => r.sourceName === sourceName)
  if (!entries.length) return null
  return [...entries].sort((a, b) => b.year - a.year)[0] || null
}

const latestRankBySource = (urlId: string, sourceName: string) => {
  const latest = latestEntry(urlId, sourceName)
  if (!latest) return '—'
  if (String(latest.rankDisplay || '').includes('月度解锁')) return authStore.isLoggedIn ? '会员解锁' : '登录解锁'
  const scoreText = latest.score != null ? ` · ${Number(latest.score).toFixed(2)}` : ''
  return `${latest.rankDisplay} (${latest.year})${scoreText}`
}

const isRowBest = (sourceName: string, urlId: string) => {
  const values = selected.value
    .map((u) => latestEntry(u.urlId, sourceName))
    .filter((e): e is RankingEntryVo => !!e)
    .map((e) => e.rankValue)
    .filter((v): v is number => typeof v === 'number' && v > 0 && v < 9999)
  const current = latestEntry(urlId, sourceName)?.rankValue
  return values.length >= 2 && typeof current === 'number' && current === Math.min(...values)
}

const allSourceNames = computed(() => {
  const names = new Set<string>()
  Object.values(rankingsMap.value).forEach((list) => {
    list.forEach((r) => { if (r.sourceName) names.add(r.sourceName) })
  })
  return Array.from(names).sort()
})

const sourcePriority = (name: string) => {
  const key = name.toLowerCase()
  if (key.includes('qs')) return 0
  if (key.includes('u.s. news') || key.includes('us news') || key.includes('usnews')) return 1
  if (key.includes('泰晤士') || /\bthe\b/.test(key)) return 2
  if (key.includes('arwu') || key.includes('软科')) return 3
  return 10
}

const sourceNames = computed(() => {
  const list = showAllSources.value
    ? allSourceNames.value
    : allSourceNames.value.filter((name) =>
      Object.values(rankingsMap.value).some((list) => list.some((r) => r.sourceName === name && isCoreRanking(r))),
    )
  return [...list].sort((a, b) => sourcePriority(a) - sourcePriority(b) || a.localeCompare(b))
})

watch(sourceNames, (names) => {
  if (names.length && !names.includes(activeSource.value)) activeSource.value = names[0]!
}, { immediate: true })

const compareChartOption = computed(() => {
  if (!activeSource.value || selected.value.length < 2) return null
  const allEntries = selected.value.flatMap((uni) =>
    (rankingsMap.value[uni.urlId] || []).filter((r) => r.sourceName === activeSource.value && isRanked(r)),
  )
  if (!allEntries.length) return null

  const years = Array.from(new Set(allEntries.map((r) => r.year))).sort((a, b) => a - b)
  const series = selected.value.map((uni, idx) => ({
    name: uni.nameZh,
    color: colorAt(idx),
    data: years.map((year) => {
      const entry = allEntries.find((r) => r.year === year && r.universityId === uni.urlId)
      return entry ? rankValue(entry) : null
    }),
  }))
  return buildTrendOption(years, series)
})
</script>

<template>
  <div class="container-page py-12 md:py-16">
    <AppPageHeader
      :title="$t('compare.title')"
      :subtitle="$t('compare.subtitle')"
      :eyebrow="$t('compare.eyebrow')"
    >
      <template #actions>
        <AppButton v-if="selected.length" variant="tertiary" size="sm" @click="clearSelection">{{ $t('compare.clearSelection') }}</AppButton>
      </template>
    </AppPageHeader>

    <!-- Search workbench -->
    <section class="rounded-[var(--rounded-xxl)] border border-[var(--color-hairline)] bg-[var(--color-surface)] p-5 sm:p-7">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <span class="text-sm font-semibold text-[var(--color-ink)]">{{ $t('compare.selectedCount', { count: selected.length }) }}</span>
        <span class="text-xs text-[var(--color-stone)]">{{ $t('compare.searchHint') }}</span>
      </div>

      <div id="compare-search-box" class="relative z-20 mt-4 max-w-2xl">
        <div class="search-pill bg-white">
          <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" class="shrink-0 text-[var(--color-steel)]" aria-hidden="true"><circle cx="11" cy="11" r="8" /><path d="m21 21-4.35-4.35" /></svg>
          <input
            ref="searchInputRef"
            v-model="query"
            type="search"
            class="min-w-0 flex-1 border-none bg-transparent text-[15px] outline-none"
            :placeholder="$t('compare.searchPlaceholder')"
            @keydown.enter.prevent="searchUniversities"
            @keydown.escape="searchResults = []; hasSearched = false"
          >
          <AppButton variant="primary" size="sm" :disabled="searching || selected.length >= 3" @click="searchUniversities">
            {{ searching ? $t('common.loading') : $t('common.search') }}
          </AppButton>
        </div>

        <div v-if="searchResults.length || (hasSearched && !searching)" class="absolute left-0 right-0 mt-2 overflow-hidden rounded-[var(--rounded-xl)] border border-[var(--color-hairline)] bg-white shadow-2">
          <div v-if="searchResults.length" class="divide-y divide-[var(--color-hairline-soft)]">
            <button
              v-for="uni in searchResults"
              :key="uni.urlId"
              type="button"
              class="flex w-full items-center justify-between gap-4 px-4 py-3.5 text-left transition-colors hover:bg-[var(--color-surface)] disabled:opacity-50"
              :disabled="selected.length >= 3 || selected.some((u) => u.urlId === uni.urlId)"
              @click="addUniversity(uni)"
            >
              <span class="min-w-0">
                <span class="block truncate text-sm font-medium text-[var(--color-ink)]">{{ uni.nameZh }}</span>
                <span class="mt-0.5 block truncate text-xs text-[var(--color-stone)]">{{ uni.nameEn }} · {{ uni.country }}</span>
              </span>
              <span class="shrink-0 text-xs font-semibold" :class="selected.some((u) => u.urlId === uni.urlId) ? 'text-[var(--color-success-text)]' : 'text-[var(--color-ink)]'">
                {{ selected.some((u) => u.urlId === uni.urlId) ? '已添加 ✓' : '+ 添加' }}
              </span>
            </button>
          </div>
          <div v-else class="px-4 py-5 text-center text-sm text-[var(--color-steel)]">
            {{ searchError ? $t('common.errorTitle') : $t('compare.noResults') }}
          </div>
          <button type="button" class="w-full border-t border-[var(--color-hairline)] bg-[var(--color-surface)] py-2 text-xs text-[var(--color-steel)] hover:text-[var(--color-ink)]" @click="searchResults = []; hasSearched = false">
            收起结果
          </button>
        </div>
      </div>

      <!-- 3 comparison slots -->
      <div class="mt-6 grid grid-cols-1 gap-4 md:grid-cols-3">
        <template v-for="slotIndex in 3" :key="slotIndex">
          <div v-if="selected[slotIndex - 1]" class="rounded-[var(--rounded-xl)] border border-[var(--color-hairline)] bg-white p-5 shadow-1">
            <div class="flex items-center justify-between">
              <span class="text-xs font-semibold tabular-nums text-[var(--color-stone)]">0{{ slotIndex }}</span>
              <button
                type="button"
                class="btn-icon-circular !h-8 !w-8"
                :aria-label="`${$t('compare.removeLabel')} ${selected[slotIndex - 1]?.nameZh}`"
                @click="removeUniversity(selected[slotIndex - 1]!.urlId)"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12" /></svg>
              </button>
            </div>
            <NuxtLink :to="localePath(`/universities/${selected[slotIndex - 1]!.urlId}`)" class="mt-3 block text-[19px] font-semibold leading-snug text-[var(--color-ink)] hover:underline">
              {{ selected[slotIndex - 1]!.nameZh }}
            </NuxtLink>
            <p class="mt-1 line-clamp-1 text-xs text-[var(--color-steel)]">{{ selected[slotIndex - 1]!.nameEn }}</p>
            <p class="mt-4 border-t border-[var(--color-hairline-soft)] pt-3 text-xs text-[var(--color-slate)]">
              {{ selected[slotIndex - 1]!.country || '—' }} · {{ selected[slotIndex - 1]!.region || '—' }}
            </p>
          </div>

          <button
            v-else
            type="button"
            class="group flex min-h-[172px] flex-col items-center justify-center rounded-[var(--rounded-xl)] border border-dashed border-[#d4d7dd] bg-white/60 p-5 text-center transition-colors hover:border-[var(--color-ink)] hover:bg-white"
            :disabled="slotIndex - 1 < selected.length"
            @click="focusSearch"
          >
            <span class="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--color-hairline)] bg-white text-lg text-[var(--color-steel)] group-hover:border-[var(--color-ink)] group-hover:bg-[var(--color-ink)] group-hover:text-white">+</span>
            <span class="mt-3 text-xs font-medium text-[var(--color-stone)]">添加第 {{ slotIndex }} 所院校</span>
          </button>
        </template>
      </div>

      <!-- Shortlist quick add -->
      <div v-if="authStore.isLoggedIn && shortlistStore.items.length" class="mt-5 border-t border-[var(--color-hairline)] pt-5">
        <p class="mb-2.5 text-xs font-semibold text-[var(--color-stone)]">{{ $t('compare.fromShortlist') }}</p>
        <div class="flex flex-wrap gap-2">
          <button
            v-for="item in shortlistStore.items"
            :key="item.universityId"
            type="button"
            class="pill-tab !min-h-8 !px-3 !py-1.5 !text-xs"
            :class="{ '!bg-[var(--color-surface-soft)] !text-[var(--color-stone)]': selected.some((u) => u.urlId === item.universityId) }"
            :disabled="selected.length >= 3 || selected.some((u) => u.urlId === item.universityId)"
            @click="item.university && addUniversity(item.university)"
          >
            + {{ item.university?.nameZh || item.universityId }}
          </button>
        </div>
      </div>
    </section>

    <!-- Empty state -->
    <section v-if="!selected.length" class="card-base mt-8 py-16 text-center">
      <div class="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[var(--color-surface)] text-[var(--color-ink)]">
        <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><path d="M4 19V5M4 19h16M9 16V9M14 16V5M19 16v-4" /></svg>
      </div>
      <h2 class="heading-sm mt-5">{{ $t('compare.emptyTitle') }}</h2>
      <p class="mx-auto mt-2 max-w-lg text-sm leading-6 text-[var(--color-steel)]">{{ $t('compare.emptyDesc') }}</p>
      <AppButton variant="secondary" size="sm" class="mt-6" :to="localePath('/universities')">{{ $t('home.browseAllUniversities') }}</AppButton>
    </section>

    <template v-else>
      <!-- Trend chart -->
      <section v-if="selected.length >= 2" class="mt-8">
        <div class="mb-4 flex items-center gap-3">
          <div class="flex min-w-0 flex-1 gap-2 overflow-x-auto pb-1">
            <button
              v-for="source in sourceNames"
              :key="source"
              type="button"
              class="pill-tab"
              :class="{ 'pill-tab-active': activeSource === source }"
              @click="activeSource = source"
            >
              {{ source }}
            </button>
          </div>
          <button type="button" class="pill-tab shrink-0" :class="{ 'pill-tab-active': showAllSources }" @click="showAllSources = !showAllSources">
            {{ showAllSources ? $t('compare.coreRankingsOnly') : $t('compare.viewAll') }}
          </button>
        </div>
        <div class="card-base">
          <div class="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h2 class="heading-sm">{{ $t('compare.trendSection') }}</h2>
            <span v-if="loadingRankings" class="text-xs text-[var(--color-stone)]">{{ $t('common.loading') }}</span>
          </div>
          <LazyChartVChart v-if="compareChartOption" :option="compareChartOption" height="380px" />
          <div v-else class="py-16 text-center text-sm text-[var(--color-steel)]">{{ $t('compare.noData') }}</div>
        </div>
      </section>

      <!-- Comparison matrix -->
      <section class="mt-8">
        <div class="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 class="heading-sm">{{ $t('compare.latestSnapshot') }}</h2>
          <span v-if="!authStore.isLoggedIn" class="text-xs text-[var(--color-stone)]">登录后可解锁完整排名数值</span>
        </div>
        <div class="data-table-shell">
          <table class="data-table min-w-[680px]">
            <thead>
              <tr>
                <th class="sticky left-0 z-10 bg-[var(--color-surface)]">{{ $t('compare.dimensionColumn') }}</th>
                <th v-for="uni in selected" :key="uni.urlId">
                  <NuxtLink :to="localePath(`/universities/${uni.urlId}`)" class="text-[var(--color-ink)] hover:underline">{{ uni.nameZh }}</NuxtLink>
                </th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td class="sticky left-0 z-10 bg-white font-medium text-[var(--color-charcoal)]">{{ $t('compare.country') }}</td>
                <td v-for="uni in selected" :key="uni.urlId">{{ uni.country || '—' }}</td>
              </tr>
              <tr>
                <td class="sticky left-0 z-10 bg-white font-medium text-[var(--color-charcoal)]">{{ $t('compare.region') }}</td>
                <td v-for="uni in selected" :key="uni.urlId">{{ uni.region || '—' }}</td>
              </tr>
              <tr v-for="source in sourceNames" :key="source">
                <td class="sticky left-0 z-10 bg-white font-medium text-[var(--color-charcoal)]">{{ source }}</td>
                <td v-for="uni in selected" :key="uni.urlId">
                  <span
                    v-if="isRowBest(source, uni.urlId)"
                    class="inline-flex rounded-full bg-[var(--color-success-bg)] px-2.5 py-1 text-xs font-semibold tabular-nums text-[var(--color-success-text)]"
                  >
                    {{ latestRankBySource(uni.urlId, source) }}
                  </span>
                  <span v-else class="tabular-nums" :class="latestRankBySource(uni.urlId, source) === '登录解锁' ? 'text-xs text-[var(--color-stone)]' : 'text-[var(--color-ink)]'">{{ latestRankBySource(uni.urlId, source) }}</span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <p class="mt-3 text-xs text-[var(--color-stone)]">绿色标记为该行已返回数值中的最优排名；同一排名因榜单评价指标差异而不同。</p>
      </section>
    </template>
  </div>
</template>
