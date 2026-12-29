<script setup lang="ts">
interface Props {
  inverted?: boolean
  size?: 'md' | 'lg'
}

withDefaults(defineProps<Props>(), {
  inverted: false,
  size: 'md',
})
</script>

<template>
  <span class="inline-flex items-center gap-2.5 select-none">
    <span
      class="flex shrink-0 items-center justify-center rounded-[9px]"
      :class="[
        size === 'lg' ? 'h-10 w-10' : 'h-8 w-8',
        inverted ? 'bg-white text-[var(--color-ink)]' : 'bg-[var(--color-primary)] text-white',
      ]"
      aria-hidden="true"
    >
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
        <path d="m3.5 9.5 8.5-4 8.5 4-8.5 4-8.5-4Z" fill="currentColor" />
        <path d="M6.5 11.5v4.8c0 1.2 2.5 2.7 5.5 2.7s5.5-1.5 5.5-2.7v-4.8" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" opacity="0.85" />
      </svg>
    </span>
    <span
      class="font-semibold tracking-[-0.035em]"
      :class="[size === 'lg' ? 'text-2xl' : 'text-[21px]', inverted ? 'text-white' : 'text-[var(--color-ink)]']"
    >
      choosePhd
    </span>
  </span>
</template>
