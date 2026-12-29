<script setup lang="ts">
const localePath = useLocalePath()
const { t } = useI18n()

useHead({ title: () => t('shortlist.title') })

const authStore = useAuthStore()
const shortlistStore = useShortlistStore()
const router = useRouter()

const loadError = ref('')

const loadShortlist = async () => {
  if (!authStore.isLoggedIn) return
  loadError.value = ''
  try {
    await shortlistStore.fetchShortlist()
  } catch {
    loadError.value = t('common.errorDesc')
  }
}

onMounted(loadShortlist)

const priorityLabel = (priority: number) => {
  const map: Record<number, string> = {
    1: t('universityDetail.priorityStrong'),
    2: t('universityDetail.priorityMedium'),
    3: t('universityDetail.priorityWeak'),
    4: t('universityDetail.priorityNone'),
  }
  return map[priority] || t('shortlist.unknown')
}

const priorityVariant = (priority: number): 'success' | 'new' | 'beta' | 'code' => {
  if (priority === 1) return 'new'
  if (priority === 2) return 'success'
  if (priority === 3) return 'beta'
  return 'code'
}

const activePriority = ref<number | 'all'>('all')
const sortedItems = computed(() => [...shortlistStore.items].sort((a, b) => a.priority - b.priority))
const visibleItems = computed(() =>
  activePriority.value === 'all'
    ? sortedItems.value
    : sortedItems.value.filter((item) => item.priority === activePriority.value),
)

const countByPriority = (value: number) => shortlistStore.items.filter((i) => i.priority === value).length

const removing = ref<Record<string, boolean>>({})
const remove = async (universityId: string) => {
  removing.value[universityId] = true
  try {
    await shortlistStore.removeFromShortlist(universityId)
  } catch (e) {
    useToast().add({ title: (e as Error)?.message || '移除失败', color: 'error', duration: 4000 })
  } finally {
    removing.value[universityId] = false
  }
}

const clearConfirmOpen = ref(false)
const clearing = ref(false)
const clearAll = async () => {
  clearing.value = true
  try {
    for (const item of [...shortlistStore.items]) await shortlistStore.removeFromShortlist(item.universityId)
  } catch (e) {
    useToast().add({ title: (e as Error)?.message || '清空失败', color: 'error', duration: 4000 })
  } finally {
    clearing.value = false
    clearConfirmOpen.value = false
  }
}

const compare = () => {
  const ids = sortedItems.value.slice(0, 3).map((i) => i.universityId).join(',')
  router.push(localePath(`/compare?ids=${ids}`))
}

const $api = useApi()
const exporting = ref(false)
const usage = ref<{ membership: string; exportMonthlyLimit: number } | null>(null)

const fetchUsage = async () => {
  try {
    usage.value = await $api<{ membership: string; exportMonthlyLimit: number }>('/api/v1/usage/me')
  } catch { /* optional usage info */ }
}

onMounted(() => { if (authStore.isLoggedIn) fetchUsage() })

const exportCsv = async () => {
  exporting.value = true
  try {
    const config = useRuntimeConfig()
    const token = useCookie<string | null>('choosephd_token', { default: () => null })
    const res = await fetch(`${config.public.apiBase}/shortlist/export`, {
      headers: { Authorization: `Bearer ${token.value}` },
    })
    if (!res.ok) {
      let msg = `导出失败 (HTTP ${res.status})`
      try {
        const err = await res.json()
        if (err?.message) msg = err.message
      } catch { /* non-JSON error body */ }
      useToast().add({ title: msg, color: 'error', duration: 5000 })
      return
    }
    const blob = await res.blob()
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `choosephd-shortlist-${new Date().toISOString().slice(0, 10)}.csv`
    a.click()
    URL.revokeObjectURL(url)
  } finally {
    exporting.value = false
  }
}
</script>

