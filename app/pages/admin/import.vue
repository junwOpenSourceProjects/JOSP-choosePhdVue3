<script setup lang="ts">
interface ImportStatus {
  status: string
  totalFiles: number
  processedFiles: number
  totalRecords?: number
  successRecords: number
  failedRecords: number
  currentFile?: string
  startedAt?: string | null
  finishedAt?: string | null
  message?: string
}

const { t } = useI18n()

useHead({ title: () => t('admin.import') })

const $api = useApi()
const toast = useToast()

const status = ref<ImportStatus | null>(null)
const loading = ref(false)
const running = ref(false)
const loadError = ref('')
const confirmOpen = ref(false)

const statusUpper = computed(() => String(status.value?.status || 'IDLE').toUpperCase())

// 后端 ImportProgress 没有 progress 字段，进度由已处理文件数 / 总文件数计算
const isCompletedStatus = computed(() => ['COMPLETED', 'SUCCESS'].includes(statusUpper.value))

const progressPercent = computed(() => {
  if (!status.value) return 0
  if (isCompletedStatus.value) return 100
  const total = Number(status.value.totalFiles) || 0
  const done = Number(status.value.processedFiles) || 0
  return total > 0 ? Math.min(100, Math.round((done / total) * 100)) : 0
})

const statusVariant = computed<'success' | 'new' | 'beta' | 'neutral'>(() => {
  if (isCompletedStatus.value) return 'success'
  if (statusUpper.value === 'FAILED') return 'new'
  if (statusUpper.value === 'RUNNING') return 'beta'
  return 'neutral'
})

const fetchStatus = async (initial = false) => {
  if (initial) loading.value = true
  try {
    status.value = await $api<ImportStatus>('/api/v1/admin/import/status')
    loadError.value = ''
  } catch (e) {
    loadError.value = (e as Error)?.message || '获取导入状态失败'
  } finally {
    loading.value = false
  }
}

const runImport = () => {
  confirmOpen.value = true
}

const confirmRunImport = async () => {
  running.value = true
  try {
    await $api('/api/v1/admin/import/run', { method: 'POST' })
    confirmOpen.value = false
    await fetchStatus()
  } catch (e) {
    toast.add({
      title: '触发导入失败',
      description: (e as Error)?.message || '请检查权限或后端状态',
      color: 'error',
      duration: 5000,
    })
  } finally {
    running.value = false
  }
}

let timer: ReturnType<typeof setTimeout> | null = null

const schedulePoll = () => {
  if (timer) clearTimeout(timer)
  // 导入运行时 2 秒轮询，空闲时 15 秒低频同步，避免无效消耗接口配额
  const delay = statusUpper.value === 'RUNNING' ? 2_000 : 15_000
  timer = setTimeout(async () => {
    await fetchStatus()
    schedulePoll()
  }, delay)
}

onMounted(() => {
  fetchStatus(true)
  schedulePoll()
})

onBeforeUnmount(() => {
  if (timer) clearTimeout(timer)
})
</script>

