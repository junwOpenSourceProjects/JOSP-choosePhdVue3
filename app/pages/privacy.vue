<script setup lang="ts">
const { t } = useI18n()
useHead({ title: t('footer.privacy') })
</script>

<template>
  <div class="container-page py-14 md:py-20">
    <div class="grid items-start gap-10 lg:grid-cols-[200px_minmax(0,760px)] lg:justify-center">
      <aside class="sticky top-24 hidden lg:block">
        <p class="mb-3 px-3 text-xs font-semibold uppercase tracking-wider text-[var(--color-stone)]">法律与隐私</p>
        <nav class="space-y-1 text-sm">
          <a href="#collect" class="sidebar-nav-item">信息收集</a>
          <a href="#use" class="sidebar-nav-item">信息使用</a>
          <a href="#cookie" class="sidebar-nav-item">Cookie</a>
          <a href="#security" class="sidebar-nav-item">数据安全</a>
        </nav>
      </aside>
      <article class="rounded-[var(--rounded-xxl)] border border-[var(--color-hairline)] bg-white p-7 sm:p-10">
        <span class="eyebrow">Legal</span>
        <h1 class="heading-lg mt-3 mb-8">{{ $t('footer.privacy') }}</h1>
        <div class="prose-doc">
          <h2 id="collect">信息收集</h2>
          <p>我们仅收集您主动提供的信息（如注册用户名），以及标准的服务器日志（IP 地址、访问时间、浏览器类型），用于安全防护和反爬虫检测。</p>
          <h2 id="use">信息使用</h2>
          <p>收集的信息仅用于：提供和改进服务、安全防护与反爬虫、法律合规要求。我们不会将您的个人信息出售给第三方。</p>
          <h2 id="cookie">Cookie</h2>
          <p>我们使用必要的 Cookie 来维持登录状态和语言偏好。不使用第三方追踪 Cookie 或广告 Cookie。</p>
          <h2 id="security">数据安全</h2>
          <p>我们采取合理的技术措施保护您的个人信息安全，包括密码加密存储（BCrypt）和 JWT 令牌认证。</p>
        </div>
      </article>
    </div>
  </div>
</template>
