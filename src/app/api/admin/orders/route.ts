import { NextResponse } from 'next/server'
import { getSupabaseAdmin, STORAGE_BUCKET } from '@/lib/supabase-server'
import { isAdminAuthenticated } from '@/lib/admin-auth'
import { ORDER_STATUS_LABEL, type OrderStatus } from '@/lib/types'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const PAGE_SIZE = 20
const VALID_STATUS = new Set<string>(Object.keys(ORDER_STATUS_LABEL))

/**
 * GET /api/admin/orders?status=pending_verify&q=138&page=1
 * 商家后台订单列表。返回**未脱敏**的收货信息（后台要靠它发货），因此必须先过口令校验。
 */
export async function GET(request: Request) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: '未登录或登录已过期' }, { status: 401 })
  }

  const admin = getSupabaseAdmin()
  if (!admin) {
    return NextResponse.json({ error: '服务端未配置 SUPABASE_SERVICE_ROLE_KEY' }, { status: 500 })
  }

  const { searchParams } = new URL(request.url)
  const status = (searchParams.get('status') ?? '').trim()
  const keyword = (searchParams.get('q') ?? '').trim()
  const page = Math.max(1, Number.parseInt(searchParams.get('page') ?? '1', 10) || 1)
  const from = (page - 1) * PAGE_SIZE
  const to = from + PAGE_SIZE - 1

  if (status && status !== 'all' && !VALID_STATUS.has(status)) {
    return NextResponse.json({ error: '状态筛选值不合法' }, { status: 400 })
  }

  let query = admin
    .from('orders')
    .select(
      'order_no, items, subtotal, discount, shipping, total, customer_name, phone, address, note, status, created_at, updated_at, payment_proof_path, shipping_carrier, tracking_no, shipped_at, admin_note',
      { count: 'exact' },
    )
    .order('created_at', { ascending: false })
    .range(from, to)

  if (status && status !== 'all') {
    query = query.eq('status', status)
  }
  if (keyword) {
    // 订单号或手机号模糊匹配；逗号分隔的 or 条件要避免用户输入破坏语法
    const safe = keyword.replace(/[,()*%]/g, '')
    if (safe) query = query.or(`order_no.ilike.%${safe}%,phone.ilike.%${safe}%`)
  }

  const { data, error, count } = await query

  if (error) {
    console.error('[admin/orders] query failed:', error)
    return NextResponse.json({ error: '读取订单失败，请稍后重试' }, { status: 500 })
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

      const rowStatus = row.status as OrderStatus
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const rawItems: any[] = Array.isArray(row.items) ? row.items : []
      return {
        orderNo: row.order_no,
        status: rowStatus,
        statusLabel: ORDER_STATUS_LABEL[rowStatus] ?? row.status,
        createdAt: row.created_at,
        updatedAt: row.updated_at,
        customerName: row.customer_name ?? '',
        phone: row.phone ?? '',
        address: row.address ?? '',
        note: row.note ?? '',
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
        proofSignedUrl,
        shippingCarrier: row.shipping_carrier ?? null,
        trackingNo: row.tracking_no ?? null,
        shippedAt: row.shipped_at ?? null,
        adminNote: row.admin_note ?? null,
      }
    }),
  )

  // 各状态计数，供筛选标签显示角标
  const { data: statusRows } = await admin.from('orders').select('status')
  const counts: Record<string, number> = { all: statusRows?.length ?? 0 }
  for (const row of statusRows ?? []) {
    counts[row.status] = (counts[row.status] ?? 0) + 1
  }

  return NextResponse.json({
    orders,
    page,
    pageSize: PAGE_SIZE,
    total: count ?? 0,
    counts,
  })
}
