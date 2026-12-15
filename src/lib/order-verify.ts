import { getProductsByIds, getSiteSettings } from './data'
import { calcDiscount, calcShipping, round2 } from './pricing'
import type { CartSelection, ProductVM, SiteSettingsVM } from './types'

/**
 * 服务端重算订单金额。
 * 客户端传来的价格一律不可信：这里按 Sanity 里的商品基础价 + 规格加价重新计算，
 * 同时校验规格是否真实存在、必选规格是否选齐。
 */

export interface VerifiedOrderItem {
  productId: string
  slug: string
  name: string
  selections: CartSelection[]
  unitPrice: number
  quantity: number
  lineTotal: number
}

export interface VerifiedOrder {
  items: VerifiedOrderItem[]
  subtotal: number
  discount: number
  shipping: number
  total: number
}

export async function verifyOrderItems(
  rawItems: unknown,
): Promise<{ order?: VerifiedOrder; error?: string; status?: number }> {
  if (!Array.isArray(rawItems) || rawItems.length === 0) {
    return { error: '购物车为空，无法下单' }
  }
  if (rawItems.length > 50) {
    return { error: '单笔订单商品种类过多（上限 50 种）' }
  }

  const parsed = rawItems.map((raw) => {
    const item = (raw ?? {}) as Record<string, unknown>
    const selectionsRaw = Array.isArray(item.selections) ? item.selections : []
    return {
      productId: typeof item.productId === 'string' ? item.productId : '',
      quantity: typeof item.quantity === 'number' ? Math.floor(item.quantity) : 0,
      selections: selectionsRaw
        .map((sel) => {
          const s = (sel ?? {}) as Record<string, unknown>
          return {
            group: typeof s.group === 'string' ? s.group : '',
            label: typeof s.label === 'string' ? s.label : '',
          }
        })
        .filter((sel) => sel.group !== '' && sel.label !== ''),
    }
  })

  const ids = [...new Set(parsed.map((item) => item.productId).filter(Boolean))]
  if (ids.length === 0) return { error: '订单缺少有效的商品信息' }

  // 内容读取失败时必须拒绝下单：宁可让买家稍后重试，
  // 也不能用演示价格/演示促销规则算出金额写进订单表
  let products: ProductVM[]
  let settings: SiteSettingsVM
  try {
    ;[products, settings] = await Promise.all([getProductsByIds(ids), getSiteSettings()])
  } catch (error) {
    console.error('[order] 读取商品或站点设置失败，已拒绝下单：', error)
    return { error: '商品信息暂时无法读取，请稍后再试', status: 503 }
  }
  const productMap = new Map(products.map((product) => [product.id, product]))

  const items: VerifiedOrderItem[] = []
  for (const item of parsed) {
    const product = productMap.get(item.productId)
    if (!product) {
      return { error: '购物车中存在已下架或不存在商品，请刷新页面后重试' }
    }
    if (!product.inStock) {
      return { error: `「${product.name}」当前缺货，请先移出购物车` }
    }
    if (item.quantity < 1 || item.quantity > 99) {
      return { error: `「${product.name}」数量超出限制（1–99）` }
    }

    let unitPrice = product.price
    for (const group of product.specGroups) {
      const chosen = item.selections.find((sel) => sel.group === group.name)
      if (!chosen) {
        if (group.required) {
          return { error: `「${product.name}」尚未选择规格：${group.name}` }
        }
        continue
      }
      const option = group.options.find((opt) => opt.label === chosen.label)
      if (!option) {
        return { error: `「${product.name}」的规格「${group.name}：${chosen.label}」不存在` }
      }
      if (option.inStock === false) {
        return { error: `「${product.name}」的规格「${chosen.label}」已售罄` }
      }
      unitPrice += option.priceDelta ?? 0
    }

    items.push({
      productId: product.id,
      slug: product.slug,
      name: product.name,
      selections: item.selections,
      unitPrice: round2(unitPrice),
      quantity: item.quantity,
      lineTotal: round2(unitPrice * item.quantity),
    })
  }

  const subtotal = round2(items.reduce((sum, item) => sum + item.lineTotal, 0))
  const discount = calcDiscount(subtotal, settings.promoRules)
  const shipping = calcShipping(subtotal, settings.shippingFee, settings.freeShippingThreshold)

  return {
    order: {
      items,
      subtotal,
      discount,
      shipping,
      total: round2(Math.max(0, subtotal - discount + shipping)),
    },
  }
}
