'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { AlertCircle, Check, Minus, Plus, RotateCcw, ShieldCheck, ShoppingCart } from 'lucide-react'
import clsx from 'clsx'
import { useCart } from '@/lib/cart-context'
import { formatPrice, round2 } from '@/lib/pricing'
import { SpecSelector } from '@/components/SpecSelector'
import type { CartSelection, ProductVM } from '@/lib/types'

interface ProductDetailClientProps {
  product: ProductVM
}

/** 规格选择与数量的本地存储前缀，按商品 ID 区分 */
const SPEC_STORAGE_PREFIX = 'shop3c.spec.'

/**
 * 商品详情交互区：图集 + 规格点选 + 实时价格 + 加入购物车。
 * 移动端底部固定显示「已选规格 + 加入购物车」，避免长页面里找不到按钮。
 */
export function ProductDetailClient({ product }: ProductDetailClientProps) {
  const { add } = useCart()
  const selectorRef = useRef<HTMLDivElement>(null)
  const addedTimerRef = useRef<number | null>(null)

  const [activeImage, setActiveImage] = useState(product.mainImageUrl)
  const [quantity, setQuantity] = useState(1)
  const [attempted, setAttempted] = useState(false)
  const [hint, setHint] = useState<string | null>(null)
  const [justAdded, setJustAdded] = useState(false)
  const [restored, setRestored] = useState(false)

  // autoSelect 的规格组（如「随机」）进页面即选中
  const defaultSelected = useMemo(() => {
    const initial: Record<string, string> = {}
    for (const group of product.specGroups) {
      if (group.autoSelect && group.options.length > 0) {
        initial[group.name] = group.options[0].label
      }
    }
    return initial
  }, [product.specGroups])

  const [selected, setSelected] = useState<Record<string, string>>(defaultSelected)

  // 恢复上次的规格选择与数量。localStorage 在 SSR 阶段读不到，所以放在挂载后执行，
  // 否则服务端与客户端首帧不一致会触发水合报错。
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(SPEC_STORAGE_PREFIX + product.id)
      if (raw) {
        const parsed = JSON.parse(raw) as {
          selected?: Record<string, unknown>
          quantity?: unknown
        }
        const stored = parsed?.selected
        if (stored && typeof stored === 'object') {
          const valid: Record<string, string> = {}
          for (const group of product.specGroups) {
            const label = stored[group.name]
            // 商家可能改过规格或把某个选项下架了，只恢复仍然可选的
            if (
              typeof label === 'string' &&
              group.options.some((opt) => opt.label === label && opt.inStock !== false)
            ) {
              valid[group.name] = label
            }
          }
          setSelected((prev) => ({ ...prev, ...valid }))
        }
        const storedQty = Number(parsed?.quantity)
        if (Number.isFinite(storedQty) && storedQty >= 1) {
          setQuantity(Math.min(99, Math.floor(storedQty)))
        }
      }
    } catch {
      // 本地数据损坏时忽略，用默认值
    }
    setRestored(true)
    // 只在切换商品时恢复一次
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [product.id])

  // 选一次就存一次：关掉购物车抽屉、返回列表再进来、乃至刷新页面，选择都还在
  useEffect(() => {
    if (!restored) return
    try {
      window.localStorage.setItem(
        SPEC_STORAGE_PREFIX + product.id,
        JSON.stringify({ selected, quantity }),
      )
    } catch {
      // 隐私模式或存储已满时写入失败，不影响当前会话
    }
  }, [selected, quantity, restored, product.id])

  useEffect(() => {
    return () => {
      if (addedTimerRef.current) window.clearTimeout(addedTimerRef.current)
    }
  }, [])

  const missingGroups = useMemo(
    () => product.specGroups.filter((group) => group.required && !selected[group.name]),
    [product.specGroups, selected],
  )

  const unitPrice = useMemo(() => {
    let price = product.price
    for (const group of product.specGroups) {
      const label = selected[group.name]
      if (!label) continue
      const option = group.options.find((opt) => opt.label === label)
      if (option) price += option.priceDelta ?? 0
    }
    return round2(price)
  }, [product.price, product.specGroups, selected])

  const selections: CartSelection[] = useMemo(
    () =>
      product.specGroups
        .filter((group) => Boolean(selected[group.name]))
        .map((group) => ({ group: group.name, label: selected[group.name] })),
    [product.specGroups, selected],
  )

  const summaryText =
    selections.length > 0
      ? selections.map((sel) => `${sel.group}：${sel.label}`).join(' / ')
      : '请选择规格'

  // 有任何偏离默认值的选项时才显示「重置」，避免按钮长期占位
  const hasCustomSelection = useMemo(() => {
    if (quantity !== 1) return true
    const keys = Object.keys(selected)
    if (keys.length !== Object.keys(defaultSelected).length) return true
    return keys.some((key) => selected[key] !== defaultSelected[key])
  }, [selected, quantity, defaultSelected])

  const handleSelect = (groupName: string, label: string) => {
    setSelected((prev) => ({ ...prev, [groupName]: label }))
    setAttempted(false)
    setHint(null)
  }

  const handleAdd = () => {
    if (missingGroups.length > 0) {
      setAttempted(true)
      setHint(`请先选择：${missingGroups.map((group) => group.name).join('、')}`)
      selectorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })
      return
    }
    setHint(null)
    add({
      productId: product.id,
      slug: product.slug,
      name: product.name,
      imageUrl: product.mainImageUrl,
      selections,
      unitPrice,
      quantity,
    })
    // 按钮给一个短暂的确认态，配合底部提示条，明确告诉用户「加进去了」。
    // 这里刻意不清空选择，方便接着加同商品的其他规格。
    setJustAdded(true)
    if (addedTimerRef.current) window.clearTimeout(addedTimerRef.current)
    addedTimerRef.current = window.setTimeout(() => setJustAdded(false), 1400)
  }

  const handleReset = () => {
    setSelected(defaultSelected)
    setQuantity(1)
    setAttempted(false)
    setHint(null)
  }

  const images = product.galleryUrls.length > 0 ? product.galleryUrls : [product.mainImageUrl]

  return (
    <div className="mx-auto max-w-6xl px-4 pt-6 pb-28 md:pb-10">
      <div className="grid gap-8 lg:grid-cols-2">
        {/* 图集 */}
        <div>
          <div className="overflow-hidden rounded-2xl bg-gray-50">
            <img
              src={activeImage}
              alt={product.name}
              width={900}
              height={900}
              className="aspect-square w-full object-cover"
            />
          </div>
          {images.length > 1 ? (
            <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
              {images.map((url, index) => (
                <button
                  key={`${url}-${index}`}
                  type="button"
                  onClick={() => setActiveImage(url)}
                  aria-label={`查看第 ${index + 1} 张图`}
                  className={clsx(
                    'h-16 w-16 shrink-0 overflow-hidden rounded-lg border-2 transition',
                    activeImage === url ? 'border-brand-600' : 'border-transparent',
                  )}
                >
                  <img
                    src={url}
                    alt=""
                    width={64}
                    height={64}
                    className="h-full w-full object-cover"
                  />
                </button>
              ))}
            </div>
          ) : null}
        </div>

        {/* 购买区 */}
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-brand-50 px-2.5 py-0.5 text-xs font-medium text-brand-600">
              {product.categoryTitle}
            </span>
            {product.promoTag ? (
              <span className="rounded-full bg-red-500 px-2.5 py-0.5 text-xs font-medium text-white">
                {product.promoTag}
              </span>
            ) : null}
            {!product.inStock ? (
              <span className="rounded-full bg-gray-900 px-2.5 py-0.5 text-xs font-medium text-white">
                已售罄
              </span>
            ) : null}
          </div>

          <h1 className="mt-2 text-xl font-bold sm:text-2xl">{product.name}</h1>

          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-brand-600 sm:text-3xl">
              {formatPrice(unitPrice)}
            </span>
            {unitPrice !== product.price ? (
              <span className="text-sm text-gray-400">基础价 {formatPrice(product.price)}</span>
            ) : null}
          </div>

          {product.description ? (
            <p className="mt-3 text-sm leading-relaxed text-gray-600">{product.description}</p>
          ) : null}

          <div ref={selectorRef} className="mt-5">
            {product.specGroups.length > 0 ? (
              <SpecSelector
                groups={product.specGroups}
                selected={selected}
                onSelect={handleSelect}
                highlightMissing={attempted}
              />
            ) : (
              <p className="rounded-xl border border-gray-100 bg-gray-50/60 p-3 text-sm text-gray-600">
                该商品无规格可选，可直接加入购物车。
              </p>
            )}
          </div>

          {/* 已选规格实时回显 */}
          <div className="mt-4 flex items-center justify-between gap-2 rounded-xl bg-gray-50 px-3 py-2.5 text-sm">
            <p className="min-w-0">
              <span className="text-gray-500">已选规格：</span>
              <span className="font-medium">{summaryText}</span>
            </p>
            {hasCustomSelection ? (
              <button
                type="button"
                onClick={handleReset}
                className="flex shrink-0 items-center gap-1 text-xs text-gray-400 transition hover:text-brand-600"
              >
                <RotateCcw className="h-3 w-3" aria-hidden="true" />
                重置
              </button>
            ) : null}
          </div>

          {hint ? (
            <p role="alert" className="mt-3 flex items-center gap-1.5 text-sm font-medium text-red-600">
              <AlertCircle className="h-4 w-4" aria-hidden="true" />
              {hint}
            </p>
          ) : null}

          {/* 数量 + 加入购物车 */}
          <div className="mt-5 flex flex-wrap items-center gap-3">
            <div className="flex items-center rounded-full border border-gray-200">
              <button
                type="button"
                onClick={() => setQuantity((prev) => Math.max(1, prev - 1))}
                aria-label="减少数量"
                className="p-2.5 text-gray-600 transition hover:text-brand-600"
              >
                <Minus className="h-4 w-4" aria-hidden="true" />
              </button>
              <span className="min-w-[2.5rem] text-center text-sm font-medium">{quantity}</span>
              <button
                type="button"
                onClick={() => setQuantity((prev) => Math.min(99, prev + 1))}
                aria-label="增加数量"
                className="p-2.5 text-gray-600 transition hover:text-brand-600"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <button
              type="button"
              onClick={handleAdd}
              disabled={!product.inStock}
              className={clsx(
                'flex flex-1 items-center justify-center gap-2 rounded-full py-3 text-sm font-semibold text-white transition',
                !product.inStock
                  ? 'cursor-not-allowed bg-gray-300'
                  : justAdded
                    ? 'bg-green-600'
                    : 'bg-brand-600 hover:bg-brand-700',
              )}
            >
              {!product.inStock ? (
                '暂时缺货'
              ) : justAdded ? (
                <>
                  <Check className="h-4 w-4" aria-hidden="true" />
                  已加入购物车
                </>
              ) : (
                <>
                  <ShoppingCart className="h-4 w-4" aria-hidden="true" />
                  加入购物车
                </>
              )}
            </button>
          </div>

          <p className="mt-4 flex items-center gap-1.5 text-xs text-gray-500">
            <ShieldCheck className="h-4 w-4 text-brand-600" aria-hidden="true" />
            正品保障 · 7 天无理由退货 · 质量问题 15 天换新
          </p>
        </div>
      </div>

      {/* 移动端底部固定操作栏 */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-gray-200 bg-white/95 px-4 pt-2.5 pb-safe backdrop-blur md:hidden">
        <div className="flex items-center gap-3">
          <div className="min-w-0 flex-1">
            <p className="text-base font-bold text-brand-600">
              {formatPrice(round2(unitPrice * quantity))}
            </p>
            <p className="truncate text-xs text-gray-500">{summaryText}</p>
          </div>
          <button
            type="button"
            onClick={handleAdd}
            disabled={!product.inStock}
            className={clsx(
              'shrink-0 rounded-full px-5 py-2.5 text-sm font-semibold text-white transition',
              !product.inStock
                ? 'cursor-not-allowed bg-gray-300'
                : justAdded
                  ? 'bg-green-600'
                  : 'bg-brand-600',
            )}
          >
            {!product.inStock ? '暂时缺货' : justAdded ? '已加入 ✓' : '加入购物车'}
          </button>
        </div>
      </div>
    </div>
  )
}
