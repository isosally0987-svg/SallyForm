'use client'

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import {
  buildCartKey,
  calcDiscount,
  calcShipping,
  calcSubtotal,
  nextPromoHint,
  round2,
} from './pricing'
import type { CartItem, CartSelection, PromoRule } from './types'
import { toProxyUrl } from './image-proxy'

const STORAGE_KEY = 'shop3c.cart.v1'
const MAX_QTY = 99

export interface AddToCartInput {
  productId: string
  slug: string
  name: string
  imageUrl: string
  selections: CartSelection[]
  unitPrice: number
  quantity: number
}

/** 加入购物车后的轻量提示内容 */
export interface CartToast {
  /** 每次加购都换一个新值，用作动画重置的 key */
  id: number
  name: string
  quantity: number
  specText: string
}

interface CartContextValue {
  items: CartItem[]
  isOpen: boolean
  hydrated: boolean
  open: () => void
  close: () => void
  add: (input: AddToCartInput) => void
  remove: (key: string) => void
  setQuantity: (key: string, quantity: number) => void
  clear: () => void
  count: number
  subtotal: number
  discount: number
  shipping: number
  total: number
  promoHint: string | null
  /** 用于生成下单幂等键：购物车内容变化则重新生成订单号 */
  signature: string
  /** 最近一次加购的提示；null 表示当前没有提示 */
  toast: CartToast | null
  dismissToast: () => void
}

const CartContext = createContext<CartContextValue | null>(null)

interface CartProviderProps {
  children: ReactNode
  promoRules: PromoRule[]
  shippingFee: number
  freeShippingThreshold: number
}

function clampQuantity(n: number): number {
  if (!Number.isFinite(n)) return 1
  return Math.min(MAX_QTY, Math.max(1, Math.floor(n)))
}

function isValidItem(item: unknown): item is CartItem {
  if (typeof item !== 'object' || item === null) return false
  const candidate = item as Record<string, unknown>
  return (
    typeof candidate.key === 'string' &&
    typeof candidate.productId === 'string' &&
    typeof candidate.name === 'string' &&
    typeof candidate.unitPrice === 'number' &&
    typeof candidate.quantity === 'number' &&
    Array.isArray(candidate.selections)
  )
}

export function CartProvider({
  children,
  promoRules,
  shippingFee,
  freeShippingThreshold,
}: CartProviderProps) {
  const [items, setItems] = useState<CartItem[]>([])
  const [isOpen, setIsOpen] = useState(false)
  const [hydrated, setHydrated] = useState(false)
  const [toast, setToast] = useState<CartToast | null>(null)

  // 首次挂载后从 localStorage 恢复；SSR 阶段保持空数组，避免水合不一致
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY)
      if (raw) {
        const parsed: unknown = JSON.parse(raw)
        if (Array.isArray(parsed)) {
          setItems(
            parsed.filter(isValidItem).map((item) => ({
              ...item,
              quantity: clampQuantity(item.quantity),
              // 存量购物车里存的是 cdn.sanity.io 绝对地址，国内取不到图。
              // 读出来时统一换成站内代理路径，否则老用户购物车里的图会一直是裂的。
              imageUrl: toProxyUrl(item.imageUrl),
            })),
          )
        }
      }
    } catch {
      // 本地数据损坏时直接忽略，使用空购物车
    }
    setHydrated(true)
  }, [])

  useEffect(() => {
    if (!hydrated) return
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items))
    } catch {
      // 隐私模式或存储已满时写入失败，不影响当前会话
    }
  }, [items, hydrated])

  const open = useCallback(() => setIsOpen(true), [])
  const close = useCallback(() => setIsOpen(false), [])
  const dismissToast = useCallback(() => setToast(null), [])

  const add = useCallback((input: AddToCartInput) => {
    const key = buildCartKey(input.productId, input.selections)
    setItems((prev) => {
      const index = prev.findIndex((item) => item.key === key)
      if (index === -1) {
        return [...prev, { ...input, key, quantity: clampQuantity(input.quantity) }]
      }
      const next = [...prev]
      next[index] = {
        ...next[index],
        unitPrice: input.unitPrice,
        quantity: clampQuantity(next[index].quantity + input.quantity),
      }
      return next
    })
    // 刻意**不**自动弹出购物车抽屉：连着加购多个商品时，抽屉反复遮挡页面
    // 会打断选规格的节奏。改为轻量提示，需要看清单时再自己点开。
    setToast({
      id: Date.now(),
      name: input.name,
      quantity: input.quantity,
      specText: input.selections.map((sel) => `${sel.group}：${sel.label}`).join(' / '),
    })
  }, [])

  const remove = useCallback((key: string) => {
    setItems((prev) => prev.filter((item) => item.key !== key))
  }, [])

  const setQuantity = useCallback((key: string, quantity: number) => {
    if (quantity < 1) {
      setItems((prev) => prev.filter((item) => item.key !== key))
      return
    }
    setItems((prev) =>
      prev.map((item) =>
        item.key === key ? { ...item, quantity: clampQuantity(quantity) } : item,
      ),
    )
  }, [])

  const clear = useCallback(() => setItems([]), [])

  const value = useMemo<CartContextValue>(() => {
    const subtotal = calcSubtotal(items)
    const discount = calcDiscount(subtotal, promoRules)
    const shipping = calcShipping(subtotal, shippingFee, freeShippingThreshold)
    const count = items.reduce((sum, item) => sum + item.quantity, 0)
    const signature = items
      .map((item) => `${item.key}x${item.quantity}`)
      .sort()
      .join('|')
    return {
      items,
      isOpen,
      hydrated,
      open,
      close,
      add,
      remove,
      setQuantity,
      clear,
      count,
      subtotal,
      discount,
      shipping,
      total: round2(Math.max(0, subtotal - discount + shipping)),
      promoHint: nextPromoHint(subtotal, promoRules),
      signature,
      toast,
      dismissToast,
    }
  }, [
    items,
    isOpen,
    hydrated,
    open,
    close,
    add,
    remove,
    setQuantity,
    clear,
    promoRules,
    shippingFee,
    freeShippingThreshold,
    toast,
    dismissToast,
  ])

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}

export function useCart(): CartContextValue {
  const context = useContext(CartContext)
  if (!context) {
    throw new Error('useCart 必须在 <CartProvider> 内部使用')
  }
  return context
}
