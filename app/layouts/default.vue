<script setup lang="ts">
const auth = useAuthStore()
const router = useRouter()
const route = useRoute()
const { locale, locales, setLocale, t } = useI18n()
const localePath = useLocalePath()

const onLogout = () => {
  auth.logout()
  closeMobileMenu()
  router.push(localePath('/'))
}

const goSearch = () => {
  router.push(localePath('/universities'))
}

const switchLocale = (code: string) => {
  setLocale(code as 'zh-CN' | 'en-US' | 'ja-JP' | 'ko-KR')
}

const mobileMenuOpen = ref(false)
const toggleMobileMenu = () => { mobileMenuOpen.value = !mobileMenuOpen.value }
const closeMobileMenu = () => { mobileMenuOpen.value = false }

const navItems = computed(() => [
  { to: '/', labelKey: 'nav.home', exact: true },
  { to: '/rankings', labelKey: 'nav.rankings', exact: false },
  { to: '/universities', labelKey: 'nav.universities', exact: false },
  { to: '/subjects', labelKey: 'nav.subjects', exact: false },
  { to: '/compare', labelKey: 'nav.compare', exact: false },
].map((item) => ({ ...item, label: t(item.labelKey) })))

const isNavActive = (to: string, exact = false) => {
  const target = localePath(to)
  const current = route.path.replace(/\/$/, '')
  return exact ? current === target : current === target || current.startsWith(`${target}/`)
}

watch(() => route.fullPath, closeMobileMenu)
watch(mobileMenuOpen, (open) => {
  if (process.client) document.documentElement.style.overflow = open ? 'hidden' : ''
})
onUnmounted(() => {
  if (process.client) document.documentElement.style.overflow = ''
})

const localeShortNames: Record<string, string> = {
  'zh-CN': '中文',
  'en-US': 'EN',
  'ja-JP': 'JA',
  'ko-KR': 'KO',
}
</script>

