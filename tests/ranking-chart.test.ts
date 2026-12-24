import { describe, expect, it } from 'vitest'
import { isRanked, rankValue, useRankingChart } from '~/composables/useRankingChart'

describe('isRanked / rankValue', () => {
  it('有效排名区间为 1..9998', () => {
    expect(isRanked({ rankValue: 1 })).toBe(true)
    expect(isRanked({ rankValue: 9998 })).toBe(true)
    expect(isRanked({ rankValue: 0 })).toBe(false)
    expect(isRanked({ rankValue: 9999 })).toBe(false)
    expect(isRanked({ rankValue: null })).toBe(false)
    expect(isRanked({})).toBe(false)
  })

  it('rankValue 返回有效数值，无效时返回 null', () => {
    expect(rankValue({ rankValue: 12 })).toBe(12)
    expect(rankValue({ rankValue: 9999 })).toBeNull()
    expect(rankValue({})).toBeNull()
  })
})

describe('useRankingChart', () => {
  it('colorAt 按 7 色循环取色', () => {
    const { colorAt } = useRankingChart()
    expect(colorAt(0)).toBe('#ff5530')
    expect(colorAt(7)).toBe('#ff5530')
    expect(colorAt(8)).toBe('#ea5ec1')
  })

  it('buildTrendOption 计算 Y 轴上限并生成 tooltip 文本', () => {
    const { buildTrendOption } = useRankingChart()
    const option = buildTrendOption([2024, 2025], [
      { name: 'MIT', color: '#1456f0', data: [3, null] },
      { name: 'ETH', color: '#ea5ec1', data: [12, 8] }
    ])

    expect(option.yAxis).toMatchObject({ inverse: true, min: 1, max: 20 })
    expect(option.xAxis).toMatchObject({ data: ['2024', '2025'] })
    expect(option.tooltip.formatter([
      { axisValue: 2025, marker: '●', seriesName: 'ETH', value: 8 },
      { axisValue: 2025, marker: '●', seriesName: 'MIT', value: null }
    ])).toBe('2025年<br/>● ETH: #8')
  })

  it('buildTrendOption 无有效排名时按默认 maxRank=100 计算上限', () => {
    const { buildTrendOption } = useRankingChart()
    const option = buildTrendOption([2025], [{ name: 'MIT', data: [null] }])
    expect(option.yAxis.max).toBe(111)
  })

  it('buildTopBarOption 反转数据并生成柱状 tooltip', () => {
    const { buildTopBarOption } = useRankingChart()
    const option = buildTopBarOption(['MIT', 'ETH'], [2, 8])

    expect(option.yAxis).toMatchObject({ data: ['ETH', 'MIT'] })
    expect(option.xAxis).toMatchObject({ inverse: true, max: 20 })
    expect(option.series[0]).toMatchObject({ data: [8, 2] })
    expect(option.tooltip.formatter([{ name: 'ETH', value: 8 }])).toBe('ETH<br/>排名: #8')
    expect(option.tooltip.formatter([])).toBe('')
  })
})
