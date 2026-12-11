import { NextResponse } from 'next/server'
import { getSupabaseAdmin, STORAGE_BUCKET } from '@/lib/supabase-server'
import { checkRateLimit, clientIp } from '@/lib/rate-limit'
import { maskAddress, maskName, maskPhone } from '@/lib/mask'
import { ORDER_STATUS_LABEL, type OrderStatus } from '@/lib/types'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

/**
 * GET /api/orders/lookup?phone6=123456&orderNo=SO20261209-123456
 * 按手机号后六位（可选叠加订单号）查询订单。
 * 买家信息全程脱敏；付款截图通过服务端签发 1 小时有效期的临时链接。
 */
export async function GET(request: Request) {
  const admin = getSupabaseAdmin()
  if (!admin) {
    return NextResponse.json({ error: '服务端未配置 SUPABASE_SERVICE_ROLE_KEY' }, { status: 500 })
  }

  if (!checkRateLimit(`lookup:${clientIp(request)}`, 20, 60_000)) {
    return NextResponse.json({ error: '查询过于频繁，请稍后再试' }, { status: 429 })
  }

  const { searchParams } = new URL(request.url)
  const phone6 = (searchParams.get('phone6') ?? '').trim()
  const orderNo = (searchParams.get('orderNo') ?? '').trim().toUpperCase()

  if (!/^\d{6}$/.test(phone6)) {
    return NextResponse.json({ error: '请输入手机号后六位数字' }, { status: 400 })
  }
  if (orderNo !== '' && !/^SO\d{8}-\d{6}$/.test(orderNo)) {
    return NextResponse.json({ error: '订单号格式不正确（示例：SO20261209-123456）' }, { status: 400 })
  }

  let query = admin
    .from('orders')
    .select(
      'order_no, items, subtotal, discount, shipping, total, customer_name, phone, address, status, created_at, payment_proof_path, shipping_carrier, tracking_no, shipped_at',
    )
    .eq('phone_last6', phone6)

  if (orderNo !== '') {
    query = query.eq('order_no', orderNo)
  }

  const { data, error } = await query.order('created_at', { ascending: false }).limit(20)

  if (error) {
    console.error('[lookup] query failed:', error)
    return NextResponse.json({ error: '查询失败，请稍后重试' }, { status: 500 })
  }

  const rows = data ?? []
  const orders = await Promise.all(
    rows.map(async (row) => {
      let proofSignedUrl: string | null = null
      if (row.payment_proof_path) {
        const { data: signed } = await admin.storage
          .from(STORAGE_BUCKET)
          .createSignedUrl(row.payment_proof_path, 3600)
        proofSignedUrl = signed?.signedUrl ?? null
      }

      const status = row.status as OrderStatus
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const rawItems: any[] = Array.isArray(row.items) ? row.items : []
      return {
        orderNo: row.order_no,
        status,
        statusLabel: ORDER_STATUS_LABEL[status] ?? row.status,
        createdAt: row.created_at,
        items: rawItems.map((item) => ({
          name: item?.name ?? '',
          selections: Array.isArray(item?.selections) ? item.selections : [],
          unitPrice: Number(item?.unitPrice) || 0,
          quantity: Number(item?.quantity) || 0,
          lineTotal: Number(item?.lineTotal) || 0,
        })),
        subtotal: Number(row.subtotal) || 0,
        discount: Number(row.discount) || 0,
        shipping: Number(row.shipping) || 0,
        total: Number(row.total) || 0,
        customerNameMasked: maskName(row.customer_name ?? ''),
        phoneMasked: maskPhone(row.phone ?? ''),
        addressMasked: maskAddress(row.address ?? ''),
        proofSignedUrl,
        shippingCarrier: row.shipping_carrier ?? null,
        trackingNo: row.tracking_no ?? null,
        shippedAt: row.shipped_at ?? null,
      }
    }),
  )

  return NextResponse.json({ orders })
}
