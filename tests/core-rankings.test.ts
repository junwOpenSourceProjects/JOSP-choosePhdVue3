import { describe, expect, it } from 'vitest'
import { CORE_RANKING_SOURCE_IDS, isCoreRanking, useCoreRankings } from '~/composables/useCoreRankings'
import type { RankingEntryVo } from '~/types'

const entry = (sourceId: number): RankingEntryVo => ({
  id: 1,
  universityId: 'mit',
  sourceId,
  year: 2026,
  rankDisplay: '1',
  rankValue: 1
})

describe('isCoreRanking', () => {
  it('识别核心榜单 sourceId', () => {
    expect(isCoreRanking(entry(4))).toBe(true)
    expect(isCoreRanking(entry(268))).toBe(true)
    expect(isCoreRanking({ sourceId: 46 })).toBe(true)
  })

  it('排除非核心榜单、缺失或非数值 sourceId', () => {
    expect(isCoreRanking(entry(999))).toBe(false)
    expect(isCoreRanking({})).toBe(false)
    expect(isCoreRanking({ sourceId: '4' })).toBe(false)
    expect(isCoreRanking({ sourceId: null })).toBe(false)
  })

  it('useCoreRankings 暴露同一集合与判断函数', () => {
    const hook = useCoreRankings()
    expect(hook.CORE_RANKING_SOURCE_IDS).toBe(CORE_RANKING_SOURCE_IDS)
    expect(hook.isCoreRanking).toBe(isCoreRanking)
    expect([...CORE_RANKING_SOURCE_IDS]).toEqual([4, 11, 16, 19, 46, 54, 268, 269, 270, 271, 272])
  })
})
