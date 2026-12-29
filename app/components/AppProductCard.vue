<script setup lang="ts">
interface Props {
  color: 'coral' | 'magenta' | 'blue' | 'purple' | 'photo'
  title: string
  tagline: string
  category?: string
  badge?: string
  to?: string
}

const props = withDefaults(defineProps<Props>(), {
  category: '',
  badge: '',
  to: undefined,
})

const colorClass = computed(() => {
  const map = {
    coral: 'product-tone-coral',
    magenta: 'product-tone-magenta',
    blue: 'product-tone-blue',
    purple: 'product-tone-purple',
    photo: 'product-tone-photo',
  }
  return map[props.color]
})

const brandMark = computed(() => {
  const key = `${props.title} ${props.tagline}`.toLowerCase()
  if (/u\.?s\.?\s*news/.test(key) || key.includes('usnews')) return 'USN'
  if (/\bqs\b|qs 世界|qs世界/.test(key)) return 'QS'
  if (/\bthe\b|泰晤士/.test(key)) return 'THE'
  if (key.includes('arwu') || key.includes('软科') || key.includes('上海排名')) return 'ARWU'
  if (key.includes('csrankings')) return 'CS'
  if (key.includes('menggy')) return 'MG'
  const org = props.tagline.trim()
  if (/^[a-z0-9 .-]{2,6}$/i.test(org)) return org.toUpperCase()
  return org.slice(0, 2).toUpperCase() || 'IDX'
})

const markSizeClass = computed(() => brandMark.value.length >= 4 ? 'product-mark-sm' : 'product-mark-lg')
const component = computed(() => (props.to ? resolveComponent('NuxtLink') : 'div'))
</script>

<template>
  <component
    :is="component"
    :to="to"
    :class="['product-identity-card group', colorClass]"
  >
    <svg
      class="pointer-events-none absolute -right-12 top-16 h-56 w-56 text-white/[0.13]"
      viewBox="0 0 220 220"
      fill="none"
      aria-hidden="true"
    >
      <circle cx="110" cy="110" r="98" stroke="currentColor" stroke-width="1.2" />
      <circle cx="110" cy="110" r="72" stroke="currentColor" stroke-width="1.2" />
      <circle cx="110" cy="110" r="46" stroke="currentColor" stroke-width="1.2" />
      <path d="M12 110h196M110 12v196" stroke="currentColor" stroke-width="1" stroke-dasharray="4 6" />
    </svg>

    <div class="relative flex items-center justify-between gap-3">
      <span class="truncate text-[11px] font-semibold uppercase tracking-[0.14em] text-white/80">
        {{ category || 'UNIVERSITY RANKING' }}
      </span>
      <span class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/30 bg-white/10 text-white transition-colors group-hover:bg-white group-hover:text-[var(--color-ink)]">
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M7 17 17 7M8 7h9v9" />
        </svg>
      </span>
    </div>

    <div v-if="badge" class="absolute right-16 top-4">
      <AppBadge variant="new" :label="badge" />
    </div>

    <div class="relative mt-auto pt-14">
      <div :class="['mb-5 font-semibold leading-none tracking-[-0.04em] text-white', markSizeClass]">
        {{ brandMark }}
      </div>
      <h3 class="card-title line-clamp-2 text-white">{{ title }}</h3>
      <p class="mt-2 truncate text-[13px] text-white/75">{{ tagline || '—' }}</p>
    </div>

    <div v-if="$slots.action" class="relative mt-4">
      <slot name="action" />
    </div>
  </component>
</template>

<style scoped>
.product-identity-card {
  position: relative;
  display: flex;
  min-height: 320px;
  flex-direction: column;
  overflow: hidden;
  border-radius: var(--rounded-hero);
  padding: 26px 28px 28px;
  text-decoration: none;
  isolation: isolate;
  transition: transform 180ms ease, box-shadow 180ms ease;
}

.product-identity-card:hover {
  transform: translateY(-2px);
  box-shadow: var(--shadow-level-3);
}

.product-tone-coral {
  background-color: #ff5530;
  background-image: radial-gradient(circle at 85% 18%, rgba(255, 220, 170, 0.3), transparent 46%), linear-gradient(155deg, rgba(255, 255, 255, 0) 45%, rgba(145, 28, 0, 0.22) 100%);
}

.product-tone-magenta {
  background-color: #ea5ec1;
  background-image: radial-gradient(circle at 85% 18%, rgba(255, 214, 244, 0.34), transparent 46%), linear-gradient(155deg, rgba(255, 255, 255, 0) 45%, rgba(123, 24, 101, 0.2) 100%);
}

.product-tone-blue {
  background-color: #1456f0;
  background-image: radial-gradient(circle at 85% 18%, rgba(125, 211, 252, 0.36), transparent 46%), linear-gradient(155deg, rgba(255, 255, 255, 0) 45%, rgba(12, 35, 130, 0.28) 100%);
}

.product-tone-purple {
  background-color: #9333ea;
  background-image: radial-gradient(circle at 85% 18%, rgba(232, 184, 255, 0.32), transparent 46%), linear-gradient(155deg, rgba(255, 255, 255, 0) 45%, rgba(76, 18, 134, 0.24) 100%);
}

.product-tone-photo {
  background-color: #0a0a0a;
  background-image: radial-gradient(circle at 85% 18%, rgba(90, 98, 112, 0.48), transparent 48%);
}

.product-mark-lg {
  font-size: 64px;
}

.product-mark-sm {
  font-size: 48px;
}

@media (max-width: 767px) {
  .product-identity-card {
    min-height: 280px;
    min-width: 270px;
    scroll-snap-align: start;
  }

  .product-mark-lg {
    font-size: 54px;
  }

  .product-mark-sm {
    font-size: 42px;
  }
}
</style>
