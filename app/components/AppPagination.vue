<script setup lang="ts">
interface Props {
  page: number
  totalPages: number
}

const props = defineProps<Props>()

const emit = defineEmits<{
  'update:page': [value: number]
}>()

const items = computed<Array<number | string>>(() => {
  const total = Math.max(1, props.totalPages)
  const current = props.page
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1)

  const pages = new Set<number>([1, total, current - 1, current, current + 1])
  if (current <= 3) [2, 3, 4].forEach((n) => pages.add(n))
  if (current >= total - 2) [total - 3, total - 2, total - 1].forEach((n) => pages.add(n))

  const sorted = [...pages].filter((n) => n >= 1 && n <= total).sort((a, b) => a - b)
  const result: Array<number | string> = []
  sorted.forEach((n, idx) => {
    if (idx > 0 && n - (sorted[idx - 1] as number) > 1) result.push(`ellipsis-${n}`)
    result.push(n)
  })
  return result
})

const go = (value: number) => {
  if (value < 1 || value > props.totalPages || value === props.page) return
  emit('update:page', value)
}
</script>

<template>
  <nav v-if="totalPages > 1" class="mt-10 flex flex-wrap items-center justify-center gap-1.5" aria-label="分页">
    <button
      type="button"
      class="btn-tertiary btn-sm mr-2"
      :disabled="page <= 1"
      :aria-label="$t('common.previousPage')"
      @click="go(page - 1)"
    >
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 18-6-6 6-6" /></svg>
      <span class="hidden sm:inline">{{ $t('common.previousPage') }}</span>
    </button>

    <template v-for="item in items" :key="String(item)">
      <span v-if="typeof item === 'string'" class="px-1 text-sm text-[var(--color-stone)]">…</span>
      <button
        v-else
        type="button"
        class="flex h-9 min-w-9 items-center justify-center rounded-full px-2 text-sm font-medium tabular-nums transition-colors"
        :class="item === page
          ? 'bg-[var(--color-primary)] text-[var(--color-on-primary)]'
          : 'text-[var(--color-steel)] hover:bg-[var(--color-surface)] hover:text-[var(--color-ink)]'"
        :aria-current="item === page ? 'page' : undefined"
        @click="go(item)"
      >
        {{ item }}
      </button>
    </template>

    <button
      type="button"
      class="btn-tertiary btn-sm ml-2"
      :disabled="page >= totalPages"
      :aria-label="$t('common.nextPage')"
      @click="go(page + 1)"
    >
      <span class="hidden sm:inline">{{ $t('common.nextPage') }}</span>
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 18 6-6-6-6" /></svg>
    </button>
  </nav>
</template>
