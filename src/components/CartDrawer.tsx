'use client'

import { useEffect } from 'react'
import Link from 'next/link'
import { Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react'
import { useCart } from '@/lib/cart-context'
import { formatPrice } from '@/lib/pricing'

/** 右侧购物车抽屉：增减数量、删除、合计与满减提示、跳转结算 */
export function CartDrawer() {
  const {
    items,
    isOpen,
    close,
    setQuantity,
    remove,
    subtotal,
    discount,
    shipping,
    total,
    promoHint,
    count,
  } = useCart()

  useEffect(() => {
    if (!isOpen) return
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') close()
    }
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', handleKey)
    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', handleKey)
    }
  }, [isOpen, close])

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="fixed inset-0 bg-black/40 transition-opacity"
        onClick={close}
        aria-hidden="true"
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-label="购物车"
        className="relative z-10 flex h-full w-full max-w-md flex-col bg-white shadow-xl"
      >
        <div className="flex items-center justify-between border-b border-gray-100 px-4 py-3">
          <h2 className="text-base font-semibold">
            购物车
            {count > 0 ? <span className="ml-1 text-sm text-gray-500">（{count} 件）</span> : null}
          </h2>
          <button
            type="button"
            onClick={close}
            aria-label="关闭购物车"
            className="rounded-full p-1.5 text-gray-500 transition hover:bg-gray-100"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {promoHint ? (
          <p className="bg-brand-50 px-4 py-2 text-xs font-medium text-brand-700">{promoHint}</p>
        ) : null}

        <div className="flex-1 overflow-y-auto px-4 py-3">
          {items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center gap-3 text-center text-gray-500">
              <ShoppingBag className="h-10 w-10 text-gray-300" aria-hidden="true" />
              <p className="text-sm">购物车还是空的</p>
              <Link
                href="/"
                onClick={close}
                className="rounded-full bg-brand-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-brand-700"
              >
                去逛逛
              </Link>
            </div>
          ) : (
            <ul className="divide-y divide-gray-100">
              {items.map((item) => (
                <li key={item.key} className="flex gap-3 py-3">
                  <img
                    src={item.imageUrl}
                    alt={item.name}
                    width={72}
                    height={72}
                    className="h-[72px] w-[72px] shrink-0 rounded-lg bg-gray-50 object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <Link
                      href={`/products/${item.slug}`}
                      onClick={close}
                      className="line-clamp-1 text-sm font-medium hover:text-brand-600"
                    >
                      {item.name}
                    </Link>
                    {item.selections.length > 0 ? (
                      <p className="mt-0.5 text-xs text-gray-500">
                        {item.selections.map((sel) => `${sel.group}：${sel.label}`).join(' / ')}
                      </p>
                    ) : null}
                    <div className="mt-2 flex items-center justify-between">
                      <span className="text-sm font-semibold text-brand-600">
                        {formatPrice(item.unitPrice)}
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setQuantity(item.key, item.quantity - 1)}
                          aria-label={`减少「${item.name}」数量`}
                          className="rounded border border-gray-200 p-1 text-gray-600 transition hover:border-brand-300"
                        >
                          <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <span className="min-w-[2rem] text-center text-sm">{item.quantity}</span>
                        <button
                          type="button"
                          onClick={() => setQuantity(item.key, item.quantity + 1)}
                          aria-label={`增加「${item.name}」数量`}
                          className="rounded border border-gray-200 p-1 text-gray-600 transition hover:border-brand-300"
                        >
                          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => remove(item.key)}
                          aria-label={`删除「${item.name}」`}
                          className="ml-1 rounded p-1 text-gray-400 transition hover:text-red-500"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {items.length > 0 ? (
          <div className="border-t border-gray-100 px-4 py-3 pb-safe">
            <dl className="space-y-1 text-sm">
              <div className="flex justify-between text-gray-600">
                <dt>商品小计</dt>
                <dd>{formatPrice(subtotal)}</dd>
              </div>
              {discount > 0 ? (
                <div className="flex justify-between text-red-600">
                  <dt>满减优惠</dt>
                  <dd>-{formatPrice(discount)}</dd>
                </div>
              ) : null}
              <div className="flex justify-between text-gray-600">
                <dt>运费</dt>
                <dd>{shipping === 0 ? '免运费' : formatPrice(shipping)}</dd>
              </div>
              <div className="flex justify-between pt-1 text-base font-semibold">
                <dt>应付</dt>
                <dd className="text-brand-600">{formatPrice(total)}</dd>
              </div>
            </dl>

            <div className="mt-3 flex gap-2">
              <button
                type="button"
                onClick={close}
                className="flex-1 rounded-full border border-gray-200 py-3 text-sm font-medium text-gray-600 transition hover:border-brand-300 hover:text-brand-600"
              >
                继续购物
              </button>
              <Link
                href="/checkout"
                onClick={close}
                className="flex-1 rounded-full bg-brand-600 py-3 text-center text-sm font-semibold text-white transition hover:bg-brand-700"
              >
                去结算
              </Link>
            </div>
            <p className="mt-2 text-center text-[11px] text-gray-400">
              关闭后购物车会保留，商品页已选的规格也不会丢
            </p>
          </div>
        ) : null}
      </div>
    </div>
  )
}
