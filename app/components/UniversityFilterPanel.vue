<script setup lang="ts">
import type { UniversityTag } from '~/types'

interface Option {
  label: string
  value: string
}

interface Props {
  continent: string
  country: string
  sortBy: string
  selectedTagIds: number[]
  continentOptions: Option[]
  sortOptions: Option[]
  countryOptions: string[]
  tagOptions: UniversityTag[]
  showHeader?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  showHeader: true,
})

const emit = defineEmits<{
  'continent-change': [value: string]
  'country-change': [value: string]
  'sort-change': [value: string]
  'tag-toggle': [tagId: number]
  reset: []
}>()

const activeCount = computed(() =>
  (props.continent ? 1 : 0) +
  (props.country ? 1 : 0) +
  (props.selectedTagIds.length) +
  (props.sortBy !== 'bestRank' ? 1 : 0),
)
</script>

<template>
  <div>
    <div v-if="showHeader" class="flex items-center justify-between px-5 py-4">
      <div class="flex items-center gap-2">
        <span class="text-sm font-semibold text-[var(--color-ink)]">{{ $t('universities.filterPanel') }}</span>
        <span v-if="activeCount" class="flex h-5 min-w-5 items-center justify-center rounded-full bg-[var(--color-primary)] px-1 text-[11px] font-semibold text-white">{{ activeCount }}</span>
      </div>
      <button v-if="activeCount" type="button" class="text-xs font-medium text-[var(--color-steel)] hover:text-[var(--color-ink)] hover:underline" @click="emit('reset')">
        {{ $t('universities.clearFilters') }}
      </button>
    </div>

    <div class="border-t border-[var(--color-hairline)] px-4 py-4">
      <p class="mb-2 px-2 text-xs font-semibold text-[var(--color-stone)]">{{ $t('universities.filterSort') }}</p>
      <button
        v-for="s in sortOptions"
        :key="s.value"
        type="button"
        class="sidebar-nav-item"
        :class="{ 'sidebar-nav-item-active': sortBy === s.value }"
        @click="emit('sort-change', s.value)"
      >
        <span>{{ s.label }}</span>
        <span class="flex h-4 w-4 items-center justify-center rounded-full border" :class="sortBy === s.value ? 'border-[var(--color-ink)] bg-[var(--color-ink)]' : 'border-[var(--color-hairline)]'">
          <span v-if="sortBy === s.value" class="h-1.5 w-1.5 rounded-full bg-white" />
        </span>
      </button>
    </div>

    <div class="border-t border-[var(--color-hairline)] px-4 py-4">
      <p class="mb-2 px-2 text-xs font-semibold text-[var(--color-stone)]">{{ $t('universities.filterContinent') }}</p>
      <button
        type="button"
        class="sidebar-nav-item"
        :class="{ 'sidebar-nav-item-active': !continent }"
        @click="continent && emit('continent-change', continent)"
      >
        {{ $t('universities.allContinents') }}
      </button>
      <button
        v-for="c in continentOptions"
        :key="c.value"
        type="button"
        class="sidebar-nav-item"
        :class="{ 'sidebar-nav-item-active': continent === c.value }"
        @click="emit('continent-change', c.value)"
      >
        <span>{{ c.label }}</span>
        <span v-if="continent === c.value" class="text-xs font-semibold text-[var(--color-ink)]">✓</span>
      </button>

      <div v-if="continent" class="mt-3 px-1">
        <label for="filter-country-select" class="mb-1.5 block px-1 text-xs text-[var(--color-steel)]">{{ $t('universities.filterCountry') }}</label>
        <select
          id="filter-country-select"
          :value="country"
          class="text-input"
          @change="emit('country-change', ($event.target as HTMLSelectElement).value)"
        >
          <option value="">{{ $t('universities.allCountries') }}</option>
          <option v-for="c in countryOptions" :key="c" :value="c">{{ c }}</option>
        </select>
      </div>
    </div>

    <div v-if="tagOptions.length" class="border-t border-[var(--color-hairline)] px-4 py-4">
      <p class="mb-2 px-2 text-xs font-semibold text-[var(--color-stone)]">{{ $t('universities.filterTag') }}</p>
      <div class="max-h-[260px] space-y-0.5 overflow-y-auto pr-1">
        <button
          v-for="tag in tagOptions"
          :key="tag.id"
          type="button"
          class="sidebar-nav-item"
          :class="{ 'sidebar-nav-item-active': selectedTagIds.includes(tag.id) }"
          @click="emit('tag-toggle', tag.id)"
        >
          <span class="flex min-w-0 items-center gap-2.5">
            <span
              class="flex h-4 w-4 shrink-0 items-center justify-center rounded-[4px] border"
              :class="selectedTagIds.includes(tag.id) ? 'border-[var(--color-ink)] bg-[var(--color-ink)] text-white' : 'border-[#cfd4dc] bg-white'"
            >
              <svg v-if="selectedTagIds.includes(tag.id)" width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" aria-hidden="true"><path d="m5 12 4 4L19 6" stroke-linecap="round" stroke-linejoin="round" /></svg>
            </span>
            <span class="truncate text-[13px]">{{ tag.nameZh }}</span>
          </span>
        </button>
      </div>
    </div>
  </div>
</template>
