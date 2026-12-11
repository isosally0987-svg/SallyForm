import { NextResponse } from 'next/server'
import { checkRateLimit, clientIp } from '@/lib/rate-limit'
import {
  ADMIN_COOKIE,
  ADMIN_COOKIE_MAX_AGE,
  createSessionToken,
  isAdminConfigured,
  verifyPassword,
} from '@/lib/admin-auth'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

/**
 * POST /api/admin/login  { password }
 * 口令正确则下发 HTTP-only 会话 cookie。
 */
export async function POST(request: Request) {
  if (!isAdminConfigured()) {
    return NextResponse.json(
      { error: '服务端未配置 ADMIN_PASSWORD，后台不可用' },
      { status: 500 },
    )
  }

  // 登录接口是暴力破解的首要目标，限流收紧到每分钟 10 次
  if (!checkRateLimit(`admin-login:${clientIp(request)}`, 10, 60_000)) {
    return NextResponse.json({ error: '尝试过于频繁，请一分钟后再试' }, { status: 429 })
  }

  let password = ''
  try {
    const body = (await request.json()) as { password?: unknown }
    password = typeof body.password === 'string' ? body.password : ''
  } catch {
    return NextResponse.json({ error: '请求格式不正确' }, { status: 400 })
  }

  if (!verifyPassword(password)) {
    return NextResponse.json({ error: '口令不正确' }, { status: 401 })
  }

  const response = NextResponse.json({ ok: true })
  response.cookies.set(ADMIN_COOKIE, createSessionToken(), {
    httpOnly: true,
    // 本地 http://localhost 调试时不能加 secure，否则浏览器直接丢弃 cookie
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: ADMIN_COOKIE_MAX_AGE,
  })
  return response
}
