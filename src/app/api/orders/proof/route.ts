import { NextResponse } from 'next/server'
import { getSupabaseAdmin, STORAGE_BUCKET } from '@/lib/supabase-server'
import { ALLOWED_PROOF_TYPES, MAX_PROOF_BYTES } from '@/lib/constants'
import { checkRateLimit } from '@/lib/rate-limit'

export const runtime = 'nodejs'

/**
 * 付款截图上传（服务端中转）。
 *
 * 为什么不直传 Storage：前端持有 publishable key 属于公开信息，
 * 让浏览器直连存储桶意味着任何人都能拿到 key 往桶里塞文件。
 * 改为「前端 → 本站接口 → Storage」，桶对匿名完全关闭，
 * 只有服务端（secret key，绕过 RLS）能写入，安全性显著更高。
 */
export async function POST(request: Request) {
  const admin = getSupabaseAdmin()
  if (!admin) {
    return NextResponse.json(
      { error: '未配置 Supabase，暂时无法上传截图' },
      { status: 500 },
    )
  }

  const ip =
    request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown'
  if (!checkRateLimit(`proof:${ip}`, 20, 60_000)) {
    return NextResponse.json(
      { error: '上传过于频繁，请稍后再试' },
      { status: 429 },
    )
  }

  let form: FormData
  try {
    form = await request.formData()
  } catch {
    return NextResponse.json({ error: '请求格式错误' }, { status: 400 })
  }

  const file = form.get('file')
  const orderNo = String(form.get('orderNo') ?? '').trim()

  if (!(file instanceof File)) {
    return NextResponse.json({ error: '请选择要上传的付款截图' }, { status: 400 })
  }
  if (!orderNo || !/^[A-Za-z0-9-]{4,40}$/.test(orderNo)) {
    return NextResponse.json({ error: '订单号格式不正确' }, { status: 400 })
  }
  // 服务端二次校验（前端校验只是体验优化，不能作为唯一防线）
  if (!ALLOWED_PROOF_TYPES.includes(file.type)) {
    return NextResponse.json(
      { error: '仅支持 JPG / PNG / WEBP 格式的图片' },
      { status: 400 },
    )
  }
  if (file.size > MAX_PROOF_BYTES) {
    const mb = (file.size / 1024 / 1024).toFixed(2)
    return NextResponse.json(
      { error: `图片大小 ${mb}MB 超出限制，单张请控制在 2MB 以内` },
      { status: 400 },
    )
  }
  if (file.size === 0) {
    return NextResponse.json({ error: '图片内容为空' }, { status: 400 })
  }

  const ext = (file.name.split('.').pop() ?? 'jpg')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '')
  const path = `orders/${orderNo}-${Date.now()}.${ext || 'jpg'}`

  const buffer = Buffer.from(await file.arrayBuffer())

  const { error } = await admin.storage
    .from(STORAGE_BUCKET)
    .upload(path, buffer, {
      contentType: file.type,
      upsert: false,
    })

  if (error) {
    return NextResponse.json(
      { error: `截图上传失败：${error.message}` },
      { status: 500 },
    )
  }

  return NextResponse.json({ path })
}
