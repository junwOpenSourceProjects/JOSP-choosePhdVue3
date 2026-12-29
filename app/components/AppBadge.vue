<script setup lang="ts">
interface Props {
  variant?: 'success' | 'new' | 'beta' | 'code' | 'neutral'
  label: string
}

const props = withDefaults(defineProps<Props>(), {
  variant: 'neutral',
})

const classes = computed(() => {
  const map = {
    success: 'badge badge-success',
    new: 'badge badge-new',
    beta: 'badge badge-beta',
    code: 'badge badge-code',
    neutral: 'badge badge-neutral',
  }
  return map[props.variant]
})
</script>

<template>
  <span :class="classes">
    {{ label }}
  </span>
</template>
