<script setup lang="ts">
const { t } = useI18n()
useHead({ title: t('footer.terms') })
</script>

<template>
  <div class="container-page py-14 md:py-20">
    <div class="grid items-start gap-10 lg:grid-cols-[200px_minmax(0,760px)] lg:justify-center">
      <aside class="sticky top-24 hidden lg:block">
        <p class="mb-3 px-3 text-xs font-semibold uppercase tracking-wider text-[var(--color-stone)]">法律与隐私</p>
        <nav class="space-y-1 text-sm">
          <a href="#service" class="sidebar-nav-item">服务说明</a>
          <a href="#responsibility" class="sidebar-nav-item">用户责任</a>
          <a href="#ip" class="sidebar-nav-item">知识产权</a>
          <a href="#disclaimer" class="sidebar-nav-item">免责声明</a>
        </nav>
      </aside>
      <article class="rounded-[var(--rounded-xxl)] border border-[var(--color-hairline)] bg-white p-7 sm:p-10">
        <span class="eyebrow">Terms of Service</span>
        <h1 class="heading-lg mt-3 mb-8">{{ $t('footer.terms') }}</h1>
        <div class="prose-doc">
          <h2 id="service">服务说明</h2>
          <p>choosePhd 提供院校排名查询、榜单对比和选校清单管理服务。所有排名数据来源于官方公开发布的榜单结果，仅供参考，不构成任何形式的录取保证。</p>
          <h2 id="responsibility">用户责任</h2>
          <p>用户不得：批量爬取或抓取网站数据（违反限流策略）、利用本站数据进行未经授权的商业用途、干扰或破坏网站的正常运行。</p>
          <h2 id="ip">知识产权</h2>
          <p>choosePhd 的代码、设计和原创内容受版权保护。排名数据归各榜单发布机构所有。引用本站数据请注明来源。</p>
          <h2 id="disclaimer">免责声明</h2>
          <p>我们力求数据的准确性和及时性，但不对因使用本站数据而产生的任何决策后果承担责任。选校决策应综合考虑导师匹配、研究方向、资金与个人规划等多种因素。</p>
        </div>
      </article>
    </div>
  </div>
</template>
