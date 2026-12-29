<script setup lang="ts">
const localePath = useLocalePath()
const { t } = useI18n()

useHead({ title: () => t('auth.profile') })

const authStore = useAuthStore()

onMounted(() => {
  if (!authStore.isLoggedIn) navigateTo(localePath('/login?redirect=/profile'))
})

const membershipLabel = computed(() => {
  const m = authStore.user?.membership
  return m === 'premium' ? '高级版' : m === 'standard' ? '标准版' : '免费版'
})
</script>

<template>
  <div class="container-page py-12 md:py-16">
    <AppPageHeader :title="$t('auth.profile')" subtitle="查看账号信息并管理你的选校数据。" eyebrow="ACCOUNT" />

    <div v-if="!authStore.isLoggedIn" class="card-base py-20 text-center">
      <p class="body-md text-[var(--color-charcoal)]">{{ $t('auth.loginPrompt') }}</p>
      <AppButton variant="primary" class="mt-5" :to="localePath('/login?redirect=/profile')">{{ $t('auth.loginButton') }}</AppButton>
    </div>

    <div v-else class="grid max-w-4xl gap-6 md:grid-cols-[1.2fr_1fr]">
      <AppCard>
        <div class="flex items-center gap-5">
          <div class="flex h-16 w-16 items-center justify-center rounded-full bg-[var(--color-primary)] text-lg font-semibold text-white">
            {{ authStore.user?.username?.slice(0, 2).toUpperCase() || 'ME' }}
          </div>
          <div>
            <h2 class="heading-sm">{{ authStore.user?.username }}</h2>
            <div class="mt-2 flex items-center gap-2">
              <AppBadge variant="beta" :label="membershipLabel" />
              <span class="text-xs text-[var(--color-stone)]">{{ authStore.user?.role }}</span>
            </div>
          </div>
        </div>
        <div class="mt-7 flex flex-wrap gap-3 border-t border-[var(--color-hairline)] pt-6">
          <AppButton variant="primary" size="sm" :to="localePath('/shortlist')">{{ $t('auth.myShortlist') }}</AppButton>
          <AppButton variant="secondary" size="sm" :to="localePath('/pricing')">查看升级方案</AppButton>
        </div>
      </AppCard>

      <AppCard variant="feature" class="flex flex-col justify-between">
        <div>
          <h3 class="text-lg font-semibold">账号会话</h3>
          <p class="mt-2 text-sm leading-6 text-[var(--color-steel)]">退出后将清除当前设备上的登录令牌，不影响服务器端保存的选校清单。</p>
        </div>
        <AppButton variant="secondary" size="sm" class="mt-6 self-start" @click="authStore.logout()">{{ $t('auth.logout') }}</AppButton>
      </AppCard>
    </div>
  </div>
</template>
