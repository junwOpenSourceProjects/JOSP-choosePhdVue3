<script setup lang="ts">
import type { PageResult, RankingEntryVo, RankingSource, StatsOverview } from '~/types'

const { t } = useI18n()
const localePath = useLocalePath()

useHead({
  title: 'choosePhd · 数据驱动的博士选校平台',
  titleTemplate: '%s',
})
useOrganizationJsonLd()
useWebSiteJsonLd()

const $api = useApi()
const { isRanked } = useRankingChart()

const fetchSources = async (size = 60) => {
  const res = await $api<PageResult<RankingSource>>('/api/v1/sources', {
    query: { kind: 1, page: 1, size },
  })
  return res.list || []
}

const sourcePriority = (source: RankingSource) => {
  const key = `${source.slug} ${source.nameEn} ${source.nameZh}`.toLowerCase()
  if (/subject|学科|声誉|reputation|young|年轻|青年|regional|区域/.test(key)) return 1
  if (/\bqs\b/.test(key) && /world|世界/.test(key)) return 100
  if (/the|times higher|泰晤士/.test(key) && /world|世界/.test(key)) return 95
  if (/us.?news/.test(key) && /world|global|全球|世界/.test(key)) return 90
  if (/arwu|shanghai|软科/.test(key) && /world|世界/.test(key)) return 85
  if (source.slug.toLowerCase().includes('world')) return 50
  return 10
}

const { data: stats, pending: statsLoading } = await useAsyncData<StatsOverview | null>(
  'stats-overview',
  async () => {
    try { return await $api<StatsOverview>('/api/v1/stats/overview') } catch { return null }
  },
  { server: true, default: () => null },
)

const { data: featuredSources, pending: featuredLoading } = await useAsyncData<RankingSource[]>(
  'featured-rankings',
  async () => {
    try {
      const sources = await fetchSources(60)
      return [...sources].sort((a, b) => sourcePriority(b) - sourcePriority(a)).slice(0, 4)
    } catch {
      return []
    }
  },
  { server: true, default: () => [] },
)

const { data: snapshot, pending: topLoading } = await useAsyncData(
  'top-universities-snapshot',
  async () => {
    try {
      const sources = await fetchSources(60)
      const worldSources = [...sources]
        .filter((s) => s.slug.toLowerCase().includes('world') || sourcePriority(s) >= 85)
        .sort((a, b) => sourcePriority(b) - sourcePriority(a))

      for (const source of worldSources.slice(0, 6)) {
        const res = await $api<PageResult<RankingEntryVo>>(`/api/v1/sources/${source.id}/entries`, {
          query: { page: 1, size: 80 },
        })
        const ranked = (res.list || []).filter(isRanked).sort((a, b) => (a.rankValue || 0) - (b.rankValue || 0))
        if (ranked.length) {
          return { entries: ranked.slice(0, 10), sourceName: source.nameZh || source.nameEn }
        }
      }
    } catch { /* handled as an empty state */ }
    return { entries: [] as RankingEntryVo[], sourceName: '' }
  },
  { server: true, default: () => ({ entries: [] as RankingEntryVo[], sourceName: '' }) },
)

const topUniversities = computed(() => snapshot.value?.entries || [])

const statItems = computed(() => {
  const s = stats.value
  return [
    { value: s ? s.universityCount.toLocaleString() : '—', label: t('home.statsUniversities') },
    { value: s ? s.rankingEntryCount.toLocaleString() : '—', label: t('home.statsRankings') },
    { value: s ? s.rankingSourceCount.toLocaleString() : '—', label: t('home.statsSources') },
    { value: s ? s.subjectCount.toLocaleString() : '—', label: t('home.statsSubjects') },
  ]
})

const colorForSource = (source: RankingSource): 'coral' | 'magenta' | 'blue' | 'purple' => {
  const key = `${source.slug}-${source.ownerOrg}-${source.nameEn}`.toLowerCase()
  if (key.includes('qs')) return 'coral'
  if (key.includes('the') || key.includes('times')) return 'magenta'
  if (key.includes('arwu') || key.includes('shanghai')) return 'blue'
  if (key.includes('usnews') || key.includes('us news')) return 'purple'
  const palette: Array<'coral' | 'magenta' | 'blue' | 'purple'> = ['coral', 'magenta', 'blue', 'purple']
  return palette[Math.abs(source.id) % palette.length] || 'blue'
}