<template>
  <div class="flex min-h-screen flex-col bg-[var(--color-canvas)] text-[var(--color-ink)]">
    <header class="sticky top-0 z-50 h-[68px] border-b border-[var(--color-hairline-soft)] bg-[var(--color-canvas)]/95 backdrop-blur-md">
      <div class="container-page flex h-full items-center justify-between gap-4">
        <div class="flex min-w-0 items-center gap-8 xl:gap-10">
          <NuxtLink :to="localePath('/')" aria-label="choosePhd 首页" class="shrink-0">
            <AppLogo />
          </NuxtLink>

          <nav class="hidden items-center gap-6 text-[14px] lg:flex xl:gap-7" aria-label="主导航">
            <NuxtLink
              v-for="item in navItems"
              :key="item.to"
              :to="localePath(item.to)"
              class="relative flex h-[68px] items-center whitespace-nowrap transition-colors"
              :class="isNavActive(item.to, item.exact)
                ? 'font-medium text-[var(--color-ink)]'
                : 'text-[var(--color-slate)] hover:text-[var(--color-ink)]'"
            >
              {{ $t(item.labelKey) }}
              <span
                v-if="isNavActive(item.to, item.exact)"
                class="absolute bottom-0 left-0 right-0 h-[2px] bg-[var(--color-ink)]"
              />
            </NuxtLink>
            <NuxtLink
              v-if="auth.isAdmin"
              :to="localePath('/admin/scrape-audit')"
              class="flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium transition-colors"
              :class="isNavActive('/admin')
                ? 'bg-[var(--color-primary)] text-white'
                : 'bg-[var(--color-surface)] text-[var(--color-slate)] hover:text-[var(--color-ink)]'"
            >
              {{ $t('nav.admin') }}
            </NuxtLink>
          </nav>
        </div>

        <div class="flex shrink-0 items-center gap-2 sm:gap-2.5">
          <button
            type="button"
            class="btn-icon-circular lg:hidden"
            aria-label="菜单"
            :aria-expanded="mobileMenuOpen"
            @click="toggleMobileMenu"
          >
            <svg v-if="!mobileMenuOpen" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round">
              <line x1="4" y1="7" x2="20" y2="7" />
              <line x1="4" y1="12" x2="20" y2="12" />
              <line x1="4" y1="17" x2="20" y2="17" />
            </svg>
            <svg v-else width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>

          <label class="relative hidden h-9 items-center rounded-full border border-[var(--color-hairline)] bg-[var(--color-canvas)] pl-2.5 text-xs text-[var(--color-slate)] sm:flex">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true">
              <circle cx="12" cy="12" r="9" />
              <path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18" />
            </svg>
            <select
              :value="locale"
              aria-label="语言"
              class="h-full cursor-pointer appearance-none border-none bg-transparent pl-1.5 pr-5 text-xs font-medium outline-none"
              @change="switchLocale(($event.target as HTMLSelectElement).value)"
            >
              <option v-for="l in locales" :key="l.code" :value="l.code">
                {{ localeShortNames[l.code] || l.code }}
              </option>
            </select>
            <svg class="pointer-events-none absolute right-2" width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>
          </label>

          <button
            type="button"
            aria-label="搜索院校"
            class="btn-icon-circular"
            @click="goSearch"
          >
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round">
              <circle cx="11" cy="11" r="8" />
              <path d="m21 21-4.35-4.35" />
            </svg>
          </button>

          <template v-if="auth.isLoggedIn">
            <NuxtLink :to="localePath('/shortlist')" class="btn-tertiary btn-sm hidden md:inline-flex">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 4h12v16l-6-4-6 4V4Z" /></svg>
              {{ $t('nav.shortlist') }}
            </NuxtLink>
            <NuxtLink
              :to="localePath('/profile')"
              class="ml-0.5 flex h-9 w-9 items-center justify-center rounded-full border border-[var(--color-hairline)] bg-[var(--color-primary)] text-xs font-semibold text-white"
              :title="auth.user?.username"
            >
              {{ auth.user?.username?.slice(0, 2).toUpperCase() || 'ME' }}
            </NuxtLink>
            <button type="button" class="hidden px-1.5 text-[13px] text-[var(--color-steel)] hover:text-[var(--color-ink)] xl:block" @click="onLogout">
              {{ $t('nav.logout') }}
            </button>
          </template>

          <template v-else>
            <AppButton variant="secondary" size="sm" :to="localePath('/login')" class="hidden sm:inline-flex">{{ $t('nav.login') }}</AppButton>
            <AppButton variant="primary" size="sm" :to="localePath('/register')">{{ $t('nav.register') }}</AppButton>
          </template>
        </div>
      </div>
    </header>

    <!-- Mobile drawer -->
    <Transition name="drawer-fade">
      <div v-if="mobileMenuOpen" class="fixed inset-0 z-40 lg:hidden" @click="closeMobileMenu">
        <div class="absolute inset-0 bg-black/35 backdrop-blur-[1px]" />
        <div class="absolute bottom-0 left-0 right-0 top-[68px] overflow-y-auto border-t border-[var(--color-hairline)] bg-[var(--color-canvas)]" @click.stop>
          <nav class="container-page flex flex-col py-5">
            <NuxtLink
              v-for="item in navItems"
              :key="item.to"
              :to="localePath(item.to)"
              class="sidebar-nav-item text-base"
              :class="{ 'sidebar-nav-item-active': isNavActive(item.to, item.exact) }"
            >
              {{ $t(item.labelKey) }}
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="m9 18 6-6-6-6" /></svg>
            </NuxtLink>
            <NuxtLink :to="localePath('/shortlist')" class="sidebar-nav-item text-base" @click="closeMobileMenu">
              {{ $t('nav.shortlist') }}
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="m9 18 6-6-6-6" /></svg>
            </NuxtLink>

            <template v-if="auth.isAdmin">
              <div class="mt-4 border-t border-[var(--color-hairline)] pt-4">
                <p class="mb-2 px-3 text-xs font-semibold uppercase tracking-wider text-[var(--color-stone)]">管理后台</p>
                <NuxtLink :to="localePath('/admin/scrape-audit')" class="sidebar-nav-item" @click="closeMobileMenu">{{ $t('admin.scrapeAudit') }}</NuxtLink>
                <NuxtLink :to="localePath('/admin/university-tags')" class="sidebar-nav-item" @click="closeMobileMenu">标签管理</NuxtLink>
                <NuxtLink :to="localePath('/admin/import')" class="sidebar-nav-item" @click="closeMobileMenu">数据导入</NuxtLink>
              </div>
            </template>

            <div class="mt-5 flex flex-wrap items-center gap-3 border-t border-[var(--color-hairline)] pt-5 sm:hidden">
              <select
                :value="locale"
                aria-label="语言"
                class="text-input w-auto min-w-[130px]"
                @change="switchLocale(($event.target as HTMLSelectElement).value)"
              >
                <option v-for="l in locales" :key="l.code" :value="l.code">{{ l.name ?? l.code }}</option>
              </select>
              <AppButton v-if="auth.isLoggedIn" variant="tertiary" size="sm" @click="onLogout">{{ $t('nav.logout') }}</AppButton>
              <template v-else>
                <AppButton variant="secondary" size="sm" :to="localePath('/login')">{{ $t('nav.login') }}</AppButton>
                <AppButton variant="primary" size="sm" :to="localePath('/register')">{{ $t('nav.register') }}</AppButton>
              </template>
            </div>
          </nav>
        </div>
      </div>
    </Transition>

    <main class="flex-1">
      <slot />
    </main>

    <footer class="bg-[var(--color-footer-bg)] text-[var(--color-on-dark)]">
      <div class="container-page py-16 md:py-20">
        <div class="grid grid-cols-1 gap-12 sm:grid-cols-2 lg:grid-cols-12 lg:gap-8">
          <div class="lg:col-span-4">
            <NuxtLink :to="localePath('/')" class="inline-flex">
              <AppLogo inverted size="lg" />
            </NuxtLink>
            <p class="mt-5 max-w-sm text-sm leading-6 text-[var(--color-muted)]">{{ $t('footer.brand') }}</p>
            <div class="mt-6 flex items-center gap-2 text-xs text-[var(--color-muted)]">
              <span class="inline-block h-2 w-2 rounded-full bg-[#1ba673]" />
              <span>QS · US News · ARWU · THE · CSRankings</span>
            </div>
          </div>

          <div class="lg:col-span-2">
            <h4 class="mb-4 text-sm font-medium text-white">发现院校</h4>
            <ul class="space-y-1 text-sm text-[var(--color-muted)]">
              <li><NuxtLink :to="localePath('/universities')" class="block py-1 hover:text-white">全球院校库</NuxtLink></li>
              <li><NuxtLink :to="localePath('/rankings')" class="block py-1 hover:text-white">权威榜单</NuxtLink></li>
              <li><NuxtLink :to="localePath('/subjects')" class="block py-1 hover:text-white">学科排名</NuxtLink></li>
            </ul>
          </div>

          <div class="lg:col-span-2">
            <h4 class="mb-4 text-sm font-medium text-white">{{ $t('footer.tools') }}</h4>
            <ul class="space-y-1 text-sm text-[var(--color-muted)]">
              <li><NuxtLink :to="localePath('/compare')" class="block py-1 hover:text-white">{{ $t('nav.compare') }}</NuxtLink></li>
              <li><NuxtLink :to="localePath('/shortlist')" class="block py-1 hover:text-white">{{ $t('nav.shortlist') }}</NuxtLink></li>
              <li><NuxtLink :to="localePath('/pricing')" class="block py-1 hover:text-white">升级方案</NuxtLink></li>
            </ul>
          </div>

          <div class="lg:col-span-2">
            <h4 class="mb-4 text-sm font-medium text-white">选校指南</h4>
            <ul class="space-y-1 text-sm text-[var(--color-muted)]">
              <li><NuxtLink :to="localePath('/articles/phd-application-guide-2026')" class="block py-1 hover:text-white">PhD 申请指南</NuxtLink></li>
              <li><NuxtLink :to="localePath('/articles/qs-vs-usnews-which-to-trust')" class="block py-1 hover:text-white">榜单怎么选</NuxtLink></li>
              <li><NuxtLink :to="localePath('/articles/china-phd-vs-overseas-phd')" class="block py-1 hover:text-white">国内 vs 海外</NuxtLink></li>
            </ul>
          </div>

          <div class="lg:col-span-2">
            <h4 class="mb-4 text-sm font-medium text-white">{{ $t('footer.account') }}</h4>
            <ul class="space-y-1 text-sm text-[var(--color-muted)]">
              <li><NuxtLink :to="localePath('/about')" class="block py-1 hover:text-white">{{ $t('footer.about') }}</NuxtLink></li>
              <li><NuxtLink :to="localePath('/contact')" class="block py-1 hover:text-white">{{ $t('footer.contact') }}</NuxtLink></li>
              <li><NuxtLink :to="localePath('/profile')" class="block py-1 hover:text-white">{{ $t('nav.profile') }}</NuxtLink></li>
            </ul>
          </div>
        </div>

        <div class="mt-14 flex flex-col justify-between gap-3 border-t border-[#262626] pt-6 text-xs text-[var(--color-muted)] sm:flex-row sm:items-center">
          <span>&copy; {{ new Date().getFullYear() }} choosePhd. All rights reserved.</span>
          <div class="flex items-center gap-5">
            <NuxtLink :to="localePath('/privacy')" class="hover:text-white">{{ $t('footer.privacy') }}</NuxtLink>
            <NuxtLink :to="localePath('/terms')" class="hover:text-white">{{ $t('footer.terms') }}</NuxtLink>
          </div>
        </div>
      </div>
    </footer>
  </div>
</template>

<style scoped>
.drawer-fade-enter-active,
.drawer-fade-leave-active {
  transition: opacity 180ms ease;
}

.drawer-fade-enter-from,
.drawer-fade-leave-to {
  opacity: 0;
}
</style>
