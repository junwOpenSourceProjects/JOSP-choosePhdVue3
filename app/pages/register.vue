<script setup lang="ts">
import { getApiErrorMessage } from '~/utils/error'

const { t } = useI18n()
const localePath = useLocalePath()

useHead({ title: t('auth.register') })
definePageMeta({ layout: 'centered' })

const router = useRouter()
const authStore = useAuthStore()

if (authStore.isLoggedIn) await navigateTo(localePath('/'))

const username = ref('')
const password = ref('')
const confirmPassword = ref('')
const loading = ref(false)
const error = ref('')

const submit = async () => {
  if (!username.value || !password.value) {
    error.value = t('auth.registerError')
    return
  }
  if (password.value !== confirmPassword.value) {
    error.value = '两次输入的密码不一致'
    return
  }
  loading.value = true
  error.value = ''
  try {
    await authStore.register({ username: username.value, password: password.value })
    await authStore.login({ username: username.value, password: password.value })
    await router.push(localePath('/'))
  } catch (err) {
    error.value = getApiErrorMessage(err) || t('auth.registerError')
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div class="mb-8">
    <span class="eyebrow">Create account</span>
    <h1 class="heading-md mt-3 text-[var(--color-ink)]">创建免费账号</h1>
    <p class="mt-2 text-sm text-[var(--color-steel)]">解锁院校排名查看与个人选校清单。</p>
  </div>

  <form class="space-y-4" @submit.prevent="submit">
    <div>
      <label for="username" class="mb-2 block text-sm font-medium text-[var(--color-charcoal)]">{{ $t('auth.username') }}</label>
      <input id="username" v-model="username" type="text" class="text-input !h-11" :placeholder="$t('auth.username')" autocomplete="username" required>
    </div>
    <div>
      <label for="password" class="mb-2 block text-sm font-medium text-[var(--color-charcoal)]">{{ $t('auth.password') }}</label>
      <input id="password" v-model="password" type="password" class="text-input !h-11" placeholder="••••••••" autocomplete="new-password" required>
    </div>
    <div>
      <label for="confirmPassword" class="mb-2 block text-sm font-medium text-[var(--color-charcoal)]">{{ $t('auth.confirmPassword') }}</label>
      <input id="confirmPassword" v-model="confirmPassword" type="password" class="text-input !h-11" placeholder="••••••••" autocomplete="new-password" required>
    </div>

    <div v-if="error" class="rounded-lg border border-[#f4c7c2] bg-[var(--color-error-bg)] px-4 py-3 text-sm text-[var(--color-error)]" role="alert">{{ error }}</div>

    <AppButton variant="primary" type="submit" class="w-full" :disabled="loading">
      {{ loading ? $t('common.loading') : $t('auth.registerButton') }}
    </AppButton>
    <p class="text-center text-xs text-[var(--color-stone)]">注册即表示你同意平台服务条款与隐私政策</p>
  </form>

  <div class="mt-6 border-t border-[var(--color-hairline-soft)] pt-5 text-center text-sm text-[var(--color-steel)]">
    {{ $t('auth.hasAccount') }}
    <NuxtLink :to="localePath('/login')" class="ml-1 font-medium text-[var(--color-brand-blue-deep)] hover:underline">{{ $t('auth.goLogin') }}</NuxtLink>
  </div>
</template>