<template>
  <div class="container-page py-12 md:py-16">
    <AppPageHeader
      :title="$t('shortlist.title')"
      :subtitle="$t('shortlist.subtitle')"
      eyebrow="MY SHORTLIST"
    >
      <template #actions>
        <template v-if="shortlistStore.items.length">
          <AppButton
            v-if="usage?.membership === 'premium'"
            variant="secondary"
            size="sm"
            :disabled="exporting"
            @click="exportCsv"
          >
            {{ exporting ? '导出中…' : `导出 CSV` }}
          </AppButton>
          <AppButton variant="primary" size="sm" :disabled="shortlistStore.items.length < 2" @click="compare">
            {{ $t('shortlist.jumpCompare') }} ({{ Math.min(3, shortlistStore.items.length) }})
          </AppButton>
        </template>
      </template>
    </AppPageHeader>

    <div v-if="!authStore.isLoggedIn" class="card-base py-20 text-center">
      <p class="body-md text-[var(--color-charcoal)]">{{ $t('shortlist.loginCTA') }}</p>
      <AppButton variant="primary" class="mt-5" :to="localePath('/login?redirect=/shortlist')">{{ $t('auth.loginButton') }}</AppButton>
    </div>

    <div v-else-if="shortlistStore.loading" class="space-y-3">
      <div v-for="i in 4" :key="i" class="h-24 animate-pulse rounded-xl bg-[var(--color-surface)]" />
    </div>

    <div v-else-if="loadError" class="card-base py-16 text-center">
      <p class="text-sm text-[var(--color-steel)]">{{ loadError }}</p>
      <AppButton variant="secondary" class="mt-5" @click="loadShortlist">{{ $t('common.retry') }}</AppButton>
    </div>

    <div v-else-if="!shortlistStore.items.length" class="card-feature py-24 text-center">
      <div class="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-white text-[var(--color-ink)]">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M6 4h12v16l-6-4-6 4V4Z" stroke-linejoin="round" /></svg>
      </div>
      <p class="mt-4 text-lg font-semibold text-[var(--color-charcoal)]">{{ $t('shortlist.empty') }}</p>
      <AppButton variant="primary" class="mt-6" :to="localePath('/universities')">{{ $t('shortlist.browseUniversities') }}</AppButton>
    </div>

    <template v-else>
      <div class="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-[var(--rounded-xl)] border border-[var(--color-hairline)] bg-[var(--color-surface)] p-4">
        <div class="flex flex-wrap gap-2">
          <button type="button" class="pill-tab" :class="{ 'pill-tab-active': activePriority === 'all' }" @click="activePriority = 'all'">
            全部 · {{ shortlistStore.items.length }}
          </button>
          <button v-for="p in [1, 2, 3, 4]" :key="p" type="button" class="pill-tab" :class="{ 'pill-tab-active': activePriority === p }" @click="activePriority = p">
            {{ priorityLabel(p) }} · {{ countByPriority(p) }}
          </button>
        </div>
        <AppButton variant="tertiary" size="sm" @click="clearConfirmOpen = true">{{ $t('shortlist.clearAll') }}</AppButton>
      </div>

      <div v-if="!visibleItems.length" class="card-base py-14 text-center text-sm text-[var(--color-steel)]">
        当前优先级下暂无院校
      </div>

      <div v-else class="overflow-hidden rounded-[var(--rounded-xl)] border border-[var(--color-hairline)] bg-white">
        <div class="hidden grid-cols-[minmax(0,2fr)_minmax(0,2fr)_130px_110px] gap-4 border-b border-[var(--color-hairline)] bg-[var(--color-surface)] px-6 py-3 text-xs font-semibold text-[var(--color-steel)] md:grid">
          <span>院校</span>
          <span>选校备注</span>
          <span>申请优先级</span>
          <span class="text-right">操作</span>
        </div>
        <div class="divide-y divide-[var(--color-hairline-soft)]">
          <div v-for="(item, idx) in visibleItems" :key="item.universityId" class="grid items-center gap-4 px-5 py-5 transition-colors hover:bg-[var(--color-surface)] md:grid-cols-[minmax(0,2fr)_minmax(0,2fr)_130px_110px] md:px-6">
            <div class="flex items-start gap-4">
              <span class="mt-0.5 text-xs font-semibold tabular-nums text-[var(--color-stone)]">{{ String(idx + 1).padStart(2, '0') }}</span>
              <div class="min-w-0">
                <NuxtLink :to="localePath(`/universities/${item.universityId}`)" class="text-base font-semibold text-[var(--color-ink)] hover:underline">
                  {{ item.university?.nameZh || item.universityId }}
                </NuxtLink>
                <p class="mt-1 truncate text-xs text-[var(--color-steel)]">{{ item.university?.nameEn || '' }}<template v-if="item.university?.country"> · {{ item.university.country }}</template></p>
              </div>
            </div>
            <p class="line-clamp-2 text-sm leading-6 text-[var(--color-slate)] md:pr-4">{{ item.note || '—' }}</p>
            <div><AppBadge :variant="priorityVariant(item.priority)" :label="priorityLabel(item.priority)" /></div>
            <div class="flex items-center justify-end gap-2 md:justify-end">
              <AppButton variant="tertiary" size="sm" :disabled="removing[item.universityId]" @click="remove(item.universityId)">
                {{ removing[item.universityId] ? $t('shortlist.removing') : $t('shortlist.remove') }}
              </AppButton>
            </div>
          </div>
        </div>
      </div>

      <div class="mt-5 flex flex-wrap items-center justify-between gap-3 text-xs text-[var(--color-stone)]">
        <span>{{ $t('shortlist.countLabel', { count: shortlistStore.items.length }) }}</span>
        <NuxtLink v-if="usage?.membership !== 'premium'" :to="localePath('/pricing')" class="font-medium text-[var(--color-ink)] hover:underline">升级解锁 CSV 导出 →</NuxtLink>
      </div>
    </template>

    <UModal v-model:open="clearConfirmOpen" :title="$t('shortlist.clearAll')">
      <template #body>
        <p class="body-md text-[var(--color-charcoal)]">{{ $t('shortlist.confirmClear', { count: shortlistStore.items.length }) }}</p>
      </template>
      <template #footer>
        <div class="flex justify-end gap-3">
          <AppButton variant="tertiary" size="sm" :disabled="clearing" @click="clearConfirmOpen = false">{{ $t('common.cancel') }}</AppButton>
          <AppButton variant="primary" size="sm" :disabled="clearing" @click="clearAll">{{ clearing ? $t('shortlist.clearing') : $t('shortlist.confirmClearButton') }}</AppButton>
        </div>
      </template>
    </UModal>
  </div>
</template>
