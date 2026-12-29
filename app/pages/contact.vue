<script setup lang="ts">
const { t } = useI18n()
useHead({ title: t('footer.contact') })
</script>

<template>
  <div class="container-page py-14 md:py-20">
    <AppPageHeader
      :title="$t('footer.contact')"
      subtitle="无论是数据勘误、功能建议还是机构合作，都欢迎给我们留言。"
      eyebrow="CONTACT"
    />

    <div class="grid max-w-5xl gap-5 md:grid-cols-2">
      <a href="mailto:contact@choosephd.com" class="group rounded-[var(--rounded-hero)] bg-[var(--color-primary)] p-8 text-white transition-transform hover:-translate-y-0.5 sm:p-10">
        <span class="text-xs font-semibold uppercase tracking-[0.14em] text-white/55">Email</span>
        <h2 class="mt-5 text-2xl font-semibold">邮件联系我们</h2>
        <p class="mt-3 text-lg text-white/80">contact@choosephd.com</p>
        <p class="mt-8 text-xs font-medium text-white/65">点击打开邮件客户端 ↗</p>
      </a>

      <a href="https://github.com/junwOpenSourceProjects/JOSP-choosePhdJava" target="_blank" rel="noopener noreferrer" class="card-base card-interactive flex flex-col justify-between p-8 sm:p-10">
        <div>
          <span class="eyebrow">Open Source</span>
          <h2 class="mt-5 text-2xl font-semibold">GitHub 项目仓库</h2>
          <p class="mt-3 text-sm leading-6 text-[var(--color-steel)]">查看前后端实现、提交 Issue 或了解数据流程。</p>
        </div>
        <p class="mt-8 text-xs font-medium text-[var(--color-ink)]">在 GitHub 中打开 ↗</p>
      </a>
    </div>

    <div class="mt-6 max-w-5xl rounded-[var(--rounded-xl)] border border-[var(--color-hairline)] bg-[var(--color-surface)] px-6 py-5 text-sm text-[var(--color-slate)]">
      <span class="font-medium text-[var(--color-ink)]">回复时效：</span>我们通常会在 2–3 个工作日内回复邮件。提交数据问题时，附上院校名称与对应榜单链接可以帮助更快定位。
    </div>
  </div>
</template>