const cardTagline = (source: RankingSource) => {
  if (source.nameEn?.trim().includes(' ')) return source.nameEn.trim()
  return source.slug.replace(/-/g, ' ')
}

const categoryLabel = (kind: number) => {
  if (kind === 2) return 'REGIONAL INDEX'
  if (kind === 3) return 'SUBJECT INDEX'
  return 'WORLD UNIVERSITY RANKING'
}

const quickEntries = computed(() => [
  { to: '/universities', title: t('universities.title'), desc: '按大洲、国家、标签和排名筛选全球院校', icon: 'compass' },
  { to: '/rankings', title: t('rankings.title'), desc: '追踪 QS、THE、ARWU、US News 等权威榜单', icon: 'bars' },
  { to: '/subjects', title: t('subjects.title'), desc: '跳出综合名次，按具体研究方向选项目', icon: 'book' },
  { to: '/shortlist', title: t('shortlist.title'), desc: '按申请优先级整理目标院校与选校备注', icon: 'bookmark' },
])

const popularSourceLinks = computed(() => [
  { label: 'QS', q: 'QS' },
  { label: 'US News', q: 'US News' },
  { label: 'THE', q: 'THE' },
  { label: 'ARWU', q: 'ARWU' },
])
</script>

<template>
  <div>
    <!-- Hero -->
    <section class="hero-canvas relative overflow-hidden border-b border-[var(--color-hairline-soft)] bg-[var(--color-canvas)] pt-16 pb-16 md:pt-24 md:pb-20">
      <div class="pointer-events-none absolute inset-0 hero-grid-fade" aria-hidden="true" />
      <div class="container-page relative text-center">
        <div class="inline-flex items-center gap-2 rounded-full border border-[var(--color-hairline)] bg-[var(--color-canvas)] px-3.5 py-1.5 text-xs font-medium text-[var(--color-slate)] shadow-1">
          <span class="h-2 w-2 rounded-full bg-[var(--color-brand-coral)]" />
          <span>{{ $t('home.subtitle') }}</span>
        </div>

        <h1 class="hero-display mx-auto mt-7 max-w-5xl text-[var(--color-ink)]">
          <span class="block">{{ $t('home.heroLine1') }}</span>
          <span class="block">{{ $t('home.heroLine2') }}</span>
        </h1>

        <p class="mx-auto mt-6 max-w-2xl text-[16px] leading-7 text-[var(--color-steel)] md:text-[18px]">
          {{ $t('home.heroSub') }}
        </p>

        <div class="mt-8 flex flex-wrap items-center justify-center gap-3">
          <AppButton variant="primary" :to="localePath('/universities')">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <circle cx="11" cy="11" r="8" />
              <path d="m21 21-4.35-4.35" />
            </svg>
            {{ $t('home.ctaBrowse') }}
          </AppButton>
          <AppButton variant="secondary" :to="localePath('/compare')">
            {{ $t('home.ctaCompare') }}
          </AppButton>
        </div>

        <div class="mt-9 flex flex-wrap items-center justify-center gap-2 text-xs text-[var(--color-stone)]">
          <span class="mr-1">{{ $t('home.quickRankings') }}:</span>
          <NuxtLink
            v-for="item in popularSourceLinks"
            :key="item.q"
            :to="localePath(`/rankings?q=${encodeURIComponent(item.q)}`)"
            class="rounded-full border border-[var(--color-hairline-soft)] bg-white/80 px-3 py-1 text-xs font-medium text-[var(--color-steel)] transition-colors hover:border-[var(--color-ink)] hover:text-[var(--color-ink)]"
          >
            {{ item.label }} ↗
          </NuxtLink>
        </div>
      </div>
    </section>

    <!-- Stats strip -->
    <section class="border-b border-[var(--color-hairline)] bg-[var(--color-canvas)] py-7 md:py-10">
      <div class="container-page">
        <div v-if="statsLoading" class="grid grid-cols-2 gap-6 md:grid-cols-4">
          <div v-for="i in 4" :key="i" class="h-16 animate-pulse rounded-lg bg-[var(--color-surface)]" />
        </div>
        <StatsRow v-else :stats="statItems" />
      </div>
    </section>

    <!-- Featured rankings: vibrant 32px product cards -->
    <AppSection>
      <div class="mb-9 flex flex-wrap items-end justify-between gap-5">
        <div class="max-w-2xl">
          <span class="eyebrow">Ranking Matrix</span>
          <h2 class="heading-md mt-2.5 text-[var(--color-ink)]">{{ $t('home.featuredRankings') }}</h2>
          <p class="mt-3 text-[15px] leading-6 text-[var(--color-steel)]">{{ $t('home.featuredSub') }}</p>
        </div>
        <NuxtLink :to="localePath('/rankings')" class="group inline-flex items-center gap-1.5 body-sm-medium text-[var(--color-ink)]">
          {{ $t('home.viewAllRankings') }}
          <span class="transition-transform group-hover:translate-x-0.5">→</span>
        </NuxtLink>
      </div>

      <div v-if="featuredLoading" class="flex gap-5 overflow-hidden lg:grid lg:grid-cols-4">
        <div v-for="i in 4" :key="i" class="h-[320px] min-w-[280px] animate-pulse rounded-[var(--rounded-hero)] bg-[var(--color-surface)]" />
      </div>
      <div v-else-if="featuredSources.length" class="-mx-5 flex snap-x snap-mandatory gap-5 overflow-x-auto px-5 pb-4 lg:mx-0 lg:grid lg:grid-cols-4 lg:overflow-visible lg:px-0">
        <AppProductCard
          v-for="source in featuredSources"
          :key="source.id"
          :color="colorForSource(source)"
          :title="source.nameZh || source.nameEn"
          :tagline="cardTagline(source)"
          :category="categoryLabel(source.kind)"
          :to="localePath(`/rankings/${source.id}`)"
          class="w-[285px] shrink-0 lg:w-auto"
        />
      </div>
      <div v-else class="card-base py-14 text-center text-[var(--color-steel)]">
        {{ $t('rankings.noData') }}
      </div>
    </AppSection>

    <!-- Top universities + methodology card -->
    <AppSection class="bg-[var(--color-surface)]">
      <div class="mb-9 flex flex-wrap items-end justify-between gap-5">
        <div class="max-w-2xl">
          <span class="eyebrow">Live Index</span>
          <h2 class="heading-md mt-2.5 text-[var(--color-ink)]">{{ $t('home.topUniversities') }}</h2>
          <p class="mt-3 text-[15px] leading-6 text-[var(--color-steel)]">{{ $t('home.topSub') }}</p>
        </div>
        <NuxtLink :to="localePath('/universities')" class="body-sm-medium text-[var(--color-ink)] hover:underline">
          {{ $t('home.browseAllUniversities') }} →
        </NuxtLink>
      </div>

      <div class="grid items-stretch gap-6 lg:grid-cols-12">
        <!-- Coral 32px product moment paired with 16px white data card -->
        <div class="promo-story-card lg:col-span-4">
          <div>
            <AppBadge variant="neutral" label="METHODOLOGY" class="!border-white/30 !bg-white/15 !text-white" />
            <h3 class="mt-6 text-[32px] font-semibold leading-[1.2] tracking-[-0.02em] text-white">
              {{ $t('home.dataNoteTitle') }}
            </h3>
            <p class="mt-4 text-[15px] leading-7 text-white/90">
              {{ $t('home.dataNoteBody') }}
            </p>
          </div>

          <div class="my-8 divide-y divide-white/20 rounded-2xl bg-black/10 px-5 text-xs font-medium text-white">
            <div class="flex flex-wrap items-center justify-between gap-2 py-3.5">
              <span>QS</span>
              <span class="font-normal text-white/80">声誉 · 师生比 · 国际化</span>
            </div>
            <div class="flex flex-wrap items-center justify-between gap-2 py-3.5">
              <span>ARWU</span>
              <span class="font-normal text-white/80">论文引用 · 高被引学者 · 顶刊</span>
            </div>
            <div class="flex flex-wrap items-center justify-between gap-2 py-3.5">
              <span>THE</span>
              <span class="font-normal text-white/80">教学环境 · 研究 · 产业合作</span>
            </div>
          </div>

          <div class="flex flex-wrap gap-2.5">
            <AppButton variant="tertiary" size="sm" :to="localePath('/articles/qs-vs-usnews-which-to-trust')">
              {{ $t('home.learnMethodology') }}
            </AppButton>
            <NuxtLink :to="localePath('/compare')" class="inline-flex items-center px-2 text-xs font-semibold text-white hover:underline">
              {{ $t('home.openCompare') }} →
            </NuxtLink>
          </div>
        </div>

        <div class="overflow-hidden rounded-[var(--rounded-xl)] border border-[var(--color-hairline)] bg-[var(--color-canvas)] lg:col-span-8">
          <div class="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--color-hairline)] bg-white px-5 py-4 sm:px-6">
            <div class="flex items-center gap-2.5">
              <span class="text-sm font-semibold text-[var(--color-ink)]">{{ $t('home.liveSnapshot') }}</span>
              <span v-if="snapshot?.sourceName" class="badge badge-neutral">{{ snapshot.sourceName }}</span>
            </div>
            <span class="text-xs text-[var(--color-stone)]">{{ $t('home.liveSnapshotMeta') }}</span>
          </div>

          <div v-if="topLoading" class="divide-y divide-[var(--color-hairline-soft)]">
            <div v-for="i in 6" :key="i" class="h-[62px] animate-pulse bg-white" />
          </div>

          <div v-else-if="topUniversities.length" class="divide-y divide-[var(--color-hairline-soft)]">
            <NuxtLink
              v-for="(entry, idx) in topUniversities"
              :key="entry.id"
              :to="localePath(`/universities/${entry.universityId}`)"
              class="group flex items-center gap-4 px-5 py-3.5 transition-colors hover:bg-[var(--color-surface)] sm:px-6"
            >
              <span
                class="flex h-8 w-9 shrink-0 items-center justify-center rounded-full text-sm font-semibold tabular-nums"
                :class="idx < 3 ? 'bg-[var(--color-primary)] text-white' : 'bg-[var(--color-surface)] text-[var(--color-steel)]'"
              >
                {{ entry.rankDisplay || entry.rankValue || idx + 1 }}
              </span>
              <div class="min-w-0 flex-1">
                <div class="truncate text-[15px] font-medium text-[var(--color-ink)]">
                  {{ entry.universityNameZh || entry.universityNameEn }}
                </div>
                <div class="mt-0.5 truncate text-xs text-[var(--color-stone)]">{{ entry.universityNameEn }}</div>
              </div>
              <span class="hidden text-xs text-[var(--color-steel)] sm:inline">{{ entry.country || '—' }}</span>
              <span class="hidden w-12 text-right text-xs tabular-nums text-[var(--color-stone)] md:inline">{{ entry.year }}</span>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" class="shrink-0 text-[var(--color-muted)] group-hover:text-[var(--color-ink)]" aria-hidden="true">
                <path d="m9 18 6-6-6-6" stroke-linecap="round" stroke-linejoin="round" />
              </svg>
            </NuxtLink>
          </div>

          <div v-else class="px-6 py-16 text-center text-[var(--color-steel)]">
            {{ $t('common.noData') }}
          </div>
        </div>
      </div>
    </AppSection>

    <!-- Quiet 24px white product tiles -->
    <AppSection>
      <div class="mb-9 max-w-2xl">
        <span class="eyebrow">Workflow</span>
        <h2 class="heading-md mt-2.5 text-[var(--color-ink)]">{{ $t('home.quickEntry') }}</h2>
        <p class="mt-3 text-[15px] leading-6 text-[var(--color-steel)]">{{ $t('home.quickEntrySub') }}</p>
      </div>

      <div class="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        <NuxtLink
          v-for="(entry, idx) in quickEntries"
          :key="entry.to"
          :to="localePath(entry.to)"
          class="quick-tile card-interactive group flex flex-col justify-between rounded-[var(--rounded-xxxl)] border border-[var(--color-hairline)] bg-[var(--color-canvas)] p-6"
        >
          <div>
            <div class="flex items-start justify-between">
              <svg v-if="entry.icon === 'compass'" class="h-12 w-12 text-[var(--color-ink)]" viewBox="0 0 48 48" fill="none" aria-hidden="true">
                <circle cx="24" cy="24" r="19" stroke="currentColor" stroke-width="1.5" />
                <circle cx="24" cy="24" r="12" stroke="currentColor" stroke-width="1.2" stroke-dasharray="3 4" />
                <path d="m30 18-3.5 8.5L18 30l3.5-8.5L30 18Z" stroke="currentColor" stroke-width="1.5" fill="white" />
              </svg>
              <svg v-else-if="entry.icon === 'bars'" class="h-12 w-12 text-[var(--color-ink)]" viewBox="0 0 48 48" fill="none" aria-hidden="true">
                <path d="M8 40h32M12 40V20M24 40V9M36 40V27" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" />
                <rect x="8" y="22" width="8" height="18" rx="2" stroke="currentColor" stroke-width="1.4" />
                <rect x="20" y="11" width="8" height="29" rx="2" stroke="currentColor" stroke-width="1.4" />
                <rect x="32" y="29" width="8" height="11" rx="2" stroke="currentColor" stroke-width="1.4" />
              </svg>
              <svg v-else-if="entry.icon === 'book'" class="h-12 w-12 text-[var(--color-ink)]" viewBox="0 0 48 48" fill="none" aria-hidden="true">
                <path d="M8 11h12c3 0 5 1 6 3 1-2 3-3 6-3h8v26h-9c-2.5 0-4 .8-5 2-1-1.2-2.5-2-5-2H8V11Z" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" />
                <path d="M26 14v26M12 17h9M12 22h9M31 17h5M31 22h5" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" />
              </svg>
              <svg v-else class="h-12 w-12 text-[var(--color-ink)]" viewBox="0 0 48 48" fill="none" aria-hidden="true">
                <rect x="9" y="7" width="30" height="34" rx="6" stroke="currentColor" stroke-width="1.5" />
                <path d="M16 17h13M16 24h10M16 31h8" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" />
                <circle cx="33" cy="29" r="6" fill="white" stroke="currentColor" stroke-width="1.4" />
                <path d="m30.5 29 1.8 1.8 3.2-3.4" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" />
              </svg>
              <span class="text-xs tabular-nums text-[var(--color-stone)]">0{{ idx + 1 }}</span>
            </div>
            <h3 class="card-title mt-7 text-[var(--color-ink)]">{{ entry.title }}</h3>
            <p class="mt-2 text-sm leading-6 text-[var(--color-steel)]">{{ entry.desc }}</p>
          </div>
          <div class="mt-6 flex items-center justify-between border-t border-[var(--color-hairline-soft)] pt-4 text-xs font-medium text-[var(--color-ink)]">
            <span>{{ $t('universities.viewDetail') }}</span>
            <span class="transition-transform group-hover:translate-x-0.5">→</span>
          </div>
        </NuxtLink>
      </div>
    </AppSection>
  </div>
</template>

<style scoped>
.hero-grid-fade {
  background-image: radial-gradient(rgba(10, 10, 10, 0.12) 1px, transparent 1px);
  background-size: 24px 24px;
  mask-image: radial-gradient(ellipse 70% 70% at 50% 40%, black 15%, transparent 80%);
  -webkit-mask-image: radial-gradient(ellipse 70% 70% at 50% 40%, black 15%, transparent 80%);
  opacity: 0.65;
}

.promo-story-card {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  border-radius: var(--rounded-hero);
  padding: 32px;
  background-color: #ff5530;
  background-image: radial-gradient(circle at 90% 5%, rgba(255, 222, 190, 0.34), transparent 42%);
  box-shadow: 0 0 22px rgba(255, 85, 48, 0.12);
}

@media (max-width: 767px) {
  .promo-story-card {
    padding: 26px;
  }
}
</style>
