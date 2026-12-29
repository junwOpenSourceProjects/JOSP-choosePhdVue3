<script setup lang="ts">
const localePath = useLocalePath()
</script>

<template>
  <div class="min-h-screen bg-[var(--color-surface)]">
    <header class="border-b border-[var(--color-hairline-soft)] bg-white/80 backdrop-blur">
      <div class="mx-auto flex h-16 max-w-6xl items-center justify-between px-5 sm:px-8">
        <NuxtLink :to="localePath('/')"><AppLogo /></NuxtLink>
        <NuxtLink :to="localePath('/')" class="text-xs font-medium text-[var(--color-steel)] hover:text-[var(--color-ink)]">← 返回首页</NuxtLink>
      </div>
    </header>

    <main class="mx-auto grid max-w-6xl items-stretch gap-6 px-5 py-10 sm:px-8 lg:grid-cols-[1fr_460px] lg:py-16">
      <aside class="relative hidden flex-col justify-between overflow-hidden rounded-[var(--rounded-hero)] bg-[var(--color-primary)] p-10 text-white lg:flex">
        <svg class="pointer-events-none absolute -bottom-16 -right-16 h-80 w-80 text-white/[0.07]" viewBox="0 0 240 240" fill="none" aria-hidden="true">
          <circle cx="120" cy="120" r="110" stroke="currentColor" stroke-width="1.5" />
          <circle cx="120" cy="120" r="80" stroke="currentColor" stroke-width="1.5" />
          <circle cx="120" cy="120" r="50" stroke="currentColor" stroke-width="1.5" />
        </svg>
        <div class="relative">
          <span class="text-xs font-semibold uppercase tracking-[0.16em] text-white/60">Evidence over guesswork</span>
          <h2 class="mt-6 max-w-md text-[40px] font-semibold leading-[1.18] tracking-[-0.03em]">把分散的榜单数据，变成清晰的选校判断。</h2>
          <p class="mt-5 max-w-md text-[15px] leading-7 text-white/65">登录后保存你的目标院校与申请优先级，随时回来继续比较导师方向和排名变化。</p>
        </div>

        <div class="relative mt-12 divide-y divide-white/10 border-t border-white/10 text-sm">
          <div class="flex items-center justify-between py-4"><span>跨榜单历史对照</span><span class="text-xs text-white/45">QS · THE · ARWU · USN</span></div>
          <div class="flex items-center justify-between py-4"><span>个人选校清单同步</span><span class="text-xs text-white/45">Priority & Notes</span></div>
          <div class="flex items-center justify-between py-4"><span>中英文院校检索</span><span class="text-xs text-white/45">7,000+ Universities</span></div>
        </div>
      </aside>

      <div class="rounded-[var(--rounded-xxl)] border border-[var(--color-hairline)] bg-white p-6 shadow-1 sm:p-10">
        <slot />
      </div>
    </main>
  </div>
</template>
