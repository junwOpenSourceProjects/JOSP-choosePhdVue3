<script setup lang="ts">
const localePath = useLocalePath()
const authStore = useAuthStore()

useHead({ title: '升级方案 · choosePhd' })

const plans = computed(() => [
  {
    name: '免费版',
    nameEn: 'FREE',
    price: '¥0',
    period: '永久免费',
    cta: authStore.isLoggedIn ? '浏览院校库' : '免费开始使用',
    ctaVariant: 'secondary' as const,
    highlight: false,
    to: authStore.isLoggedIn ? localePath('/universities') : localePath('/register'),
    features: [
      '每页 30 条院校结果',
      '每日 500 次数据查询',
      '支持 3 所院校横向对比',
      '查看基础院校信息',
      '5 年精度趋势图',
    ],
  },
  {
    name: '标准版',
    nameEn: 'STANDARD',
    price: '¥29',
    period: '/月',
    cta: '联系升级标准版',
    ctaVariant: 'secondary' as const,
    highlight: false,
    href: 'mailto:contact@choosephd.com?subject=choosePhd%20标准版升级咨询',
    features: [
      '每页 100 条院校结果',
      '每日 5,000 次数据查询',
      '10 所院校对比能力',
      '完整排名直接查看',
      '按年精度排名趋势图',
      '无 IP 限制',
    ],
  },
  {
    name: '高级版',
    nameEn: 'PREMIUM',
    price: '¥49',
    period: '/月',
    cta: '联系升级高级版',
    ctaVariant: 'tertiary' as const,
    highlight: true,
    href: 'mailto:contact@choosephd.com?subject=choosePhd%20高级版升级咨询',
    features: [
      '包含标准版全部能力',
      '选校清单 CSV 一键导出',
      '每月 20 次导出额度',
      '导出含院校、国家与各榜单排名',
      '适合顾问批量整理选校方案',
    ],
  },
])
</script>

<template>
  <div class="container-page py-14 md:py-20">
    <div class="mx-auto max-w-3xl text-center">
      <span class="eyebrow">Plans & Pricing</span>
      <h1 class="heading-lg mt-4">选择适合你的研究深度</h1>
      <p class="subtitle mx-auto mt-4 max-w-2xl text-[var(--color-steel)]">日常查询与基础对比免费使用；需要完整排名、更高额度或批量导出时再升级。</p>
      <div class="mt-6 flex justify-center">
        <span class="pill-tab">按月订阅 · 在线支付即将开放</span>
      </div>
    </div>

    <div class="mx-auto mt-12 grid max-w-6xl grid-cols-1 items-stretch gap-6 md:grid-cols-3">
      <div
        v-for="plan in plans"
        :key="plan.name"
        class="relative flex flex-col justify-between p-7 sm:p-8"
        :class="plan.highlight
          ? 'rounded-[var(--rounded-hero)] bg-[var(--color-primary)] text-white shadow-3'
          : 'rounded-[var(--rounded-xl)] border border-[var(--color-hairline)] bg-white text-[var(--color-ink)]'"
      >
        <div>
          <div class="flex items-center justify-between">
            <span :class="['text-xs font-semibold tracking-[0.15em]', plan.highlight ? 'text-white/65' : 'text-[var(--color-stone)]']">{{ plan.nameEn }}</span>
            <span v-if="plan.highlight" class="badge badge-new">推荐</span>
          </div>

          <h2 class="mt-5 text-2xl font-semibold">{{ plan.name }}</h2>
          <div class="mt-5 flex items-baseline gap-1.5">
            <span class="display-lg tabular-nums">{{ plan.price }}</span>
            <span :class="['text-sm', plan.highlight ? 'text-white/65' : 'text-[var(--color-steel)]']">{{ plan.period }}</span>
          </div>

          <div :class="['my-6 border-t', plan.highlight ? 'border-white/15' : 'border-[var(--color-hairline)]']" />

          <ul class="space-y-3.5 text-sm leading-6">
            <li v-for="feat in plan.features" :key="feat" class="flex items-start gap-2.5" :class="plan.highlight ? 'text-white/85' : 'text-[var(--color-charcoal)]'">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="mt-1 shrink-0" :class="plan.highlight ? 'text-white' : 'text-[var(--color-success-text)]'"><path d="m5 12 4 4L19 6" stroke-linecap="round" stroke-linejoin="round" /></svg>
              <span>{{ feat }}</span>
            </li>
          </ul>
        </div>

        <div class="mt-8">
          <AppButton
            :variant="plan.ctaVariant"
            class="w-full"
            :to="'to' in plan ? plan.to : undefined"
            :href="'href' in plan ? plan.href : undefined"
          >
            {{ plan.cta }}
          </AppButton>
          <p v-if="plan.highlight" class="mt-3 text-center text-[11px] text-white/50">具体开通与续费方式以邮件确认为准</p>
        </div>
      </div>
    </div>

    <!-- Coral promo CTA card -->
    <div class="mt-16 flex flex-col items-start justify-between gap-8 rounded-[var(--rounded-hero)] bg-[var(--color-brand-coral)] p-8 text-white md:flex-row md:items-center md:p-14">
      <div class="max-w-2xl">
        <p class="text-xs font-semibold uppercase tracking-[0.14em] text-white/80">For Consultants & Teams</p>
        <h2 class="mt-3 text-[28px] font-semibold leading-tight md:text-[36px]">需要机构批量选校方案或数据合作？</h2>
        <p class="mt-3 text-sm leading-6 text-white/85">告诉我们团队规模与使用场景，我们会协助你评估合适的方案与数据授权方式。</p>
      </div>
      <AppButton variant="tertiary" href="mailto:contact@choosephd.com" class="shrink-0">contact@choosephd.com →</AppButton>
    </div>
  </div>
</template>
