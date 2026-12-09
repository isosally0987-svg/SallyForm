/** 查单接口返回前对买家信息做脱敏，避免手机号后六位被遍历出完整信息 */
export function maskName(name: string): string {
  const trimmed = name.trim()
  if (trimmed.length === 0) return '*'
  if (trimmed.length === 1) return '*'
  return `${trimmed[0]}${'*'.repeat(Math.min(2, trimmed.length - 1))}`
}

export function maskPhone(phone: string): string {
  if (phone.length < 7) return '***'
  return `${phone.slice(0, 3)}****${phone.slice(-4)}`
}

export function maskAddress(address: string): string {
  const trimmed = address.trim()
  if (trimmed.length === 0) return '****'
  const head = trimmed.slice(0, Math.min(6, trimmed.length))
  return `${head}****（详细地址已隐藏）`
}
