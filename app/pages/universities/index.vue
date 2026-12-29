<script setup lang="ts">
import type { PageResult, University, UniversityTag } from '~/types'

const { t } = useI18n()
const localePath = useLocalePath()

useHead({ title: () => t('universities.title') })

const $api = useApi()
const authStore = useAuthStore()
const shortlistStore = useShortlistStore()
const route = useRoute()
const router = useRouter()

const keywordInput = ref((route.query.keyword as string) || '')
const keyword = ref((route.query.keyword as string) || '')
const continent = ref((route.query.continent as string) || '')
const country = ref((route.query.country as string) || '')
const sortBy = ref((route.query.sortBy as string) || 'bestRank')
const selectedTagIds = ref<number[]>(parseTagIds(route.query.tagIds))
const page = ref(Number(route.query.page) || 1)
const pageSize = 20
const layout = ref<'grid' | 'table'>('grid')
const mobileFiltersOpen = ref(false)

function parseTagIds(value: unknown): number[] {
  if (!value) return []
  if (Array.isArray(value)) return value.map(Number).filter(Boolean)
  return String(value).split(',').map(Number).filter(Boolean)
}

const continentOptions = [
  { label: '北美', value: '北美洲' },
  { label: '欧洲', value: '欧洲' },
  { label: '亚洲', value: '亚洲' },
  { label: '大洋洲', value: '大洋洲' },
  { label: '非洲', value: '非洲' },
  { label: '南美', value: '南美洲' },
]

const sortOptions = [
  { label: '排名优先', value: 'bestRank' },
  { label: '名称 A-Z', value: 'name' },
]

const continentLabel = computed(() => continentOptions.find((c) => c.value === continent.value)?.label || continent.value)

const syncQuery = () => {
  const query: Record<string, string | undefined> = {
    ...(keyword.value ? { keyword: keyword.value } : {}),
    ...(continent.value ? { continent: continent.value } : {}),
    ...(country.value ? { country: country.value } : {}),
    ...(sortBy.value !== 'bestRank' ? { sortBy: sortBy.value } : {}),
    ...(selectedTagIds.value.length ? { tagIds: selectedTagIds.value.join(',') } : {}),
    page: page.value > 1 ? String(page.value) : undefined,
  }
  router.replace({ query })
}

const { data: result, pending, error, refresh } = await useAsyncData<PageResult<University>>(
  () => `universities-${keyword.value}-${continent.value}-${country.value}-${sortBy.value}-${selectedTagIds.value.join('-')}-${page.value}`,
  () => $api<PageResult<University>>('/api/v1/universities', {
    query: {
      ...(keyword.value ? { keyword: keyword.value } : {}),
      ...(continent.value ? { continent: continent.value } : {}),
      ...(country.value ? { country: country.value } : {}),
      ...(selectedTagIds.value.length ? { tagIds: selectedTagIds.value.join(',') } : {}),
      sortBy: sortBy.value,
      page: page.value,
      size: pageSize,
    },
  }),
  {
    server: true,
    watch: [keyword, continent, country, sortBy, page, selectedTagIds],
    default: () => ({ list: [], total: 0, page: 1, size: pageSize, pages: 0 }),
  },
)

const { data: tagOptions } = await useAsyncData<UniversityTag[]>(
  'university-tags',
  async () => {
    try { return await $api<UniversityTag[]>('/api/v1/university-tags') } catch { return [] }
  },
  { server: false, default: () => [] },
)

const { data: countryOptions } = await useAsyncData<string[]>(
  () => `countries-${continent.value}`,
  async () => {
    try {
      return await $api<string[]>('/api/v1/universities/countries', {
        query: continent.value ? { continent: continent.value } : {},
      })
    } catch {
      return []
    }
  },
  { server: false, watch: [continent], default: () => [] },
)

const totalPages = computed(() => result.value ? Math.max(1, Math.ceil(result.value.total / pageSize)) : 1)

watch(() => route.query, (q) => {
  keywordInput.value = (q.keyword as string) || ''
  keyword.value = (q.keyword as string) || ''
  continent.value = (q.continent as string) || ''
  country.value = (q.country as string) || ''
  sortBy.value = (q.sortBy as string) || 'bestRank'
  selectedTagIds.value = parseTagIds(q.tagIds)
  page.value = Number(q.page) || 1
})

