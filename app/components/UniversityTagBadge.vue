<script setup lang="ts">
import type { UniversityTag } from '~/types'

const props = defineProps<Props>()

interface Props {
  tag: UniversityTag
}

const dotStyle = computed(() => ({
  backgroundColor: props.tag.color || 'var(--color-stone)',
}))
</script>

<template>
  <span class="tag-chip" :title="tag.description || tag.nameZh">
    <span class="h-1.5 w-1.5 shrink-0 rounded-full" :style="dotStyle" />
    <span class="truncate">{{ tag.nameZh }}</span>
  </span>
</template>
