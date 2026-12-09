import type { CartItem, PromoRule } from './types'

export const round2 = (n: number): number => Math.round(n * 100) / 100

export const formatPrice = (n: number): string => `¥${n.toFixed(2)}`

export function calcSubtotal(items: Pick<CartItem, 'unitPrice' | 'quantity'>[]): number {
  return round2(items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0))
}

/** 满减：取所有已达标规则中减免金额最大的一档 */
export function calcDiscount(subtotal: number, rules: PromoRule[]): number {
  const applicable = rules.filter((r) => r.threshold > 0 && subtotal >= r.threshold)
  if (applicable.length === 0) return 0
  return round2(Math.max(...applicable.map((r) => r.discount)))
}

export function calcShipping(subtotal: number, fee: number, freeThreshold: number): number {
  if (subtotal <= 0) return 0
  if (freeThreshold > 0 && subtotal >= freeThreshold) return 0
  return round2(Math.max(0, fee))
}

/** 距离下一档满减还差多少，用于购物车里的「再买 X 立减 Y」提示 */
export function nextPromoHint(subtotal: number, rules: PromoRule[]): string | null {
  if (subtotal <= 0) return null
  const upcoming = rules
    .filter((r) => r.threshold > subtotal)
    .sort((a, b) => a.threshold - b.threshold)[0]
  if (!upcoming) return null
  const gap = round2(upcoming.threshold - subtotal)
  return `再买 ${formatPrice(gap)} 可享「${upcoming.label}」`
}

/** 生成订单号：SO + 日期 + 6 位随机数。客户端生成，作为幂等键防重复下单 */
export function generateOrderNo(now: Date = new Date()): string {
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, '0')
  const d = String(now.getDate()).padStart(2, '0')
  const rand = String(Math.floor(100000 + Math.random() * 900000))
  return `SO${y}${m}${d}-${rand}`
}

export function buildCartKey(productId: string, selections: { group: string; label: string }[]): string {
  const spec = [...selections]
    .sort((a, b) => a.group.localeCompare(b.group))
    .map((s) => `${s.group}=${s.label}`)
    .join('|')
  return `${productId}::${spec}`
}
