<script setup lang="ts" generic="T extends object">
interface Column {
  key: string
  label: string
  align?: 'left' | 'center' | 'right'
  width?: string
}

interface Props {
  columns: Column[]
  rows: T[]
  loading?: boolean
  minWidth?: string
  emptyText?: string
}

const props = withDefaults(defineProps<Props>(), {
  loading: false,
  minWidth: '640px',
  emptyText: '',
})

const { t } = useI18n()

const cellValue = (row: T, key: string): unknown =>
  (row as unknown as Record<string, unknown>)[key]

const alignClass = (align?: 'left' | 'center' | 'right') => {
  const map = {
    left: 'text-left',
    center: 'text-center',
    right: 'text-right',
  }
  return map[align || 'left']
}
</script>

<template>
  <div class="data-table-shell">
    <table class="data-table" :style="{ minWidth: props.minWidth }">
      <thead>
        <tr>
          <th
            v-for="col in columns"
            :key="col.key"
            :style="col.width ? { width: col.width } : undefined"
            :class="alignClass(col.align)"
            scope="col"
          >
            {{ col.label }}
          </th>
        </tr>
      </thead>
      <tbody>
        <template v-if="loading">
          <tr v-for="i in 5" :key="`skeleton-${i}`">
            <td v-for="col in columns" :key="col.key" :class="alignClass(col.align)">
              <div class="h-4 w-20 max-w-full animate-pulse rounded bg-[var(--color-surface-soft)]" />
            </td>
          </tr>
        </template>
        <tr v-else-if="rows.length === 0">
          <td :colspan="columns.length" class="py-16 text-center text-[var(--color-steel)]">
            {{ props.emptyText || t('common.noData') }}
          </td>
        </tr>
        <tr v-for="(row, idx) in rows" :key="idx">
          <td
            v-for="col in columns"
            :key="col.key"
            :class="alignClass(col.align)"
          >
            <slot :name="col.key" :row="row" :value="cellValue(row, col.key)" :index="idx">
              {{ cellValue(row, col.key) ?? '—' }}
            </slot>
          </td>
        </tr>
      </tbody>
    </table>
  </div>
</template>
