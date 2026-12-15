'use client'

import { useState, type FormEvent } from 'react'
import Link from 'next/link'
import { AlertCircle, CheckCircle2, ClipboardCopy, Loader2, PackageSearch, Search, Truck } from 'lucide-react'
import clsx from 'clsx'
import { isSupabaseConfigured } from '@/lib/upload'
import { formatPrice } from '@/lib/pricing'
import { CustomerServiceEntry } from '@/components/CustomerServiceEntry'
import type { OrderLookupResult, OrderStatus } from '@/lib/types'

interface OrderLookupClientProps {
  initialPhone6: string
  customerService: {
    text: string
    url: string
    qrUrl: string
    wechatId: string
    hours: string
    note: string
  }
}

/** 订单进度条：下单 → 待核对 → 已确认 → 已发货 → 已完成 */
const STEPS: { key: OrderStatus; label: string }[] = [
  { key: 'pending_verify', label: '待核对' },
  { key: 'confirmed', label: '已确认' },
  { key: 'shipped', label: '已发货' },
  { key: 'completed', label: '已完成' },
]

const STATUS_STYLE: Record<OrderStatus, string> = {
  pending_verify: 'bg-amber-50 text-amber-700',
  confirmed: 'bg-blue-50 text-blue-700',
  shipped: 'bg-brand-50 text-brand-700',
  completed: 'bg-green-50 text-green-700',
  cancelled: 'bg-gray-100 text-gray-500',
}