<template>
  <div class="container-page py-[var(--spacing-section)]">
    <AppAdminNav />
    <h1 class="heading-lg text-[var(--color-ink)] mb-[var(--spacing-md)]">{{ $t('admin.import') }}</h1>
    <p class="subtitle text-[var(--color-steel)] mb-[var(--spacing-xl)]">
      {{ $t('admin.importDesc') }}
    </p>

    <div v-if="loadError" class="mb-[var(--spacing-lg)] rounded-[var(--radius-md)] border border-[var(--color-error)] bg-[var(--color-error-bg)] p-3 text-sm text-[var(--color-error)]">
      {{ loadError }}
    </div>

    <!-- Status card -->
    <AppCard variant="feature">
      <div v-if="!status && loading" class="text-center py-[var(--spacing-xl)] text-[var(--color-steel)]">
        {{ $t('common.loading') }}
      </div>
      <div v-else-if="!status" class="text-center py-[var(--spacing-xl)] text-[var(--color-steel)]">
        {{ $t('admin.noImportStatus') }}
      </div>
      <div v-else class="space-y-[var(--spacing-xl)]">
        <div class="flex items-center justify-between">
          <h2 class="heading-sm text-[var(--color-ink)]">{{ $t('admin.importStatus') }}</h2>
          <AppBadge :variant="statusVariant" :label="statusUpper" />
        </div>

        <!-- Progress bar -->
        <div>
          <div class="flex justify-between body-sm text-[var(--color-steel)] mb-[var(--spacing-xs)]">
            <span>{{ $t('admin.progress') }}</span>
            <span class="tabular-nums">{{ progressPercent }}%</span>
          </div>
          <div class="h-3 w-full bg-[var(--color-hairline)] rounded-[var(--rounded-full)] overflow-hidden">
            <div
              class="h-full bg-[var(--color-primary)] transition-all duration-500"
              :style="{ width: `${progressPercent}%` }"
            />
          </div>
        </div>

        <!-- Stats grid -->
        <div class="grid grid-cols-2 md:grid-cols-4 gap-[var(--spacing-md)]">
          <div class="card-base text-center">
            <div class="heading-sm text-[var(--color-ink)]">{{ status.processedFiles ?? 0 }}</div>
            <div class="body-sm text-[var(--color-steel)]">{{ $t('admin.processedFiles') }}</div>
          </div>
          <div class="card-base text-center">
            <div class="heading-sm text-[var(--color-ink)]">{{ status.totalFiles ?? 0 }}</div>
            <div class="body-sm text-[var(--color-steel)]">{{ $t('admin.totalFiles') }}</div>
          </div>
          <div class="card-base text-center">
            <div class="heading-sm text-[var(--color-success-text)]">{{ status.successRecords ?? 0 }}</div>
            <div class="body-sm text-[var(--color-steel)]">{{ $t('admin.successRecords') }}</div>
          </div>
          <div class="card-base text-center">
            <div class="heading-sm text-[var(--color-error)]">{{ status.failedRecords ?? 0 }}</div>
            <div class="body-sm text-[var(--color-steel)]">{{ $t('admin.failedRecords') }}</div>
          </div>
        </div>

        <p v-if="status.currentFile" class="body-sm text-[var(--color-steel)] break-all">
          当前文件：<code class="font-mono">{{ status.currentFile }}</code>
        </p>

        <div
          v-if="status.message"
          class="rounded-[var(--radius-md)] border px-4 py-3 text-sm leading-6 break-words"
          :class="statusUpper === 'FAILED'
            ? 'border-[var(--color-error)] bg-[var(--color-error-bg)] text-[var(--color-error)]'
            : 'border-[var(--color-hairline)] bg-[var(--color-surface)] text-[var(--color-charcoal)]'"
        >
          {{ status.message }}
        </div>
      </div>
    </AppCard>

    <!-- Actions -->
    <div class="mt-[var(--spacing-xl)] flex flex-wrap items-center gap-4">
      <AppButton variant="primary" :disabled="running || statusUpper === 'RUNNING'" @click="runImport">
        {{ running || statusUpper === 'RUNNING' ? $t('admin.importing') : $t('admin.reimport') }}
      </AppButton>
      <AppButton variant="tertiary" size="sm" @click="fetchStatus()">刷新状态</AppButton>
    </div>

    <UModal v-model:open="confirmOpen" :title="$t('admin.reimport')">
      <template #body>
        <p class="body-md text-[var(--color-charcoal)] leading-6">
          重新导入会从服务器配置的原始 CSV 目录异步读取并写入数据，耗时较长且会覆盖对应榜单记录。确认现在触发吗？
        </p>
      </template>
      <template #footer>
        <div class="flex justify-end gap-3">
          <AppButton variant="tertiary" :disabled="running" @click="confirmOpen = false">{{ $t('common.cancel') }}</AppButton>
          <AppButton variant="primary" :disabled="running" @click="confirmRunImport">
            {{ running ? $t('admin.importing') : $t('admin.reimport') }}
          </AppButton>
        </div>
      </template>
    </UModal>
  </div>
</template>
