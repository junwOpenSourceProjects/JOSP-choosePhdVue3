<script setup lang="ts">
interface Stat {
  value: string
  label: string
}

interface Props {
  stats: Stat[]
}

defineProps<Props>()
</script>

<template>
  <dl class="grid grid-cols-2 md:grid-cols-4">
    <div
      v-for="(stat, idx) in stats"
      :key="idx"
      class="flex flex-col px-4 py-4 sm:px-8 md:py-2"
      :class="[
        idx > 0 ? 'md:border-l md:border-[var(--color-hairline)]' : '',
        idx % 2 === 1 ? 'border-l border-[var(--color-hairline)] md:border-l' : '',
      ]"
    >
      <dt class="order-2 mt-2 text-sm text-[var(--color-steel)]">{{ stat.label }}</dt>
      <dd class="heading-lg order-1 tabular-nums text-[var(--color-ink)]">{{ stat.value }}</dd>
    </div>
  </dl>
</template>
