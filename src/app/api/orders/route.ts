import { NextResponse } from 'next/server'
import { getSupabaseAdmin } from '@/lib/supabase-server'
import { verifyOrderItems } from '@/lib/order-verify'
import { checkRateLimit, clientIp } from '@/lib/rate-limit'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const ORDER_NO_RE = /^SO\d{8}-\d{6}$/
const PHONE_RE = /^1[3-9]\d{9}$/
const PROOF_PATH_RE = /^orders\/SO\d{8}-\d{6}-\d{10,}\.(jpg|jpeg|png|webp)$/

/**
 * POST /api/orders
 * 1) 校验表单
 * 2) 用 Sanity 的商品/规格数据在服务端重算金额（不信任客户端价格）
 * 3) 写入 orders 表；order_no 唯一约束保证重复提交不会产生多张订单
 */
export async function POST(request: Request) {
  const admin = getSupabaseAdmin()
  if (!admin) {
    return NextResponse.json(
      { error: '服务端未配置 SUPABASE_SERVICE_ROLE_KEY，无法接收订单' },
      { status: 500 },
    )
  }

  if (!checkRateLimit(`order:${clientIp(request)}`, 10, 60_000)) {
    return NextResponse.json({ error: '提交过于频繁，请稍后再试' }, { status: 429 })
  }

  let body: Record<string, unknown>
  try {
    body = (await request.json()) as Record<string, unknown>
  } catch {
    return NextResponse.json({ error: '请求体不是合法的 JSON' }, { status: 400 })
  }

  const orderNo = String(body.orderNo ?? '').trim().toUpperCase()
  const customerName = String(body.customerName ?? '').trim()
  const phone = String(body.phone ?? '').trim()
  const address = String(body.address ?? '').trim()
  const note = String(body.note ?? '').trim().slice(0, 500)
  const proofPath = String(body.proofPath ?? '').trim()

  if (!ORDER_NO_RE.test(orderNo)) {
    return NextResponse.json({ error: '订单号格式不正确，请刷新页面重试' }, { status: 400 })
  }
  if (customerName.length < 2 || customerName.length > 30) {
    return NextResponse.json({ error: '请填写 2–30 个字的收货人姓名' }, { status: 400 })
  }
  if (!PHONE_RE.test(phone)) {
    return NextResponse.json({ error: '请填写有效的 11 位手机号' }, { status: 400 })
  }
  if (address.length < 5 || address.length > 200) {
    return NextResponse.json({ error: '请填写详细的收货地址（至少 5 个字）' }, { status: 400 })
  }
  if (!PROOF_PATH_RE.test(proofPath) || !proofPath.startsWith(`orders/${orderNo}-`)) {
    return NextResponse.json({ error: '付款截图无效，请重新上传' }, { status: 400 })
  }

  const verified = await verifyOrderItems(body.items)
  if (!verified.order) {
    return NextResponse.json(
      { error: verified.error ?? '订单校验失败' },
      { status: verified.status ?? 400 },
    )
  }
  const order = verified.order

  const { data, error } = await admin
    .from('orders')
    .insert({
      order_no: orderNo,
      items: order.items,
      subtotal: order.subtotal,
      discount: order.discount,
      shipping: order.shipping,
      total: order.total,
      customer_name: customerName,
      phone,
      address,
      note: note || null,
      payment_proof_path: proofPath,
      status: 'pending_verify',
    })
    .select('order_no, status, created_at')
    .single()

  if (error) {
    // 23505 = 唯一约束冲突：同一订单号重复提交，直接返回已有订单，不重复入库
    if (error.code === '23505') {
      const { data: existing } = await admin
        .from('orders')
        .select('order_no, status, created_at')
        .eq('order_no', orderNo)
        .single()
      return NextResponse.json({
        orderNo,
        status: existing?.status ?? 'pending_verify',
        createdAt: existing?.created_at ?? null,
        duplicated: true,
      })
    }
    console.error('[orders] insert failed:', error)
    return NextResponse.json({ error: '订单提交失败，请稍后重试' }, { status: 500 })
  }

  return NextResponse.json({
    orderNo: data.order_no,
    status: data.status,
    createdAt: data.created_at,
  })
}
