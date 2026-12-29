<script setup lang="ts">
interface Props {
  variant?: 'primary' | 'secondary' | 'tertiary' | 'link'
  size?: 'md' | 'sm'
  to?: string | object
  href?: string
  disabled?: boolean
  type?: 'button' | 'submit'
}

const props = withDefaults(defineProps<Props>(), {
  variant: 'primary',
  size: 'md',
  type: 'button',
  to: undefined,
  href: undefined,
  disabled: false,
})

const emit = defineEmits<{
  click: [event: MouseEvent]
}>()

const component = computed(() => {
  if (props.href) return 'a'
  if (props.to) return resolveComponent('NuxtLink')
  return 'button'
})

const isExternal = computed(() => {
  return !!props.href || (typeof props.to === 'string' && /^https?:\/\//.test(props.to))
})

const classes = computed(() => {
  if (props.variant === 'link') {
    return 'btn-link'
  }

  const sizeClass = props.size === 'sm' ? 'btn-sm' : 'btn-md'
  const variantMap = {
    primary: 'btn-primary',
    secondary: 'btn-secondary',
    tertiary: 'btn-tertiary',
  }

  return `${sizeClass} ${variantMap[props.variant]}`
})

const onClick = (event: MouseEvent) => {
  if (props.disabled) {
    event.preventDefault()
    return
  }
  emit('click', event)
}
</script>

<template>
  <component
    :is="component"
    :to="component !== 'a' && !isExternal ? to : undefined"
    :href="href || (isExternal && typeof to === 'string' ? to : undefined)"
    :target="isExternal ? '_blank' : undefined"
    :rel="isExternal ? 'noopener noreferrer' : undefined"
    :disabled="component === 'button' ? disabled : undefined"
    :aria-disabled="component !== 'button' && disabled ? 'true' : undefined"
    :type="component === 'button' ? type : undefined"
    :class="classes"
    @click="onClick"
  >
    <slot />
  </component>
</template>
