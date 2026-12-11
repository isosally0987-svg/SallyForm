'use client'

import { useCallback, useEffect, useState } from 'react'
import clsx from 'clsx'
import {
  AlertCircle,
  CheckCircle2,
  ClipboardCopy,
  Loader2,
  LogOut,
  Package,
  RefreshCw,
  Search,
  Truck,
  XCircle,
} from 'lucide-react'
import { formatPrice } from '@/lib/pricing'
import {
  SHIPPING_CARRIERS,
  type AdminOrderView,
  type OrderStatus,
} from '@/lib/types'

const STATUS_TABS: { key: string; label: string }[] = [
  { key: 'all', label: '全部' },
  { key: 'pending_verify', label: '待核对' },
  { key: 'confirmed', label: '已确认' },
  { key: 'shipped', label: '已发货' },
  { key: 'completed', label: '已完成' },
  { key: 'cancelled', label: '已取消' },
]

const STATUS_STYLE: Record<OrderStatus, string> = {
  pending_verify: 'bg-amber-50 text-amber-700',
  confirmed: 'bg-blue-50 text-blue-700',
  shipped: 'bg-brand-50 text-brand-700',
  completed: 'bg-green-50 text-green-700',
  cancelled: 'bg-gray-100 text-gray-500',
}

interface ListResponse {
  orders?: AdminOrderView[]
  page?: number
  pageSize?: number
  total?: number
  counts?: Record<string, number>
  error?: string
}

function formatTime(value: string | null): string {
  if (!value) return '—'
  return new Date(value).toLocaleString('zh-CN', { hour12: false })
}

