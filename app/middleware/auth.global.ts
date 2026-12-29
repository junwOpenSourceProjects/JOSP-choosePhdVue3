// middleware/auth.global.ts
// 全局路由守卫 · 受保护页面需登录，后台页面需 ROLE_ADMIN

export default defineNuxtRouteMiddleware(async (to) => {
  if (import.meta.server) return

  const authStore = useAuthStore()
  const auth = useAuth()

  if (!authStore.isLoggedIn && auth.token.value) {
    await auth.initAuth()
  }

  // 去掉 locale 前缀再匹配路径
  const pathWithoutLocale = to.path.replace(/^\/[a-z]{2}-[A-Z]{2}/, '') || '/'
  const protectedPaths = ['/shortlist', '/profile']
  const localePath = useLocalePath()
  if (protectedPaths.includes(pathWithoutLocale) && !authStore.isLoggedIn) {
    return navigateTo(localePath(`/login?redirect=${encodeURIComponent(to.fullPath)}`))
  }

  if (pathWithoutLocale.startsWith('/admin')) {
    if (!authStore.isLoggedIn) {
      return navigateTo(localePath(`/login?redirect=${encodeURIComponent(to.fullPath)}`))
    }
    if (authStore.user?.role !== 'ROLE_ADMIN') {
      return navigateTo(localePath('/'))
    }
  }
})
