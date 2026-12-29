<script setup lang="ts">
const localePath = useLocalePath()
useHead({ title: '国内读博 vs 海外读博：如何选择？' })
useJsonLd({
  '@context': 'https://schema.org',
  '@type': 'Article',
  headline: '国内读博 vs 海外读博：如何选择？',
  description: '从学术环境、培养模式、职业发展和生活成本等维度，分析国内与海外博士项目的优劣。',
  datePublished: '2026-06-27',
  author: { '@type': 'Organization', name: 'choosePhd' },
})

const toc = [
  { id: 'domestic', label: '国内博士的优势' },
  { id: 'overseas', label: '海外博士的优势' },
  { id: 'factors', label: '关键考量因素' },
]
</script>

<template>
  <AppArticleShell
    title="国内读博 vs 海外读博：如何选择？"
    subtitle="从学术网络、培养模式、职业目标与生活成本做系统权衡"
    category="路径选择"
    :toc="toc"
  >
    <p>“国内还是海外”没有脱离个人目标的统一答案。更可靠的方式是把两条路径放到同一组维度下比较：未来想在哪里做学术或进入产业、希望接受何种训练、以及能承担多长周期的经济与时间投入。</p>

    <h2 id="domestic">国内博士的优势</h2>
    <ul>
      <li><strong>本土学术与产业网络</strong>：国内头部课题组与高校、科研院所及产业界联系紧密，若计划回国发展，人脉积累具有连续性。</li>
      <li><strong>经济成本相对可控</strong>：学费与生活成本结构对国内申请者更熟悉，校内奖助学金覆盖较为普遍。</li>
      <li><strong>语言与文化适应成本低</strong>：可以把更多精力投入研究本身，而不必同时应对跨文化行政沟通压力。</li>
      <li><strong>研究条件快速提升</strong>：国内一批头部高校在工程、计算、材料、生命科学等方向的科研平台与经费投入已处于国际前列。</li>
    </ul>

    <h2 id="overseas">海外博士的优势</h2>
    <ul>
      <li><strong>国际化学术视野</strong>：直接接触不同学派的研究问题定义方式、方法论传统与合作网络。</li>
      <li><strong>独立研究训练</strong>：欧美不少项目强调课程训练后的独立开题、批判性文献讨论与原创贡献。</li>
      <li><strong>跨国合作机会</strong>：国际会议、联合培养与跨机构合作渠道更加多元。</li>
      <li><strong>职业路径选择面广</strong>：毕业后可在多国高校、研究机构或跨国企业中寻找机会。</li>
    </ul>

    <h2 id="factors">关键考量因素</h2>
    <ul>
      <li><strong>具体研究方向</strong>：同一学科内，强组分布高度不均；具体到导师与实验室，比国家标签更有意义。</li>
      <li><strong>导师匹配度</strong>：导师近五年的研究活跃度、指导学生毕业记录、经费稳定性与指导风格，往往比学校综合排名更重要。</li>
      <li><strong>毕业后的地理目标</strong>：计划长期在哪里发展，会直接影响博士期间人脉、实习和学术共同体的价值。</li>
      <li><strong>资金与家庭约束</strong>：比较扣税后的净津贴、当地房租与医疗成本，而不只是 offer 上的奖学金名义总额。</li>
    </ul>

    <div class="mt-8 rounded-2xl bg-[var(--color-surface)] p-6">
      <p class="!mb-2 text-sm font-semibold text-[var(--color-ink)]">先用数据建立候选池，再逐组核实导师</p>
      <p class="!mb-4 !text-sm">按国家或大洲筛选目标院校，结合学科榜单缩小范围。</p>
      <AppButton variant="primary" size="sm" :to="localePath('/universities')">筛选全球院校 →</AppButton>
    </div>
  </AppArticleShell>
</template>
