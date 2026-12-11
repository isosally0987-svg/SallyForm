'use client'

import { useEffect } from 'react'
import { CheckCircle2, ShoppingCart, X } from 'lucide-react'
import { useCart } from '@/lib/cart-context'

const AUTO_DISMISS_MS = 4500

/**
 * 加入购物车后的轻量提示。
 * 不抢焦点、不遮挡规格区，几秒后自动消失；想看清单就点「查看购物车」。
 */
export function CartToast() {
  const { toast, dismissToast, open, isOpen } = useCart()

  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(dismissToast, AUTO_DISMISS_MS)
    return () => window.clearTimeout(timer)
  }, [toast, dismissToast])

  // 抽屉已经开着的时候再叠一条提示没有意义
  if (!toast || isOpen) return null

  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 bottom-20 z-40 flex justify-center px-4 md:bottom-6"
    >
      <div className="pointer-events-auto flex w-full max-w-md items-center gap-3 rounded-2xl border border-gray-100 bg-white p-3 shadow-xl">
        <CheckCircle2 className="h-5 w-5 shrink-0 text-green-600" aria-hidden="true" />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium">
            已加入购物车
            <span className="ml-1 text-gray-500">× {toast.quantity}</span>
          </p>
          <p className="truncate text-xs text-gray-500">
            {toast.name}
            {toast.specText ? ` · ${toast.specText}` : ''}
          </p>
          <p className="mt-0.5 text-[11px] text-gray-400">已选的规格和数量都保留着，可以继续挑选</p>
        </div>
        <button
          type="button"
          onClick={() => {
            dismissToast()
            open()
          }}
          className="flex shrink-0 items-center gap-1 rounded-full bg-brand-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-brand-700"
        >
          <ShoppingCart className="h-3.5 w-3.5" aria-hidden="true" />
          查看
        </button>
        <button
          type="button"
          onClick={dismissToast}
          aria-label="关闭提示"
          className="shrink-0 rounded-full p-1 text-gray-400 transition hover:bg-gray-100 hover:text-gray-600"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  )
}
