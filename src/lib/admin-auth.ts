import { createHmac, timingSafeEqual } from 'node:crypto'
import { cookies } from 'next/headers'

/**
 * 商家后台的极简口令鉴权。
 *
 * 设计取舍：单管理员场景没必要引入完整的账号体系，但绝不能让后台裸奔——
 * 订单表里有完整收货人、手机号、地址，一旦泄露是实打实的隐私事故。
 *
 * 做法：密码只放在环境变量 ADMIN_PASSWORD 里（服务端专用，绝不能加 NEXT_PUBLIC_ 前缀）。
 * 登录成功后下发一个 HTTP-only cookie，值是 HMAC(ADMIN_PASSWORD, 固定串)，
 * 不含密码本身；改密码会让所有已签发的 cookie 立刻失效。
 */

export const ADMIN_COOKIE = 'shop3c.admin'
/** 登录态有效期：7 天 */
export const ADMIN_COOKIE_MAX_AGE = 60 * 60 * 24 * 7

function adminPassword(): string {
  return process.env.ADMIN_PASSWORD ?? ''
}

/** 未配置 ADMIN_PASSWORD 时后台直接不可用，避免「空密码也能进」这种致命默认。 */
export function isAdminConfigured(): boolean {
  return adminPassword().length > 0
}

function sessionToken(): string {
  return createHmac('sha256', adminPassword()).update('shop3c-admin-session').digest('hex')
}

/** 常量时间比较，避免用逐字节比较的耗时差异反推密码。 */
function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a)
  const bufB = Buffer.from(b)
  if (bufA.length !== bufB.length) return false
  return timingSafeEqual(bufA, bufB)
}

export function verifyPassword(input: string): boolean {
  const expected = adminPassword()
  if (!expected) return false
  return safeEqual(input, expected)
}

export function isValidSessionToken(token: string | undefined): boolean {
  if (!token || !isAdminConfigured()) return false
  return safeEqual(token, sessionToken())
}

/** 登录接口调用：返回要写进 cookie 的值。 */
export function createSessionToken(): string {
  return sessionToken()
}

/** 服务端组件 / Route Handler 里调用，判断当前请求是否已登录。 */
export async function isAdminAuthenticated(): Promise<boolean> {
  const store = await cookies()
  return isValidSessionToken(store.get(ADMIN_COOKIE)?.value)
}
