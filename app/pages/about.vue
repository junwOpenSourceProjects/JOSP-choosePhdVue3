<script setup lang="ts">
const { t } = useI18n()
const localePath = useLocalePath()
useHead({ title: t('footer.about') })
</script>

<template>
  <div class="container-page py-14 md:py-20">
    <div class="max-w-4xl">
      <span class="eyebrow">About choosePhd</span>
      <h1 class="mt-4 text-[36px] font-semibold leading-tight tracking-[-0.03em] md:text-[48px]">{{ $t('footer.about') }}</h1>
      <p class="mt-5 max-w-2xl text-lg leading-8 text-[var(--color-steel)]">choosePhd 是一个数据驱动的博士选校决策平台，致力于为全球博士申请者提供透明、可比较、可追溯的院校排名数据。</p>
    </div>

    <div class="mt-12 grid gap-6 lg:grid-cols-3">
      <div class="card-feature lg:col-span-2">
        <h2 class="heading-sm">我们的使命</h2>
        <p class="mt-4 text-base leading-8 text-[var(--color-charcoal)]">让每一个博士申请都建立在可靠数据之上。我们相信，选校决策不应依赖碎片化的信息和主观经验，而应基于全面、可比较、可追溯的公开数据。排名只是坐标系，导师匹配、研究方向与资金条件同样重要。</p>
        <div class="mt-7 flex flex-wrap gap-3">
          <AppButton variant="primary" :to="localePath('/rankings')">浏览榜单</AppButton>
          <AppButton variant="secondary" :to="localePath('/universities')">进入院校库</AppButton>
        </div>
      </div>
      <div class="rounded-[var(--rounded-hero)] bg-[var(--color-primary)] p-8 text-white">
        <p class="text-xs font-semibold uppercase tracking-[0.14em] text-white/55">Data Coverage</p>
        <div class="mt-7 space-y-5">
          <div><div class="text-3xl font-semibold tabular-nums">7,000+</div><div class="mt-1 text-xs text-white/60">全球院校覆盖</div></div>
          <div><div class="text-3xl font-semibold tabular-nums">270+</div><div class="mt-1 text-xs text-white/60">公开榜单与学科榜单源</div></div>
        </div>
      </div>
    </div>

    <div class="mt-6 rounded-[var(--rounded-xl)] border border-[var(--color-hairline)] bg-white p-7 sm:p-10">
      <div class="prose-doc max-w-3xl">
        <h2>数据来源与处理原则</h2>
        <p>我们整合了 QS World University Rankings、US News Global Universities、ARWU (Shanghai Ranking)、THE World University Rankings、CSRankings 等多个公开榜单，覆盖综合排名、学科排名、地区排名和历年趋势数据。</p>
        <ul>
          <li>所有排名数据均来自官方公开发布或公开可检索的榜单结果。</li>
          <li>我们不对原始名次进行主观加权或人为改写，仅提供跨榜单的聚合、筛选与可视化呈现。</li>
          <li>不同榜单采用的指标权重不同，平台鼓励用户横向对照而非只看单一数字。</li>
        </ul>
        <h2>如何联系我们</h2>
        <p>如有数据勘误、合作意向或使用建议，请访问<NuxtLink :to="localePath('/contact')" class="!text-[var(--color-ink)]">联系我们</NuxtLink>页面，或发送邮件至 contact@choosephd.com。</p>
      </div>
    </div>
  </div>
</template>