export function OrderLookupClient({ initialPhone6, customerService }: OrderLookupClientProps) {
  const [phone6, setPhone6] = useState(initialPhone6)
  const [orderNo, setOrderNo] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [orders, setOrders] = useState<OrderLookupResult[] | null>(null)

  const handleSearch = async (event: FormEvent) => {
    event.preventDefault()
    if (loading) return
    if (!/^\d{6}$/.test(phone6.trim())) {
      setError('请输入手机号后六位数字')
      return
    }
    setError(null)
    setLoading(true)
    try {
      const params = new URLSearchParams({ phone6: phone6.trim() })
      if (orderNo.trim()) params.set('orderNo', orderNo.trim().toUpperCase())
      const response = await fetch(`/api/orders/lookup?${params.toString()}`)
      const data = (await response.json()) as { orders?: OrderLookupResult[]; error?: string }
      if (!response.ok) {
        throw new Error(data.error ?? '查询失败，请稍后重试')
      }
      setOrders(data.orders ?? [])
    } catch (err) {
      setOrders(null)
      setError(err instanceof Error ? err.message : '查询失败，请稍后重试')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="text-xl font-bold">订单查询</h1>
      <p className="mt-1 text-sm text-gray-500">
        输入下单时填写的手机号后六位即可查看订单进度；也可叠加订单号精确查询。
      </p>

      {!isSupabaseConfigured ? (
        <p className="mt-4 rounded-lg bg-amber-50 px-4 py-2 text-xs text-amber-700">
          演示模式：未配置 Supabase，订单查询不可用。配置好环境变量后即可正常查询。
        </p>
      ) : null}

      <form onSubmit={handleSearch} className="mt-6 rounded-2xl border border-gray-100 bg-white p-4 shadow-card sm:p-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="phone6" className="block text-sm font-medium text-gray-700">
              手机号后六位 <span className="text-red-500">*</span>
            </label>
            <input
              id="phone6"
              type="text"
              inputMode="numeric"
              maxLength={6}
              required
              value={phone6}
              onChange={(e) => setPhone6(e.target.value.replace(/\D/g, '').slice(0, 6))}
              placeholder="例如 123456"
              className="mt-1.5 w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm outline-none transition focus:border-brand-500"
            />
          </div>

          <div>
            <label htmlFor="orderNo" className="block text-sm font-medium text-gray-700">
              订单号（选填）
            </label>
            <input
              id="orderNo"
              type="text"
              value={orderNo}
              onChange={(e) => setOrderNo(e.target.value)}
              placeholder="SO20261209-123456"
              className="mt-1.5 w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm outline-none transition focus:border-brand-500"
            />
          </div>
        </div>

        {error ? (
          <p role="alert" className="mt-4 flex items-start gap-1.5 text-sm text-red-600">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </p>
        ) : null}

        <button
          type="submit"
          disabled={loading || !isSupabaseConfigured}
          className={clsx(
            'mt-5 flex w-full items-center justify-center gap-2 rounded-full py-3 text-sm font-semibold text-white transition sm:w-auto sm:px-8',
            loading || !isSupabaseConfigured
              ? 'cursor-not-allowed bg-brand-500/60'
              : 'bg-brand-600 hover:bg-brand-700',
          )}
        >
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              查询中…
            </>
          ) : (
            <>
              <Search className="h-4 w-4" aria-hidden="true" />
              查询订单
            </>
          )}
        </button>
      </form>

      {orders !== null ? (
        orders.length === 0 ? (
          <div className="mt-6 rounded-2xl border border-dashed border-gray-200 py-14 text-center">
            <PackageSearch className="mx-auto h-10 w-10 text-gray-300" aria-hidden="true" />
            <p className="mt-3 text-sm text-gray-500">没有查到匹配的订单</p>
            <p className="mt-1 text-xs text-gray-400">
              请确认手机号后六位与下单时填写的一致
            </p>
          </div>
        ) : (
          <ul className="mt-6 space-y-4">
            {orders.map((order) => (
              <li
                key={order.orderNo}
                className="rounded-2xl border border-gray-100 bg-white p-4 shadow-card sm:p-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-mono text-sm font-semibold">{order.orderNo}</p>
                    <p className="mt-0.5 text-xs text-gray-500">
                      下单时间：{new Date(order.createdAt).toLocaleString('zh-CN')}
                    </p>
                  </div>
                  <span
                    className={clsx(
                      'rounded-full px-3 py-1 text-xs font-medium',
                      STATUS_STYLE[order.status] ?? 'bg-gray-100 text-gray-600',
                    )}
                  >
                    {order.statusLabel}
                  </span>
                </div>

                {/* 进度条 */}
                {order.status === 'cancelled' ? (
                  <p className="mt-4 rounded-lg bg-gray-50 px-3 py-2 text-xs text-gray-500">
                    该订单已取消，如有疑问请
                    <CustomerServiceEntry variant="inline" {...customerService} text="联系客服" />
                  </p>
                ) : (
                  <ol className="mt-4 grid grid-cols-4 gap-2">
                    {STEPS.map((step, index) => {
                      const currentIndex = STEPS.findIndex((s) => s.key === order.status)
                      const done = index <= currentIndex
                      return (
                        <li key={step.key} className="flex flex-col items-center gap-1">
                          <span
                            className={clsx(
                              'flex h-6 w-6 items-center justify-center rounded-full text-xs',
                              done
                                ? 'bg-brand-600 text-white'
                                : 'border border-gray-200 text-gray-400',
                            )}
                          >
                            {done ? <CheckCircle2 className="h-4 w-4" aria-hidden="true" /> : index + 1}
                          </span>
                          <span
                            className={clsx(
                              'text-[11px]',
                              done ? 'font-medium text-ink' : 'text-gray-400',
                            )}
                          >
                            {step.label}
                          </span>
                        </li>
                      )
                    })}
                  </ol>
                )}

                {/* 物流信息：只有商家填了运单号才有 */}
                {order.trackingNo ? (
                  <div className="mt-4 rounded-xl border border-brand-100 bg-brand-50/60 p-3">
                    <p className="flex flex-wrap items-center gap-1.5 text-sm font-medium text-brand-700">
                      <Truck className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>{order.shippingCarrier ?? '物流'}</span>
                      <span className="font-mono">{order.trackingNo}</span>
                      <button
                        type="button"
                        onClick={() => void navigator.clipboard?.writeText(order.trackingNo ?? '')}
                        aria-label="复制运单号"
                        className="text-brand-600/70 transition hover:text-brand-700"
                      >
                        <ClipboardCopy className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </p>
                    {order.shippedAt ? (
                      <p className="mt-1 text-xs text-gray-500">
                        发货时间：{new Date(order.shippedAt).toLocaleString('zh-CN')}
                      </p>
                    ) : null}
                    <p className="mt-1 text-xs text-gray-400">
                      可凭运单号在对应物流公司官网或小程序查询轨迹
                    </p>
                  </div>
                ) : null}

                <ul className="mt-4 divide-y divide-gray-100 border-t border-gray-100">
                  {order.items.map((item, index) => (
                    <li key={`${order.orderNo}-${index}`} className="flex justify-between gap-3 py-2.5">
                      <div className="min-w-0">
                        <p className="text-sm">{item.name}</p>
                        {item.selections.length > 0 ? (
                          <p className="mt-0.5 text-xs text-gray-500">
                            {item.selections.map((sel) => `${sel.group}：${sel.label}`).join(' / ')}
                          </p>
                        ) : null}
                      </div>
                      <div className="shrink-0 text-right text-sm">
                        <p>{formatPrice(item.lineTotal)}</p>
                        <p className="text-xs text-gray-500">× {item.quantity}</p>
                      </div>
                    </li>
                  ))}
                </ul>

                <dl className="mt-3 space-y-1 border-t border-gray-100 pt-3 text-sm">
                  {order.discount > 0 ? (
                    <div className="flex justify-between text-red-600">
                      <dt>满减优惠</dt>
                      <dd>-{formatPrice(order.discount)}</dd>
                    </div>
                  ) : null}
                  <div className="flex justify-between text-gray-600">
                    <dt>运费</dt>
                    <dd>{order.shipping === 0 ? '免运费' : formatPrice(order.shipping)}</dd>
                  </div>
                  <div className="flex justify-between font-bold">
                    <dt>实付金额</dt>
                    <dd className="text-brand-600">{formatPrice(order.total)}</dd>
                  </div>
                </dl>

                <div className="mt-3 space-y-1 border-t border-gray-100 pt-3 text-xs text-gray-500">
                  <p>收货人：{order.customerNameMasked}</p>
                  <p>手机号：{order.phoneMasked}</p>
                  <p>地址：{order.addressMasked}</p>
                  {order.proofSignedUrl ? (
                    <p>
                      付款截图：
                      <a
                        href={order.proofSignedUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-brand-600 underline"
                      >
                        查看（1 小时内有效）
                      </a>
                    </p>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
        )
      ) : null}

      <p className="mt-8 text-center text-xs text-gray-400">
        查不到订单？<Link href="/" className="text-brand-600 underline">返回首页</Link> 或
        <CustomerServiceEntry variant="inline" {...customerService} text="联系在线客服" />
      </p>
    </div>
  )
}
