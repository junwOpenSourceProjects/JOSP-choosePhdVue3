<script setup lang="ts">
interface Props {
  title: string
  subtitle?: string
  eyebrow?: string
}

withDefaults(defineProps<Props>(), {
  subtitle: '',
  eyebrow: '',
})
</script>

<template>
  <div class="page-header">
    <div class="page-header-copy">
      <span v-if="eyebrow" class="eyebrow">{{ eyebrow }}</span>
      <h1 class="heading-lg">{{ title }}</h1>
      <p v-if="subtitle" class="subtitle">{{ subtitle }}</p>
    </div>
    <div v-if="$slots.actions" class="flex flex-wrap items-center gap-3">
      <slot name="actions" />
    </div>
  </div>
</template>