export function AdminOrdersClient() {
  const [orders, setOrders] = useState<AdminOrderView[]>([])
  const [counts, setCounts] = useState<Record<string, number>>({})
  const [status, setStatus] = useState('all')
  const [keyword, setKeyword] = useState('')
  const [appliedKeyword, setAppliedKeyword] = useState('')
  const [page, setPage] = useState(1)
  const [total, setTotal] = useState(0)
  const [pageSize, setPageSize] = useState(20)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(
    async (silent = false) => {
      if (!silent) setLoading(true)
      setError(null)
      try {
        const params = new URLSearchParams({ status, page: String(page) })
        if (appliedKeyword) params.set('q', appliedKeyword)
        const response = await fetch(`/api/admin/orders?${params.toString()}`)
        const data = (await response.json().catch(() => ({}))) as ListResponse
        if (response.status === 401) {
          window.location.href = '/admin/login'
          return
        }
        if (!response.ok) throw new Error(data.error ?? '读取订单失败')
        setOrders(data.orders ?? [])
        setCounts(data.counts ?? {})
        setTotal(data.total ?? 0)
        setPageSize(data.pageSize ?? 20)
      } catch (err) {
        setError(err instanceof Error ? err.message : '读取订单失败')
      } finally {
        if (!silent) setLoading(false)
      }
    },
    [status, page, appliedKeyword],
  )

  useEffect(() => {
    void load()
  }, [load])

  const handleSearch = (event: React.FormEvent) => {
    event.preventDefault()
    setPage(1)
    setAppliedKeyword(keyword.trim())
  }

  const handleLogout = async () => {
    await fetch('/api/admin/logout', { method: 'POST' })
    window.location.href = '/admin/login'
  }

  const applyOrderPatch = (
    orderNo: string,
    patch: Partial<AdminOrderView>,
  ) => {
    setOrders((prev) =>
      prev.map((order) => (order.orderNo === orderNo ? { ...order, ...patch } : order)),
    )
  }

  const totalPages = Math.max(1, Math.ceil(total / pageSize))

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 pb-20">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-bold">订单管理</h1>
          <p className="mt-0.5 text-xs text-gray-500">
            核对付款截图 → 确认收款 → 填写运单号发货 → 标记完成
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void load()}
            className="flex items-center gap-1.5 rounded-full border border-gray-200 px-3 py-1.5 text-xs text-gray-600 transition hover:border-brand-300 hover:text-brand-600"
          >
            <RefreshCw className={clsx('h-3.5 w-3.5', loading && 'animate-spin')} aria-hidden="true" />
            刷新
          </button>
          <button
            type="button"
            onClick={handleLogout}
            className="flex items-center gap-1.5 rounded-full border border-gray-200 px-3 py-1.5 text-xs text-gray-600 transition hover:border-red-200 hover:text-red-600"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            退出
          </button>
        </div>
      </header>

      {/* 状态筛选 */}
      <nav className="mt-5 flex gap-2 overflow-x-auto pb-1">
        {STATUS_TABS.map((tab) => {
          const active = status === tab.key
          const count = counts[tab.key] ?? 0
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => {
                setStatus(tab.key)
                setPage(1)
              }}
              className={clsx(
                'flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition',
                active
                  ? 'bg-brand-600 text-white'
                  : 'border border-gray-200 bg-white text-gray-600 hover:border-brand-300',
              )}
            >
              {tab.label}
              <span
                className={clsx(
                  'rounded-full px-1.5 text-[11px]',
                  active ? 'bg-white/20 text-white' : 'bg-gray-100 text-gray-500',
                )}
              >
                {count}
              </span>
            </button>
          )
        })}
      </nav>

      {/* 搜索 */}
      <form onSubmit={handleSearch} className="mt-4 flex gap-2">
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-gray-400"
            aria-hidden="true"
          />
          <input
            type="search"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder="搜索订单号或手机号"
            className="w-full rounded-full border border-gray-200 bg-white py-2 pr-3 pl-9 text-sm outline-none transition focus:border-brand-500"
          />
        </div>
        <button
          type="submit"
          className="shrink-0 rounded-full bg-brand-600 px-5 py-2 text-sm font-medium text-white transition hover:bg-brand-700"
        >
          搜索
        </button>
        {appliedKeyword ? (
          <button
            type="button"
            onClick={() => {
              setKeyword('')
              setAppliedKeyword('')
              setPage(1)
            }}
            className="shrink-0 rounded-full border border-gray-200 px-3 py-2 text-xs text-gray-500"
          >
            清除
          </button>
        ) : null}
      </form>

      {error ? (
        <p role="alert" className="mt-4 flex items-center gap-1.5 rounded-xl bg-red-50 px-3 py-2.5 text-sm text-red-600">
          <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          {error}
        </p>
      ) : null}

      {loading ? (
        <div className="mt-10 flex items-center justify-center gap-2 text-sm text-gray-500">
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          加载中…
        </div>
      ) : orders.length === 0 ? (
        <div className="mt-10 rounded-2xl border border-dashed border-gray-200 py-14 text-center">
          <Package className="mx-auto h-9 w-9 text-gray-300" aria-hidden="true" />
          <p className="mt-3 text-sm text-gray-500">这个筛选条件下没有订单</p>
        </div>
      ) : (
        <ul className="mt-4 space-y-3">
          {orders.map((order) => (
            <li key={order.orderNo}>
              <OrderCard
                order={order}
                onUpdated={(patch) => applyOrderPatch(order.orderNo, patch)}
                onRefresh={() => void load(true)}
              />
            </li>
          ))}
        </ul>
      )}

      {totalPages > 1 ? (
        <div className="mt-6 flex items-center justify-center gap-3 text-sm">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage((prev) => Math.max(1, prev - 1))}
            className="rounded-full border border-gray-200 px-4 py-1.5 disabled:cursor-not-allowed disabled:opacity-40"
          >
            上一页
          </button>
          <span className="text-gray-500">
            {page} / {totalPages}
          </span>
          <button
            type="button"
            disabled={page >= totalPages}
            onClick={() => setPage((prev) => Math.min(totalPages, prev + 1))}
            className="rounded-full border border-gray-200 px-4 py-1.5 disabled:cursor-not-allowed disabled:opacity-40"
          >
            下一页
          </button>
        </div>
      ) : null}
    </div>
  )
}

interface OrderCardProps {
  order: AdminOrderView
  onUpdated: (patch: Partial<AdminOrderView>) => void
  onRefresh: () => void
}

