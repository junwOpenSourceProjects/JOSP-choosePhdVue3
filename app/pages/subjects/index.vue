<script setup lang="ts">
import type { RankingSource, Subject } from '~/types'

const localePath = useLocalePath()
const { t } = useI18n()

useHead({ title: () => t('subjects.title') })

const $api = useApi()
const route = useRoute()
const router = useRouter()

const { data: subjects } = await useAsyncData<Subject[]>(
  'subjects',
  async () => {
    try { return await $api<Subject[]>('/api/v1/subjects') } catch { return [] }
  },
  { server: true, default: () => [] },
)

const { data: sources, pending, error: sourcesError, refresh } = await useAsyncData<RankingSource[]>(
  'subject-sources',
  async () => {
    const all: RankingSource[] = []
    let page = 1
    const size = 200
    while (true) {
      const res = await $api<PageResultLike>('/api/v1/sources', { query: { kind: 3, page, size } })
      if (!res.list?.length) break
      all.push(...res.list)
      if (all.length >= res.total || page >= 20) break
      page += 1
    }
    return all
  },
  { server: true, default: () => [] },
)

interface PageResultLike {
  list: RankingSource[]
  total: number
}

const subjectNameMap = computed(() => {
  const map: Record<string, { nameZh: string; nameEn: string }> = {}
  subjects.value?.forEach((s) => {
    map[s.slug] = { nameZh: s.nameZh, nameEn: s.nameEn }
  })
  return map
})

const ownerOrgs = computed(() => {
  const orgs = new Set(sources.value?.map((s) => s.ownerOrg) || [])
  return Array.from(orgs).sort()
})

const activeOrg = computed({
  get: () => (route.query.org as string) || (ownerOrgs.value[0] || ''),
  set: (v) => router.push({ query: { ...route.query, org: v } }),
})

const search = ref('')
const loadError = computed(() => Boolean(sourcesError.value))

const groupedSources = computed(() => {
  const q = search.value.trim().toLowerCase()
  return (sources.value || []).filter((s) => {
    // 输入关键词时跨全部机构搜索，避免用户搜到其他机构的学科却看到“暂无数据”
    if (!q && activeOrg.value && s.ownerOrg !== activeOrg.value) return false
    if (q) {
      const text = `${displayName(s)} ${displayEn(s)} ${s.nameZh} ${s.nameEn} ${s.ownerOrg}`.toLowerCase()
      return text.includes(q)
    }
    return true
  })
})

const SUBJECT_PARENT_RE = /^(qs|the|arwu|usnews|rur)-university-subject-rankings-/

// 后端 subjects 表中这 9 个学科的 nameZh 仍是英文 slug 原文，提供准确中文名避免卡片显示“软科Communication”
const SUBJECT_ZH_FALLBACK: Record<string, string> = {
  communication: '传播学',
  finance: '金融学',
  management: '管理学',
  oceanography: '海洋学',
  statistics: '统计学',
  multidisciplinary: '交叉综合学科',
  humanities: '人文学科',
  music: '音乐学',
  surgery: '外科学',
}

function extractSubjectSlug(sourceSlug: string): string {
  return sourceSlug.replace(SUBJECT_PARENT_RE, '')
}

