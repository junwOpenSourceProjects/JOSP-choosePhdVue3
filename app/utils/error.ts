/** 从接口 / 运行时错误对象中提取可展示的消息（兼容 $fetch 的 error.message 与 error.data.message）。 */
export function getApiErrorMessage(err: unknown): string | undefined {
  if (typeof err !== 'object' || err === null) return undefined
  const record = err as { message?: unknown; data?: unknown }
  if (typeof record.message === 'string' && record.message.length > 0) return record.message
  if (typeof record.data === 'object' && record.data !== null) {
    const dataMessage = (record.data as { message?: unknown }).message
    if (typeof dataMessage === 'string' && dataMessage.length > 0) return dataMessage
  }
  return undefined
}
