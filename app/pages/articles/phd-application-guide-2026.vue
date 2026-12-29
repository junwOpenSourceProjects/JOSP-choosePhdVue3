<script setup lang="ts">
const localePath = useLocalePath()
useHead({ title: 'PhD 申请完整指南 2026' })
useJsonLd({
  '@context': 'https://schema.org',
  '@type': 'Article',
  headline: 'PhD 申请完整指南 2026',
  description: '覆盖选校、套磁、文书、面试、奖学金全流程的博士申请指南。',
  datePublished: '2026-06-27',
  author: { '@type': 'Organization', name: 'choosePhd' },
})

const toc = [
  { id: 'strategy', label: '1. 选校策略' },
  { id: 'outreach', label: '2. 套磁联系导师' },
  { id: 'documents', label: '3. 申请文书' },
  { id: 'interview', label: '4. 面试准备' },
  { id: 'funding', label: '5. 奖学金与 Funding' },
]
</script>

<template>
  <AppArticleShell
    title="PhD 申请完整指南 2026"
    subtitle="覆盖选校、套磁、文书、面试、奖学金全流程的实操路线图"
    category="申请策略"
    :toc="toc"
  >
    <p class="lead">博士申请本质上是一场信息匹配：你在寻找愿意资助你研究数年的导师，导师也在寻找能够独立完成课题的研究者。下面按时间顺序拆解五个关键环节。</p>

    <h2 id="strategy">1. 选校策略</h2>
    <p>博士选校不同于硕士申请，核心是匹配导师研究方向。我们建议按梯度构建选校清单：</p>
    <ul>
      <li><strong>冲刺校 (2–3 所)</strong>：综合或学科排名前列，导师方向高度匹配。</li>
      <li><strong>匹配校 (3–5 所)</strong>：学科实力扎实、导师近期有持续论文产出且有 funding。</li>
      <li><strong>保底校 (2–3 所)</strong>：综合名气未必最高，但导师活跃、项目资源充足。</li>
    </ul>
    <p>不要只看综合名次。使用 choosePhd 的跨榜单功能，对比同一所大学在 QS、US News、ARWU 等榜单中的位置，再进入具体学科榜单检查专业实力。</p>

    <div class="my-8 rounded-2xl bg-[var(--color-surface)] p-6">
      <p class="!mb-2 text-sm font-semibold text-[var(--color-ink)]">动手工具：先建立 3–6 所候选校</p>
      <p class="!mb-4 !text-sm">将候选校放进对比页并排查看最新排名，再把重点目标保存到选校清单。</p>
      <AppButton variant="primary" size="sm" :to="localePath('/compare')">打开院校对比 →</AppButton>
    </div>

    <h2 id="outreach">2. 套磁（联系导师）</h2>
    <p>套磁是博士申请中最关键的一步。一封好的套磁信应简洁、具体、有证据支撑：</p>
    <ul>
      <li>用 3–4 句话介绍学术背景、毕业时间与核心研究技能。</li>
      <li>说明你读过导师哪 1–2 篇近期论文，具体哪个方法或问题吸引了你。</li>
      <li>提出 1–2 个你希望探索的研究问题，展示思考而非空泛热情。</li>
      <li>附上 1–2 页学术 CV 与成绩单，邮件标题清晰标注申请年份与方向。</li>
    </ul>

    <h2 id="documents">3. 申请文书</h2>
    <p>核心文书通常包括：</p>
    <ul>
      <li><strong>Statement of Purpose (SOP)</strong>：研究经历、已掌握的方法、未来研究兴趣，以及为什么是这位导师与这个项目。</li>
      <li><strong>Personal Statement</strong>：个人成长背景、克服的困难与对学术社区多样性的贡献。</li>
      <li><strong>Research Proposal</strong>（部分国家与项目要求）：明确的研究问题、文献脉络、方法设计与预期贡献。</li>
    </ul>

    <h2 id="interview">4. 面试准备</h2>
    <p>博士面试通常为 30–60 分钟的视频通话，重点考察研究经历的深度、对研究问题的理解、沟通表达能力以及学术潜力。准备时用“问题—方法—结果—反思”的结构复盘自己简历上的每段科研经历，并提前阅读面试官近三年的代表论文。</p>

    <h2 id="funding">5. 奖学金与 Funding</h2>
    <p>主要 funding 来源包括全额奖学金（Tuition Waiver + Stipend）、TA/RA 助学金、CSC 国家公派奖学金、大学内部奖学金及外部基金资助。确认 offer 时务必核对资助年限、每年金额、是否覆盖暑期、助教工作要求以及学费涨幅条款。</p>
  </AppArticleShell>
</template>
