'use client'

import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import Link from 'next/link'
import { AlertCircle, CheckCircle2, Loader2, ShoppingBag, Upload } from 'lucide-react'
import clsx from 'clsx'
import { useCart } from '@/lib/cart-context'
import { formatPrice, generateOrderNo, round2 } from '@/lib/pricing'
import { isSupabaseConfigured, uploadPaymentProof, validateProofFile } from '@/lib/upload'
import type { SiteSettingsVM } from '@/lib/types'

interface CheckoutFormProps {
  settings: SiteSettingsVM
}

type Phase = 'idle' | 'uploading' | 'submitting' | 'success'

const PHONE_RE = /^1[3-9]\d{9}$/

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

export function CheckoutForm({ settings }: CheckoutFormProps) {
  const { items, subtotal, discount, shipping, total, clear, signature, hydrated } = useCart()

  const [form, setForm] = useState({
    customerName: '',
    phone: '',
    address: '',
    note: '',
  })
  const [file, setFile] = useState<File | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [progress, setProgress] = useState(0)
  const [phase, setPhase] = useState<Phase>('idle')
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<{ orderNo: string; demo: boolean } | null>(null)
  const [orderNo, setOrderNo] = useState('')
  const previewRef = useRef<string | null>(null)

  /**
   * 订单号按「购物车内容」缓存：同一份购物车无论刷新多少次、点几次提交，
   * 用的都是同一个订单号，配合数据库唯一约束杜绝重复订单。
   */
  useEffect(() => {
    if (!hydrated || signature === '') return
    const key = `shop3c.orderno.${signature}`
    let stored = window.sessionStorage.getItem(key)
    if (!stored) {
      stored = generateOrderNo()
      window.sessionStorage.setItem(key, stored)
    }
    setOrderNo(stored)
  }, [signature, hydrated])

  useEffect(() => {
    return () => {
      if (previewRef.current) URL.revokeObjectURL(previewRef.current)
    }
  }, [])

  const submitting = phase === 'uploading' || phase === 'submitting'

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const picked = event.target.files?.[0] ?? null
    if (!picked) return
    const validation = validateProofFile(picked)
    if (!validation.ok) {
      setError(validation.error ?? '文件不符合要求')
      event.target.value = ''
      return
    }
    setError(null)
    setFile(picked)
    if (previewRef.current) URL.revokeObjectURL(previewRef.current)
    const url = URL.createObjectURL(picked)
    previewRef.current = url
    setPreviewUrl(url)
  }

  const validate = (): string | null => {
    if (form.customerName.trim().length < 2) return '请填写收货人姓名（至少 2 个字）'
    if (!PHONE_RE.test(form.phone.trim())) return '请填写有效的 11 位手机号'
    if (form.address.trim().length < 5) return '请填写详细的收货地址'
    if (!file) return '请上传付款详情截图'
    if (orderNo === '') return '订单号尚未生成，请稍候再试'
    return null
  }

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    // 防重复点击：上传或提交进行中直接忽略
    if (submitting || phase === 'success') return

    const validationError = validate()
    if (validationError) {
      setError(validationError)
      return
    }
    setError(null)

    try {
      setPhase('uploading')
      setProgress(0)

      let proofPath: string
      if (isSupabaseConfigured) {
        proofPath = await uploadPaymentProof(file as File, orderNo, setProgress)
      } else {
        // 演示模式：模拟上传进度，不真实存储
        for (const step of [20, 40, 60, 80, 100]) {
          await sleep(120)
          setProgress(step)
        }
        proofPath = `demo/${orderNo}`
      }

      setPhase('submitting')

      if (isSupabaseConfigured) {
        const response = await fetch('/api/orders', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            orderNo,
            customerName: form.customerName.trim(),
            phone: form.phone.trim(),
            address: form.address.trim(),
            note: form.note.trim(),
            proofPath,
            items: items.map((item) => ({
              productId: item.productId,
              quantity: item.quantity,
              selections: item.selections,
            })),
          }),
        })
        const data = (await response.json()) as { orderNo?: string; error?: string }
        if (!response.ok) {
          throw new Error(data.error ?? '订单提交失败，请稍后重试')
        }
        setResult({ orderNo: data.orderNo ?? orderNo, demo: false })
      } else {
        await sleep(500)
        setResult({ orderNo, demo: true })
      }

      setPhase('success')
      clear()
    } catch (err) {
      setError(err instanceof Error ? err.message : '提交失败，请重试')
      setPhase('idle')
    }
  }

  // ---------- 提交成功 ----------
  if (phase === 'success' && result) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center">
        <CheckCircle2 className="mx-auto h-12 w-12 text-green-600" aria-hidden="true" />
        <h1 className="mt-4 text-xl font-bold">订单已提交，等待核对</h1>
        <p className="mt-2 text-sm text-gray-600">
          订单号：<span className="font-mono font-semibold text-ink">{result.orderNo}</span>
        </p>
        <p className="mt-1 text-sm text-gray-600">
          我们核对到账后会更新订单状态，可随时凭手机号后六位查询进度。
        </p>
        {result.demo ? (
          <p className="mt-4 rounded-lg bg-amber-50 px-4 py-2 text-xs text-amber-700">
            演示模式：未配置 Supabase，本次订单没有真实入库。
          </p>
        ) : null}
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link
            href={`/orders?phone6=${encodeURIComponent(form.phone.trim().slice(-6))}`}
            className="rounded-full bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-700"
          >
            查看订单状态
          </Link>
          <Link
            href="/"
            className="rounded-full border border-gray-200 px-5 py-2.5 text-sm font-medium text-gray-700 transition hover:border-brand-300"
          >
            继续购物
          </Link>
        </div>
      </div>
    )
  }

  // ---------- 空购物车 ----------
  if (hydrated && items.length === 0) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center">
        <ShoppingBag className="mx-auto h-12 w-12 text-gray-300" aria-hidden="true" />
        <h1 className="mt-4 text-lg font-bold">购物车是空的</h1>
        <p className="mt-2 text-sm text-gray-500">先挑几件配件，再来结算吧。</p>
        <Link
          href="/"
          className="mt-6 inline-block rounded-full bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-700"
        >
          去逛逛
        </Link>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <h1 className="text-xl font-bold">确认订单</h1>

      {!isSupabaseConfigured ? (
        <p className="mt-3 rounded-lg bg-amber-50 px-4 py-2 text-xs text-amber-700">
          演示模式：未配置 Supabase，截图与订单不会真实保存。配置好环境变量后即切换为真实流程。
        </p>
      ) : null}

      <form onSubmit={handleSubmit} className="mt-6 grid gap-6 lg:grid-cols-12">
        {/* 左：收货信息 */}
        <section className="lg:col-span-7">
          <div className="rounded-2xl border border-gray-100 bg-white p-4 shadow-card sm:p-5">
            <h2 className="text-base font-semibold">收货信息</h2>

            <div className="mt-4 space-y-4">
              <div>
                <label htmlFor="customerName" className="block text-sm font-medium text-gray-700">
                  收货人姓名 <span className="text-red-500">*</span>
                </label>
                <input
                  id="customerName"
                  name="customerName"
                  type="text"
                  required
                  autoComplete="name"
                  value={form.customerName}
                  onChange={(e) => setForm({ ...form, customerName: e.target.value })}
                  placeholder="请填写收货人姓名"
                  className="mt-1.5 w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm outline-none transition focus:border-brand-500"
                />
              </div>

              <div>
                <label htmlFor="phone" className="block text-sm font-medium text-gray-700">
                  手机号 <span className="text-red-500">*</span>
                </label>
                <input
                  id="phone"
                  name="phone"
                  type="tel"
                  required
                  inputMode="numeric"
                  autoComplete="tel"
                  maxLength={11}
                  value={form.phone}
                  onChange={(e) =>
                    setForm({ ...form, phone: e.target.value.replace(/\D/g, '').slice(0, 11) })
                  }
                  placeholder="11 位手机号，用于查询订单"
                  className="mt-1.5 w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm outline-none transition focus:border-brand-500"
                />
              </div>

              <div>
                <label htmlFor="address" className="block text-sm font-medium text-gray-700">
                  收货地址 <span className="text-red-500">*</span>
                </label>
                <textarea
                  id="address"
                  name="address"
                  required
                  rows={3}
                  autoComplete="street-address"
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                  placeholder="省 / 市 / 区 + 街道门牌号"
                  className="mt-1.5 w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm outline-none transition focus:border-brand-500"
                />
              </div>

              <div>
                <label htmlFor="note" className="block text-sm font-medium text-gray-700">
                  订单备注（选填）
                </label>
                <input
                  id="note"
                  name="note"
                  type="text"
                  maxLength={200}
                  value={form.note}
                  onChange={(e) => setForm({ ...form, note: e.target.value })}
                  placeholder="如：工作日送货、放丰巢柜等"
                  className="mt-1.5 w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm outline-none transition focus:border-brand-500"
                />
              </div>
            </div>
          </div>

          {/* 订单明细 */}
          <div className="mt-6 rounded-2xl border border-gray-100 bg-white p-4 shadow-card sm:p-5">
            <h2 className="text-base font-semibold">订单明细</h2>
            <ul className="mt-3 divide-y divide-gray-100">
              {items.map((item) => (
                <li key={item.key} className="flex items-start gap-3 py-3">
                  <img
                    src={item.imageUrl}
                    alt={item.name}
                    width={56}
                    height={56}
                    className="h-14 w-14 shrink-0 rounded-lg bg-gray-50 object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="line-clamp-1 text-sm font-medium">{item.name}</p>
                    {item.selections.length > 0 ? (
                      <p className="mt-0.5 text-xs text-gray-500">
                        {item.selections.map((sel) => `${sel.group}：${sel.label}`).join(' / ')}
                      </p>
                    ) : null}
                    <p className="mt-1 text-xs text-gray-500">
                      {formatPrice(item.unitPrice)} × {item.quantity}
                    </p>
                  </div>
                  <span className="shrink-0 text-sm font-semibold">
                    {formatPrice(round2(item.unitPrice * item.quantity))}
                  </span>
                </li>
              ))}
            </ul>

            <dl className="mt-3 space-y-1 border-t border-gray-100 pt-3 text-sm">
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
              <div className="flex justify-between pt-1 text-base font-bold">
                <dt>应付金额</dt>
                <dd className="text-brand-600">{formatPrice(total)}</dd>
              </div>
            </dl>
          </div>
        </section>

        {/* 右：订单号 + 收款码 + 上传截图 + 提交 */}
        <section className="lg:col-span-5">
          <div className="rounded-2xl border border-gray-100 bg-white p-4 shadow-card sm:p-5">
            <h2 className="text-base font-semibold">扫码付款</h2>

            <p className="mt-3 text-sm text-gray-600">
              订单号：
              <span className="font-mono font-semibold text-ink">
                {orderNo || '生成中…'}
              </span>
            </p>

            <div className="mt-3 flex flex-col items-center rounded-xl border border-gray-100 bg-gray-50 p-4">
              {settings.paymentQrUrl ? (
                <img
                  src={settings.paymentQrUrl}
                  alt="企业收款码"
                  width={200}
                  height={200}
                  className="h-48 w-48 rounded-lg bg-white object-contain"
                />
              ) : (
                <p
                  role="alert"
                  className="flex items-start gap-1.5 py-6 text-sm text-red-600"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>收款码暂未配置，暂时无法下单，请联系客服。</span>
                </p>
              )}
              {settings.paymentAccountName ? (
                <p className="mt-2 text-sm font-medium">{settings.paymentAccountName}</p>
              ) : null}
              {settings.paymentNotice ? (
                <p className="mt-1 text-center text-xs leading-relaxed text-gray-500">
                  {settings.paymentNotice}
                </p>
              ) : null}
            </div>

            <div className="mt-4">
              <label htmlFor="proof" className="block text-sm font-medium text-gray-700">
                上传付款详情截图 <span className="text-red-500">*</span>
              </label>
              <label
                htmlFor="proof"
                className={clsx(
                  'mt-1.5 flex cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed px-4 py-6 text-center transition',
                  file ? 'border-brand-300 bg-brand-50/40' : 'border-gray-200 hover:border-brand-300',
                )}
              >
                <Upload className="h-5 w-5 text-gray-400" aria-hidden="true" />
                <span className="text-sm text-gray-600">
                  {file ? file.name : '点击选择付款截图'}
                </span>
                <span className="text-xs text-gray-400">
                  支持 JPG / PNG / WEBP，单张不超过 2MB
                </span>
                <input
                  id="proof"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleFileChange}
                  disabled={submitting}
                  className="sr-only"
                />
              </label>

              {previewUrl ? (
                <img
                  src={previewUrl}
                  alt="付款截图预览"
                  width={160}
                  height={160}
                  className="mt-3 h-40 w-40 rounded-lg border border-gray-100 object-cover"
                />
              ) : null}
            </div>

            {phase === 'uploading' ? (
              <div className="mt-4">
                <div className="flex justify-between text-xs text-gray-500">
                  <span>截图上传中…</span>
                  <span>{progress}%</span>
                </div>
                <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-gray-100">
                  <div
                    className="h-full rounded-full bg-brand-600 transition-all"
                    style={{ width: `${progress}%` }}
                  />
                </div>
              </div>
            ) : null}

            {error ? (
              <p role="alert" className="mt-4 flex items-start gap-1.5 text-sm text-red-600">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{error}</span>
              </p>
            ) : null}

            <button
              type="submit"
              disabled={submitting || !settings.paymentQrUrl}
              className={clsx(
                'mt-5 flex w-full items-center justify-center gap-2 rounded-full py-3 text-sm font-semibold text-white transition',
                submitting || !settings.paymentQrUrl
                  ? 'cursor-not-allowed bg-brand-500/70'
                  : 'bg-brand-600 hover:bg-brand-700',
              )}
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  {phase === 'uploading' ? `上传中 ${progress}%` : '提交中…'}
                </>
              ) : (
                `提交订单 · ${formatPrice(total)}`
              )}
            </button>

            <p className="mt-3 text-center text-xs text-gray-400">
              提交后订单状态为「待核对」，核对到账后会更新为「已确认」。
            </p>
          </div>
        </section>
      </form>
    </div>
  )
}