function OrderCard({ order, onUpdated, onRefresh }: OrderCardProps) {
  const [carrier, setCarrier] = useState(order.shippingCarrier ?? SHIPPING_CARRIERS[0])
  const [customCarrier, setCustomCarrier] = useState(
    order.shippingCarrier && !SHIPPING_CARRIERS.includes(order.shippingCarrier as never)
      ? order.shippingCarrier
      : '',
  )
  const [tracking, setTracking] = useState(order.trackingNo ?? '')
  const [note, setNote] = useState(order.adminNote ?? '')
  const [saving, setSaving] = useState(false)
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null)
  const [showShipForm, setShowShipForm] = useState(order.status === 'confirmed')

  const isCustomCarrier = carrier === '__custom__'
  const effectiveCarrier = isCustomCarrier ? customCarrier.trim() : carrier

  const patch = async (body: Record<string, unknown>, okText: string) => {
    if (saving) return
    setSaving(true)
    setFeedback(null)
    try {
      const response = await fetch(`/api/admin/orders/${order.orderNo}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      const data = (await response.json().catch(() => ({}))) as {
        error?: string
        order?: Partial<AdminOrderView>
      }
      if (response.status === 401) {
        window.location.href = '/admin/login'
        return
      }
      if (!response.ok) throw new Error(data.error ?? '操作失败')
      onUpdated(data.order ?? {})
      setFeedback({ type: 'ok', text: okText })
      onRefresh()
    } catch (err) {
      setFeedback({ type: 'err', text: err instanceof Error ? err.message : '操作失败' })
    } finally {
      setSaving(false)
    }
  }

  const handleShip = () => {
    if (!effectiveCarrier) {
      setFeedback({ type: 'err', text: '请选择或填写物流公司' })
      return
    }
    if (!tracking.trim()) {
      setFeedback({ type: 'err', text: '请填写运单号' })
      return
    }
    void patch(
      {
        status: 'shipped',
        shippingCarrier: effectiveCarrier,
        trackingNo: tracking.trim(),
      },
      '已标记为发货，买家可查到运单号',
    )
    setShowShipForm(false)
  }

  const copyText = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text)
      setFeedback({ type: 'ok', text: `${label}已复制` })
    } catch {
      setFeedback({ type: 'err', text: '复制失败，请手动选中复制' })
    }
  }

  return (
    <article className="rounded-2xl border border-gray-100 bg-white p-4 shadow-card sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            <p className="font-mono text-sm font-semibold">{order.orderNo}</p>
            <button
              type="button"
              onClick={() => void copyText(order.orderNo, '订单号')}
              aria-label="复制订单号"
              className="text-gray-400 transition hover:text-brand-600"
            >
              <ClipboardCopy className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
          <p className="mt-0.5 text-xs text-gray-500">
            下单 {formatTime(order.createdAt)}
            {order.updatedAt !== order.createdAt ? ` · 更新 ${formatTime(order.updatedAt)}` : ''}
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

      {/* 商品 */}
      <ul className="mt-3 divide-y divide-gray-100 border-t border-gray-100">
        {order.items.map((item, index) => (
          <li key={`${order.orderNo}-${index}`} className="flex justify-between gap-3 py-2">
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

      <div className="mt-2 flex justify-between border-t border-gray-100 pt-2 text-sm">
        <span className="text-gray-500">
          小计 {formatPrice(order.subtotal)}
          {order.discount > 0 ? ` − 满减 ${formatPrice(order.discount)}` : ''}
          {order.shipping > 0 ? ` + 运费 ${formatPrice(order.shipping)}` : ' · 免运费'}
        </span>
        <span className="font-bold text-brand-600">实付 {formatPrice(order.total)}</span>
      </div>

      {/* 收货信息（未脱敏，发货要用） */}
      <div className="mt-3 grid gap-1 rounded-xl bg-gray-50 p-3 text-xs text-gray-600 sm:grid-cols-2">
        <p>
          收货人：<span className="font-medium text-ink">{order.customerName}</span>
          <button
            type="button"
            onClick={() => void copyText(order.customerName, '收货人')}
            className="ml-1 text-gray-400 hover:text-brand-600"
            aria-label="复制收货人"
          >
            <ClipboardCopy className="inline h-3 w-3" aria-hidden="true" />
          </button>
        </p>
        <p>
          手机号：<span className="font-medium text-ink">{order.phone}</span>
          <button
            type="button"
            onClick={() => void copyText(order.phone, '手机号')}
            className="ml-1 text-gray-400 hover:text-brand-600"
            aria-label="复制手机号"
          >
            <ClipboardCopy className="inline h-3 w-3" aria-hidden="true" />
          </button>
        </p>
        <p className="sm:col-span-2">
          地址：<span className="font-medium text-ink">{order.address}</span>
          <button
            type="button"
            onClick={() => void copyText(order.address, '地址')}
            className="ml-1 text-gray-400 hover:text-brand-600"
            aria-label="复制地址"
          >
            <ClipboardCopy className="inline h-3 w-3" aria-hidden="true" />
          </button>
        </p>
        {order.note ? (
          <p className="sm:col-span-2 text-amber-700">买家备注：{order.note}</p>
        ) : null}
      </div>

      {/* 付款截图 + 物流 */}
      <div className="mt-3 flex flex-wrap items-start gap-4">
        {order.proofSignedUrl ? (
          <a
            href={order.proofSignedUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="group block w-24 shrink-0"
          >
            <img
              src={order.proofSignedUrl}
              alt="付款截图"
              className="h-24 w-24 rounded-lg border border-gray-200 object-cover transition group-hover:border-brand-500"
            />
            <span className="mt-1 block text-center text-[11px] text-gray-500">点击看大图</span>
          </a>
        ) : (
          <p className="text-xs text-gray-400">无付款截图</p>
        )}

        {order.status === 'shipped' || order.status === 'completed' ? (
          <div className="min-w-0 flex-1 rounded-xl border border-brand-100 bg-brand-50/50 p-3 text-xs">
            <p className="flex items-center gap-1.5 font-medium text-brand-700">
              <Truck className="h-3.5 w-3.5" aria-hidden="true" />
              {order.shippingCarrier ?? '物流'} · {order.trackingNo ?? '—'}
              {order.trackingNo ? (
                <button
                  type="button"
                  onClick={() => void copyText(order.trackingNo as string, '运单号')}
                  className="text-gray-400 hover:text-brand-600"
                  aria-label="复制运单号"
                >
                  <ClipboardCopy className="h-3 w-3" aria-hidden="true" />
                </button>
              ) : null}
            </p>
            <p className="mt-1 text-gray-500">发货时间 {formatTime(order.shippedAt)}</p>
            {order.status === 'shipped' ? (
              <button
                type="button"
                onClick={() => setShowShipForm((prev) => !prev)}
                className="mt-2 text-brand-600 underline"
              >
                {showShipForm ? '收起' : '修改运单号'}
              </button>
            ) : null}
          </div>
        ) : null}
      </div>

      {/* 发货表单 */}
      {showShipForm && (order.status === 'confirmed' || order.status === 'shipped') ? (
        <div className="mt-3 rounded-xl border border-gray-200 p-3">
          <p className="text-xs font-medium text-gray-700">发货信息</p>
          <div className="mt-2 grid gap-2 sm:grid-cols-2">
            <div>
              <label className="block text-xs text-gray-500" htmlFor={`carrier-${order.orderNo}`}>
                物流公司
              </label>
              <select
                id={`carrier-${order.orderNo}`}
                value={carrier}
                onChange={(e) => setCarrier(e.target.value)}
                className="mt-1 w-full rounded-lg border border-gray-200 px-2.5 py-2 text-sm outline-none focus:border-brand-500"
              >
                {SHIPPING_CARRIERS.map((name) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
                <option value="__custom__">其他（手动填写）</option>
              </select>
              {isCustomCarrier ? (
                <input
                  type="text"
                  value={customCarrier}
                  onChange={(e) => setCustomCarrier(e.target.value)}
                  placeholder="物流公司名称"
                  className="mt-2 w-full rounded-lg border border-gray-200 px-2.5 py-2 text-sm outline-none focus:border-brand-500"
                />
              ) : null}
            </div>
            <div>
              <label className="block text-xs text-gray-500" htmlFor={`tracking-${order.orderNo}`}>
                运单号
              </label>
              <input
                id={`tracking-${order.orderNo}`}
                type="text"
                value={tracking}
                onChange={(e) => setTracking(e.target.value)}
                placeholder="例如 SF1234567890"
                className="mt-1 w-full rounded-lg border border-gray-200 px-2.5 py-2 text-sm outline-none focus:border-brand-500"
              />
            </div>
          </div>
          <div className="mt-2 flex flex-wrap gap-2">
            <button
              type="button"
              disabled={saving}
              onClick={handleShip}
              className="rounded-full bg-brand-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-brand-700 disabled:opacity-60"
            >
              {order.status === 'shipped' ? '保存运单号' : '确认发货'}
            </button>
            <button
              type="button"
              onClick={() => setShowShipForm(false)}
              className="rounded-full border border-gray-200 px-4 py-2 text-xs text-gray-600"
            >
              取消
            </button>
          </div>
        </div>
      ) : null}

      {/* 内部备注 */}
      <div className="mt-3 flex gap-2">
        <input
          type="text"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="内部备注（买家看不到）"
          className="flex-1 rounded-lg border border-gray-200 px-2.5 py-1.5 text-xs outline-none focus:border-brand-500"
        />
        <button
          type="button"
          disabled={saving || note.trim() === (order.adminNote ?? '')}
          onClick={() => void patch({ adminNote: note }, '备注已保存')}
          className="shrink-0 rounded-full border border-gray-200 px-3 py-1.5 text-xs text-gray-600 disabled:cursor-not-allowed disabled:opacity-40"
        >
          保存备注
        </button>
      </div>

      {/* 主操作 */}
      <div className="mt-3 flex flex-wrap gap-2 border-t border-gray-100 pt-3">
        {order.status === 'pending_verify' ? (
          <button
            type="button"
            disabled={saving}
            onClick={() => void patch({ status: 'confirmed' }, '已确认收款')}
            className="flex items-center gap-1.5 rounded-full bg-blue-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-blue-700 disabled:opacity-60"
          >
            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
            已核对收款，确认订单
          </button>
        ) : null}

        {order.status === 'confirmed' && !showShipForm ? (
          <button
            type="button"
            onClick={() => setShowShipForm(true)}
            className="flex items-center gap-1.5 rounded-full bg-brand-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-brand-700"
          >
            <Truck className="h-3.5 w-3.5" aria-hidden="true" />
            填写运单号并发货
          </button>
        ) : null}

        {order.status === 'shipped' ? (
          <button
            type="button"
            disabled={saving}
            onClick={() => void patch({ status: 'completed' }, '已标记为完成')}
            className="flex items-center gap-1.5 rounded-full bg-green-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-green-700 disabled:opacity-60"
          >
            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
            买家已签收，标记完成
          </button>
        ) : null}

        {order.status === 'pending_verify' || order.status === 'confirmed' ? (
          <button
            type="button"
            disabled={saving}
            onClick={() => void patch({ status: 'cancelled' }, '订单已取消')}
            className="flex items-center gap-1.5 rounded-full border border-gray-200 px-4 py-2 text-xs text-gray-600 transition hover:border-red-200 hover:text-red-600 disabled:opacity-60"
          >
            <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
            取消订单
          </button>
        ) : null}

        {saving ? (
          <span className="flex items-center gap-1 text-xs text-gray-400">
            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            处理中…
          </span>
        ) : null}
      </div>

      {feedback ? (
        <p
          role="status"
          className={clsx(
            'mt-2 text-xs',
            feedback.type === 'ok' ? 'text-green-600' : 'text-red-600',
          )}
        >
          {feedback.text}
        </p>
      ) : null}
    </article>
  )
}