const onSearch = (q: string) => {
  keyword.value = q
  page.value = 1
  syncQuery()
}

const onContinentChange = (value: string) => {
  continent.value = continent.value === value ? '' : value
  country.value = ''
  page.value = 1
  syncQuery()
}

const onCountryChange = (value: string) => {
  country.value = value
  page.value = 1
  syncQuery()
}

const onSortChange = (value: string) => {
  sortBy.value = value
  page.value = 1
  syncQuery()
}

const onTagToggle = (tagId: number) => {
  const idx = selectedTagIds.value.indexOf(tagId)
  if (idx >= 0) selectedTagIds.value.splice(idx, 1)
  else selectedTagIds.value.push(tagId)
  page.value = 1
  syncQuery()
}

const resetFilters = () => {
  keywordInput.value = ''
  keyword.value = ''
  continent.value = ''
  country.value = ''
  sortBy.value = 'bestRank'
  selectedTagIds.value = []
  page.value = 1
  mobileFiltersOpen.value = false
  syncQuery()
}

const onPageUpdate = (value: number) => {
  page.value = value
  syncQuery()
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

const selectedTags = computed(() =>
  (tagOptions.value || []).filter((tag) => selectedTagIds.value.includes(tag.id)),
)

const adding = ref<Record<string, boolean>>({})
const added = ref<Record<string, boolean>>({})

const addToShortlist = async (uni: University) => {
  if (!authStore.isLoggedIn) {
    await navigateTo(localePath(`/login?redirect=${encodeURIComponent(route.fullPath)}`))
    return
  }
  adding.value[uni.urlId] = true
  try {
    await shortlistStore.addToShortlist({ universityId: uni.urlId, priority: 2 })
    added.value[uni.urlId] = true
  } finally {
    adding.value[uni.urlId] = false
  }
}

const tableColumns = [
  { key: 'position', label: '序位', width: '72px' },
  { key: 'nameZh', label: '院校名称' },
  { key: 'country', label: '国家 / 地区' },
  { key: 'tags', label: '标签' },
  { key: 'action', label: '', align: 'right' as const, width: '130px' },
]
</script>

<template>
  <div class="container-page py-12 md:py-16">
    <AppPageHeader
      :title="$t('universities.title')"
      :subtitle="$t('universities.subtitle')"
      :eyebrow="$t('universities.eyebrow')"
    />

    <div class="grid items-start gap-8 lg:grid-cols-[236px_minmax(0,1fr)]">
      <!-- Desktop filter rail -->
      <aside class="filter-rail sticky top-24 hidden overflow-hidden lg:block">
        <UniversityFilterPanel
          :continent="continent"
          :country="country"
          :sort-by="sortBy"
          :selected-tag-ids="selectedTagIds"
          :continent-options="continentOptions"
          :sort-options="sortOptions"
          :country-options="countryOptions || []"
          :tag-options="tagOptions || []"
          @continent-change="onContinentChange"
          @country-change="onCountryChange"
          @sort-change="onSortChange"
          @tag-toggle="onTagToggle"
          @reset="resetFilters"
        />
      </aside>

      <div class="min-w-0">
        <!-- Search & toolbar -->
        <div class="flex flex-col gap-3 sm:flex-row sm:items-center">
          <AppSearchPill v-model="keywordInput" class="flex-1" @search="onSearch" />
          <div class="flex items-center gap-2.5 self-end sm:self-auto">
            <button
              type="button"
              class="btn-tertiary btn-sm lg:hidden"
              :aria-expanded="mobileFiltersOpen"
              @click="mobileFiltersOpen = !mobileFiltersOpen"
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M4 6h16M7 12h10M10 18h4" /></svg>
              {{ $t('common.filter') }}
            </button>
            <div class="segmented-control" role="group" :aria-label="$t('universities.viewGrid')">
              <button
                type="button"
                class="segmented-item"
                :class="{ 'segmented-item-active': layout === 'grid' }"
                :aria-label="$t('universities.viewGrid')"
                @click="layout = 'grid'"
              >
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="3" width="7" height="7" rx="1.5" /><rect x="3" y="14" width="7" height="7" rx="1.5" /><rect x="14" y="14" width="7" height="7" rx="1.5" /></svg>
                <span class="hidden sm:inline">{{ $t('universities.viewGrid') }}</span>
              </button>
              <button
                type="button"
                class="segmented-item"
                :class="{ 'segmented-item-active': layout === 'table' }"
                :aria-label="$t('universities.viewTable')"
                @click="layout = 'table'"
              >
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01" /></svg>
                <span class="hidden sm:inline">{{ $t('universities.viewTable') }}</span>
              </button>
            </div>
          </div>
        </div>

        <div v-if="mobileFiltersOpen" class="filter-rail mt-4 overflow-hidden lg:hidden">
          <UniversityFilterPanel
            :continent="continent"
            :country="country"
            :sort-by="sortBy"
            :selected-tag-ids="selectedTagIds"
            :continent-options="continentOptions"
            :sort-options="sortOptions"
            :country-options="countryOptions || []"
            :tag-options="tagOptions || []"
            @continent-change="onContinentChange"
            @country-change="onCountryChange"
            @sort-change="onSortChange"
            @tag-toggle="onTagToggle"
            @reset="resetFilters"
          />
          <div class="border-t border-[var(--color-hairline)] p-4">
            <AppButton variant="primary" class="w-full" @click="mobileFiltersOpen = false">{{ $t('common.save') }}</AppButton>
          </div>
        </div>

        <!-- Result summary & active filters -->
        <div class="mt-5 mb-5 flex flex-wrap items-center justify-between gap-3">
          <div class="flex flex-wrap items-center gap-2 text-sm text-[var(--color-steel)]">
            <span class="font-medium text-[var(--color-ink)] tabular-nums">{{ $t('universities.resultCount', { total: (result?.total || 0).toLocaleString() }) }}</span>
            <span v-if="!pending" class="text-[var(--color-muted)]">·</span>
            <span v-if="keyword" class="tag-chip">
              “{{ keyword }}”
              <button type="button" class="text-[var(--color-stone)] hover:text-[var(--color-ink)]" aria-label="移除关键词" @click="onSearch('')">×</button>
            </span>
            <button v-if="continent" type="button" class="tag-chip hover:border-[var(--color-ink)]" @click="onContinentChange(continent)">
              {{ continentLabel }} ×
            </button>
            <button v-if="country" type="button" class="tag-chip hover:border-[var(--color-ink)]" @click="onCountryChange('')">
              {{ country }} ×
            </button>
            <button
              v-for="tag in selectedTags"
              :key="tag.id"
              type="button"
              class="tag-chip hover:border-[var(--color-ink)]"
              @click="onTagToggle(tag.id)"
            >
              {{ tag.nameZh }} ×
            </button>
          </div>
          <button
            v-if="keyword || continent || country || selectedTagIds.length || sortBy !== 'bestRank'"
            type="button"
            class="text-xs font-medium text-[var(--color-steel)] hover:text-[var(--color-ink)] hover:underline"
            @click="resetFilters"
          >
            {{ $t('common.reset') }}
          </button>
        </div>

        <!-- Error -->
        <div v-if="error && !pending" class="card-base py-16 text-center">
          <div class="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-[var(--color-error-bg)] text-[var(--color-error)]">!</div>
          <h2 class="heading-sm">{{ $t('universities.loadErrorTitle') }}</h2>
          <p class="mt-2 text-sm text-[var(--color-steel)]">{{ $t('universities.loadErrorDesc') }}</p>
          <AppButton variant="primary" class="mt-6" @click="refresh()">{{ $t('common.retry') }}</AppButton>
        </div>

        <!-- Loading -->
        <div v-else-if="pending" :class="layout === 'grid' ? 'grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3' : 'space-y-2'">
          <div v-for="i in 9" :key="i" :class="layout === 'grid' ? 'card-base h-56 animate-pulse' : 'h-16 animate-pulse rounded-lg bg-[var(--color-surface)]'" />
        </div>

        <!-- Empty -->
        <div v-else-if="!result?.list.length" class="card-feature py-20 text-center">
          <p class="text-lg font-semibold text-[var(--color-ink)]">{{ $t('universities.noResults') }}</p>
          <p class="mt-2 text-sm text-[var(--color-steel)]">{{ $t('universities.noResultsHint') }}</p>
          <AppButton variant="secondary" size="sm" class="mt-6" @click="resetFilters">{{ $t('universities.clearFilters') }}</AppButton>
        </div>

        <!-- Grid -->
        <div v-else-if="layout === 'grid'" class="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          <article
            v-for="(uni, idx) in result.list"
            :key="uni.urlId"
            class="card-base card-interactive flex min-h-[226px] flex-col p-5"
          >
            <div class="flex items-center justify-between gap-3 text-xs text-[var(--color-steel)]">
              <span class="truncate font-medium text-[var(--color-slate)]">{{ uni.country || '—' }}<template v-if="uni.region"> · {{ uni.region }}</template></span>
              <span
                v-if="sortBy === 'bestRank'"
                class="rounded-full px-2 py-0.5 text-xs font-semibold tabular-nums"
                :class="((page - 1) * pageSize + idx) < 3 ? 'bg-[var(--color-primary)] text-white' : 'bg-[var(--color-surface)] text-[var(--color-ink)]'"
              >
                #{{ (page - 1) * pageSize + idx + 1 }}
              </span>
            </div>

            <NuxtLink :to="localePath(`/universities/${uni.urlId}`)" class="mt-3 block group">
              <h3 class="text-[19px] font-semibold leading-[1.38] tracking-[-0.01em] text-[var(--color-ink)] transition-colors group-hover:underline">
                {{ uni.nameZh }}
              </h3>
              <p class="mt-1.5 line-clamp-2 text-[13px] leading-5 text-[var(--color-steel)]">{{ uni.nameEn }}</p>
            </NuxtLink>

            <div v-if="uni.tags?.length" class="mb-4 mt-3 flex flex-wrap items-center gap-1.5">
              <UniversityTagBadge v-for="tag in uni.tags.slice(0, 2)" :key="tag.id" :tag="tag" />
              <span v-if="uni.tags.length > 2" class="text-xs text-[var(--color-stone)]">+{{ uni.tags.length - 2 }}</span>
            </div>

            <div class="mt-auto flex items-center justify-between gap-2 border-t border-[var(--color-hairline-soft)] pt-3.5">
              <NuxtLink :to="localePath(`/universities/${uni.urlId}`)" class="text-xs font-medium text-[var(--color-steel)] hover:text-[var(--color-ink)]">
                {{ $t('universities.viewDetail') }} →
              </NuxtLink>
              <button
                type="button"
                class="btn-tertiary btn-sm min-w-[86px]"
                :class="added[uni.urlId] ? '!border-[#bfe8d4] !bg-[var(--color-success-bg)] !text-[var(--color-success-text)]' : ''"
                :disabled="adding[uni.urlId] || added[uni.urlId]"
                @click="addToShortlist(uni)"
              >
                {{ adding[uni.urlId] ? $t('universities.adding') : added[uni.urlId] ? '✓ ' + $t('universityDetail.added') : '+ ' + $t('universities.addToShortlist') }}
              </button>
            </div>
          </article>
        </div>

        <!-- Table -->
        <AppDataTable v-else :columns="tableColumns" :rows="result.list" min-width="820px">
          <template #position="{ index }">
            <span class="font-semibold tabular-nums text-[var(--color-steel)]">#{{ (page - 1) * pageSize + index + 1 }}</span>
          </template>
          <template #nameZh="{ row }">
            <NuxtLink :to="localePath(`/universities/${row.urlId}`)" class="block font-medium text-[var(--color-ink)] hover:underline">{{ row.nameZh }}</NuxtLink>
            <span class="mt-0.5 block text-xs text-[var(--color-stone)]">{{ row.nameEn }}</span>
          </template>
          <template #country="{ row }">
            <span class="text-[var(--color-slate)]">{{ row.country || '—' }}<template v-if="row.region"> · {{ row.region }}</template></span>
          </template>
          <template #tags="{ row }">
            <div class="flex flex-wrap gap-1">
              <UniversityTagBadge v-for="tag in (row.tags || []).slice(0, 2)" :key="tag.id" :tag="tag" />
              <span v-if="!(row.tags || []).length" class="text-[var(--color-stone)]">—</span>
            </div>
          </template>
          <template #action="{ row }">
            <AppButton variant="tertiary" size="sm" :disabled="adding[row.urlId] || added[row.urlId]" @click="addToShortlist(row)">
              {{ added[row.urlId] ? $t('universityDetail.added') : $t('universities.addToShortlist') }}
            </AppButton>
          </template>
        </AppDataTable>

        <AppPagination :page="page" :total-pages="totalPages" @update:page="onPageUpdate" />
      </div>
    </div>
  </div>
</template>
