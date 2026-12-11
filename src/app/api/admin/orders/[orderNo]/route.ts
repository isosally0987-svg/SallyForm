import { NextResponse } from 'next/server'
import { getSupabaseAdmin } from '@/lib/supabase-server'
import { isAdminAuthenticated } from '@/lib/admin-auth'
import { ORDER_STATUS_LABEL, type OrderStatus } from '@/lib/types'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const VALID_STATUS = new Set<string>(Object.keys(ORDER_STATUS_LABEL))
const ORDER_NO_PATTERN = /^SO\d{8}-\d{6}$/

interface PatchBody {
  status?: unknown
  shippingCarrier?: unknown
  trackingNo?: unknown
  adminNote?: unknown
}

/**
 * PATCH /api/admin/orders/{orderNo}
 * 商家侧订单操作：改状态、填物流公司与运单号、写内部备注。
 *
 * 目标状态是 shipped 时必须带运单号——否则买家查到「已发货」却没有单号，
 * 只会来找客服，状态流转反而变成制造混乱。
 */
export async function PATCH(
  request: Request,
  context: { params: Promise<{ orderNo: string }> },
) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: '未登录或登录已过期' }, { status: 401 })
  }

  const admin = getSupabaseAdmin()
  if (!admin) {
    return NextResponse.json({ error: '服务端未配置 SUPABASE_SERVICE_ROLE_KEY' }, { status: 500 })
  }

  const { orderNo: rawOrderNo } = await context.params
  const orderNo = rawOrderNo.trim().toUpperCase()
  if (!ORDER_NO_PATTERN.test(orderNo)) {
    return NextResponse.json({ error: '订单号格式不正确' }, { status: 400 })
  }

  let body: PatchBody
  try {
    body = (await request.json()) as PatchBody
  } catch {
    return NextResponse.json({ error: '请求格式不正确' }, { status: 400 })
  }

  const { data: current, error: readError } = await admin
    .from('orders')
    .select('order_no, status, shipping_carrier, tracking_no, shipped_at')
    .eq('order_no', orderNo)
    .maybeSingle()

  if (readError) {
    console.error('[admin/orders PATCH] read failed:', readError)
    return NextResponse.json({ error: '读取订单失败，请稍后重试' }, { status: 500 })
  }
  if (!current) {
    return NextResponse.json({ error: '订单不存在' }, { status: 404 })
  }

  const update: Record<string, unknown> = {}

  if (typeof body.shippingCarrier === 'string') {
    const carrier = body.shippingCarrier.trim().slice(0, 40)
    update.shipping_carrier = carrier || null
  }
  if (typeof body.trackingNo === 'string') {
    // 运单号只留字母数字和连字符，避免复制粘贴带进空格或不可见字符
    const tracking = body.trackingNo.trim().replace(/[^\w-]/g, '').slice(0, 40)
    update.tracking_no = tracking || null
  }
  if (typeof body.adminNote === 'string') {
    update.admin_note = body.adminNote.trim().slice(0, 500) || null
  }

  if (body.status !== undefined) {
    if (typeof body.status !== 'string' || !VALID_STATUS.has(body.status)) {
      return NextResponse.json({ error: '订单状态不合法' }, { status: 400 })
    }
    const nextStatus = body.status as OrderStatus

    if (nextStatus === 'shipped') {
      const tracking = (update.tracking_no as string | null) ?? current.tracking_no
      if (!tracking) {
        return NextResponse.json(
          { error: '标记发货前必须填写运单号' },
          { status: 400 },
        )
      }
      // 只在首次置为已发货时记录发货时间，之后改运单号不覆盖
      if (current.status !== 'shipped' && !current.shipped_at) {
        update.shipped_at = new Date().toISOString()
      }
    }

    update.status = nextStatus
  }

  if (Object.keys(update).length === 0) {
    return NextResponse.json({ error: '没有需要更新的内容' }, { status: 400 })
  }

  const { data: updated, error: updateError } = await admin
    .from('orders')
    .update(update)
    .eq('order_no', orderNo)
    .select('order_no, status, shipping_carrier, tracking_no, shipped_at, admin_note, updated_at')
    .maybeSingle()

  if (updateError) {
    console.error('[admin/orders PATCH] update failed:', updateError)
    // 最常见的原因是迁移 SQL 没跑：列不存在
    const message =
      updateError.code === 'PGRST204' || /column .* does not exist/i.test(updateError.message)
        ? '订单表缺少物流字段，请先在 Supabase 执行迁移 SQL'
        : '更新失败，请稍后重试'
    return NextResponse.json({ error: message }, { status: 500 })
  }

  const status = (updated?.status ?? current.status) as OrderStatus
  return NextResponse.json({
    ok: true,
    order: {
      orderNo,
      status,
      statusLabel: ORDER_STATUS_LABEL[status] ?? status,
      shippingCarrier: updated?.shipping_carrier ?? null,
      trackingNo: updated?.tracking_no ?? null,
      shippedAt: updated?.shipped_at ?? null,
      adminNote: updated?.admin_note ?? null,
      updatedAt: updated?.updated_at ?? null,
    },
  })
}
