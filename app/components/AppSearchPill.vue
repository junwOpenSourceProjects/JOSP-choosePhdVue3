<script setup lang="ts">
interface Props {
  placeholder?: string
  buttonLabel?: string
}

const props = withDefaults(defineProps<Props>(), {
  placeholder: '',
  buttonLabel: '',
})

const { t } = useI18n()
const query = defineModel<string>('modelValue', { default: '' })

const emit = defineEmits<{
  search: [query: string]
}>()

const onSearch = () => {
  emit('search', query.value.trim())
}

const clearSearch = () => {
  query.value = ''
  emit('search', '')
}
</script>

<template>
  <form class="search-pill" role="search" @submit.prevent="onSearch">
    <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" class="shrink-0 text-[var(--color-steel)]" aria-hidden="true">
      <circle cx="11" cy="11" r="8" />
      <path d="m21 21-4.35-4.35" />
    </svg>
    <input
      v-model="query"
      type="search"
      :placeholder="props.placeholder || t('universities.searchPlaceholder')"
      class="min-w-0 flex-1 border-none bg-transparent text-[15px] text-[var(--color-ink)] outline-none [appearance:none] [&::-webkit-search-cancel-button]:hidden"
      :aria-label="t('common.search')"
    >
    <button
      v-if="query"
      type="button"
      class="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[var(--color-steel)] hover:bg-[var(--color-surface-soft)] hover:text-[var(--color-ink)]"
      :aria-label="$t('common.reset')"
      @click="clearSearch"
    >
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
        <path d="M18 6 6 18M6 6l12 12" />
      </svg>
    </button>
    <button type="submit" class="btn-primary min-h-9 shrink-0 px-4 py-1.5 text-[13px]">
      {{ props.buttonLabel || t('common.search') }}
    </button>
  </form>
</template>