function toTitleCase(raw: string): string {
  const small = new Set(['and', 'of', 'the', 'in', 'for', 'to', '&'])
  return raw
    .replace(/-/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .split(' ')
    .map((w, i) => (i > 0 && small.has(w.toLowerCase()) ? w.toLowerCase() : w.charAt(0).toUpperCase() + w.slice(1)))
    .join(' ')
}

function hasChinese(text?: string | null): boolean {
  return Boolean(text && /[一-鿿]/.test(text))
}

function displayName(source: RankingSource): string {
  const subjectSlug = extractSubjectSlug(source.slug)
  const subject = subjectNameMap.value[subjectSlug]
  if (subject?.nameZh?.trim() && hasChinese(subject.nameZh)) return subject.nameZh.trim()
  if (SUBJECT_ZH_FALLBACK[subjectSlug]) return SUBJECT_ZH_FALLBACK[subjectSlug]
  return source.nameZh
    .replace(/^U\.S\.\s*News\s*/i, '')
    .replace(/^QS\s*/i, '')
    .replace(/^THE\s*/i, '')
    .replace(/^ARWU\s*/i, '')
    .replace(/^软科\s*/i, '')
    .replace(/^RUR\s*/i, '')
    .replace(/学科排名$/g, '')
    .trim() || source.nameZh
}

function displayEn(source: RankingSource): string {
  const subjectSlug = extractSubjectSlug(source.slug)
  const subject = subjectNameMap.value[subjectSlug]
  if (subject?.nameEn?.trim() && subject.nameEn.toLowerCase() !== subjectSlug.toLowerCase()) {
    return toTitleCase(subject.nameEn.trim())
  }
  return toTitleCase(subjectSlug)
}
</script>

<template>
  <div class="container-page py-12 md:py-16">
    <AppPageHeader
      :title="$t('subjects.title')"
      :subtitle="$t('subjects.subtitle')"
      :eyebrow="$t('subjects.eyebrow')"
    />

    <div class="mb-8 rounded-[var(--rounded-xl)] border border-[var(--color-hairline)] bg-[var(--color-surface)] p-4 sm:p-5">
      <div class="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <p class="mb-2.5 text-xs font-semibold text-[var(--color-stone)]">{{ $t('subjects.selectOrg') }}</p>
          <div class="flex flex-wrap gap-2">
            <button
              v-for="org in ownerOrgs"
              :key="org"
              type="button"
              class="pill-tab"
              :class="{ 'pill-tab-active': activeOrg === org }"
              @click="activeOrg = org"
            >
              {{ org }}
            </button>
          </div>
        </div>

        <div class="relative w-full md:w-72 md:shrink-0">
          <svg class="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--color-stone)]" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="11" cy="11" r="8" /><path d="m21 21-4.35-4.35" stroke-linecap="round" /></svg>
          <input v-model="search" type="search" class="text-input bg-white pl-10 pr-8" :placeholder="$t('subjects.searchPlaceholder')">
          <button v-if="search" type="button" class="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--color-stone)]" aria-label="清空" @click="search = ''">×</button>
        </div>
      </div>
    </div>

    <div class="mb-5 flex items-center justify-between text-sm text-[var(--color-steel)]">
      <span v-if="search.trim()">{{ $t('common.search') }} “{{ search.trim() }}” · <strong class="font-medium text-[var(--color-ink)]">{{ $t('subjects.subjectCount', { count: groupedSources.length }) }}</strong></span>
      <span v-else-if="activeOrg">{{ activeOrg }} · <strong class="font-medium text-[var(--color-ink)]">{{ $t('subjects.subjectCount', { count: groupedSources.length }) }}</strong></span>
      <NuxtLink :to="localePath('/rankings?kind=3')" class="text-xs font-medium text-[var(--color-ink)] hover:underline">{{ $t('home.viewAllRankings') }} →</NuxtLink>
    </div>

    <div v-if="loadError" class="card-base py-16 text-center">
      <p class="text-lg font-semibold">{{ $t('common.errorTitle') }}</p>
      <AppButton variant="primary" class="mt-5" @click="refresh()">{{ $t('common.retry') }}</AppButton>
    </div>

    <div v-else-if="pending" class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <div v-for="i in 8" :key="i" class="card-base h-44 animate-pulse" />
    </div>

    <div v-else-if="!groupedSources.length" class="card-feature py-20 text-center text-[var(--color-steel)]">
      {{ $t('subjects.noData') }}
    </div>

    <div v-else class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      <NuxtLink
        v-for="(source, idx) in groupedSources"
        :key="source.id"
        :to="localePath(`/rankings/${source.id}`)"
        class="subject-tile group flex min-h-[188px] flex-col justify-between rounded-[var(--rounded-xl)] border border-[var(--color-hairline)] bg-white p-6 card-interactive"
      >
        <div class="flex items-start justify-between gap-4">
          <span class="font-mono text-xs font-medium tracking-wider text-[var(--color-stone)]">{{ String(idx + 1).padStart(2, '0') }}</span>
          <span class="flex h-8 w-8 items-center justify-center rounded-full border border-[var(--color-hairline)] text-[var(--color-steel)] transition-colors group-hover:border-[var(--color-ink)] group-hover:bg-[var(--color-ink)] group-hover:text-white">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17 17 7M8 7h9v9" /></svg>
          </span>
        </div>
        <div class="mt-5">
          <h3 class="card-title text-[var(--color-ink)]">{{ displayName(source) }}</h3>
          <p class="mt-1.5 line-clamp-2 text-[13px] leading-5 text-[var(--color-steel)]">{{ displayEn(source) }}</p>
        </div>
        <div class="mt-5 flex items-center justify-between border-t border-[var(--color-hairline-soft)] pt-3 text-xs text-[var(--color-stone)]">
          <span>{{ source.ownerOrg }}</span>
          <span class="text-[var(--color-slate)] opacity-0 transition-opacity group-hover:opacity-100">{{ $t('subjects.viewRanking') }} →</span>
        </div>
      </NuxtLink>
    </div>
  </div>
</template>
