<script setup lang="ts">
interface Props {
  contained?: boolean
  padded?: boolean
  class?: string
}

const props = withDefaults(defineProps<Props>(), {
  contained: true,
  padded: true,
  class: '',
})
</script>

<template>
  <section :class="[props.padded ? 'py-[var(--spacing-section)] md:py-[var(--spacing-section-lg)]' : '', props.class]">
    <div v-if="props.contained" class="container-page">
      <slot />
    </div>
    <slot v-else />
  </section>
</template>
