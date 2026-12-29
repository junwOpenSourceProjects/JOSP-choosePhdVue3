<script setup lang="ts">
import { getApiErrorMessage } from '~/utils/error'

const { t } = useI18n()
const localePath = useLocalePath()

useHead({ title: t('auth.login') })
definePageMeta({ layout: 'centered' })

const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()

if (authStore.isLoggedIn) await navigateTo(localePath('/'))

const username = ref('')
const password = ref('')
const loading = ref(false)
const error = ref('')

const submit = async () => {
  if (!username.value || !password.value) {
    error.value = t('auth.loginError')
    return
  }
  loading.value = true
  error.value = ''
  try {
    await authStore.login({ username: username.value, password: password.value })
    const rawRedirect = String(route.query.redirect || '')
    const redirect = rawRedirect.startsWith('/') && !rawRedirect.startsWith('//') ? rawRedirect : localePath('/')
    await router.push(redirect)
  } catch (err) {
    error.value = getApiErrorMessage(err) || t('auth.loginError')
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div class="mb-8">
    <span class="eyebrow">Welcome back</span>
    <h1 class="heading-md mt-3 text-[var(--color-ink)]">{{ $t('auth.login') }} choosePhd</h1>
    <p class="mt-2 text-sm text-[var(--color-steel)]">继续查看完整排名与已保存的选校清单。</p>
  </div>

  <form class="space-y-5" @submit.prevent="submit">
    <div>
      <label for="username" class="mb-2 block text-sm font-medium text-[var(--color-charcoal)]">{{ $t('auth.username') }}</label>
      <input id="username" v-model="username" type="text" class="text-input !h-11" :placeholder="$t('auth.username')" autocomplete="username" required>
    </div>
    <div>
      <label for="password" class="mb-2 block text-sm font-medium text-[var(--color-charcoal)]">{{ $t('auth.password') }}</label>
      <input id="password" v-model="password" type="password" class="text-input !h-11" placeholder="••••••••" autocomplete="current-password" required>
    </div>

    <div v-if="error" class="rounded-lg border border-[#f4c7c2] bg-[var(--color-error-bg)] px-4 py-3 text-sm text-[var(--color-error)]" role="alert">{{ error }}</div>

    <AppButton variant="primary" type="submit" class="w-full" :disabled="loading">
      {{ loading ? $t('common.loading') : $t('auth.loginButton') }}
    </AppButton>
  </form>

  <div class="mt-7 border-t border-[var(--color-hairline-soft)] pt-6 text-center text-sm text-[var(--color-steel)]">
    {{ $t('auth.noAccount') }}
    <NuxtLink :to="localePath('/register')" class="ml-1 font-medium text-[var(--color-brand-blue-deep)] hover:underline">{{ $t('auth.goRegister') }}</NuxtLink>
  </div>
</template>
