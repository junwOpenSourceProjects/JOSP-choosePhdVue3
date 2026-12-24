import { describe, expect, it } from 'vitest'
import { getApiErrorMessage } from '~/utils/error'

describe('getApiErrorMessage', () => {
  it('优先返回 Error.message', () => {
    expect(getApiErrorMessage(new Error('登录失败'))).toBe('登录失败')
  })

  it('回退到 $fetch 错误对象的 data.message', () => {
    expect(getApiErrorMessage({ message: 'Request failed', data: { message: '密码错误' } })).toBe('Request failed')
    expect(getApiErrorMessage({ data: { message: '密码错误' } })).toBe('密码错误')
  })

  it('忽略空消息与非对象，返回 undefined', () => {
    expect(getApiErrorMessage({ message: '', data: { message: '' } })).toBeUndefined()
    expect(getApiErrorMessage(null)).toBeUndefined()
    expect(getApiErrorMessage('boom')).toBeUndefined()
  })
})
