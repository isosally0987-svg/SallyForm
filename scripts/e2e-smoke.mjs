/**
 * 线上端到端冒烟测试：上传截图 → 下单 → 幂等复验 → 查单 → 签名链接 → 清理。
 *
 * 用法：
 *   node scripts/e2e-smoke.mjs [站点URL]
 *   默认站点：https://vapeshow.netlify.app
 *
 * 走的是线上真实接口，因此可以验证 Netlify 上的 SUPABASE_SERVICE_ROLE_KEY 是否生效。
 * 测试结束后会删除测试订单和截图，不留痕迹。
 */
import { readFileSync, existsSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createClient } from '@supabase/supabase-js'
import sharp from 'sharp'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')

function loadEnvFile(file) {
  if (!existsSync(file)) return
  for (const rawLine of readFileSync(file, 'utf8').split(/\r?\n/)) {
    const line = rawLine.trim()
    if (line === '' || line.startsWith('#')) continue
    const index = line.indexOf('=')
    if (index === -1) continue
    const key = line.slice(0, index).trim()
    const value = line.slice(index + 1).trim().replace(/^['"]|['"]$/g, '')
    if (!(key in process.env)) process.env[key] = value
  }
}
loadEnvFile(join(root, '.env.local'))

const BASE = (process.argv[2] || 'https://vapeshow.netlify.app').replace(/\/$/, '')
const SUPA_URL = process.env.NEXT_PUBLIC_SUPABASE_URL
const SUPA_SEC = process.env.SUPABASE_SERVICE_ROLE_KEY
const BUCKET = 'payment-proofs'

const admin = createClient(SUPA_URL, SUPA_SEC, {
  auth: { persistSession: false, autoRefreshToken: false },
})

const pad = (n) => String(n).padStart(6, '0')
const now = new Date()
const datePart = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(
  now.getDate(),
).padStart(2, '0')}`
const orderNo = `SO${datePart}-${pad(Math.floor(Math.random() * 1_000_000))}`
const PHONE = '13812345678'
const PHONE6 = PHONE.slice(-6)

let pass = 0
let fail = 0
function check(label, ok, detail = '') {
  if (ok) {
    pass++
    console.log(`  ✓ ${label}${detail ? ' — ' + detail : ''}`)
  } else {
    fail++
    console.log(`  ✗ ${label}${detail ? ' — ' + detail : ''}`)
  }
}

console.log(`站点：${BASE}`)
console.log(`测试订单号：${orderNo}\n`)

// ---------- 0. 从 Sanity 动态挑一个可下单的商品 ----------
// 不写死商品 ID：目录里的商品随时会被增删改，写死会让测试在商品下架时
// 报出「商品不存在」这种和基础设施无关的假失败。
const PROJECT_ID = process.env.NEXT_PUBLIC_SANITY_PROJECT_ID
const DATASET = process.env.NEXT_PUBLIC_SANITY_DATASET || 'production'
const API_VERSION = process.env.NEXT_PUBLIC_SANITY_API_VERSION || '2024-10-01'

const round2 = (n) => Math.round(n * 100) / 100

async function sanityQuery(query) {
  const url = `https://${PROJECT_ID}.apicdn.sanity.io/v${API_VERSION}/data/query/${DATASET}?query=${encodeURIComponent(query)}`
  const res = await fetch(url, { signal: AbortSignal.timeout(25000) })
  if (!res.ok) throw new Error(`Sanity 查询失败 HTTP ${res.status}`)
  const json = await res.json()
  return json.result
}

let product
let settings
try {
  const [products, siteSettings] = await Promise.all([
    sanityQuery(
      `*[_type=="product" && defined(slug.current)]{_id,name,price,specGroups[]{name,required,options[]{label,priceDelta,inStock}}}`,
    ),
    sanityQuery(
      `*[_type=="siteSettings"][0]{promoRules[]{label,threshold,discount},shippingFee,freeShippingThreshold}`,
    ),
  ])

  if (!Array.isArray(products) || products.length === 0) {
    console.error('✗ Sanity 里没有任何已发布商品，无法做下单测试')
    process.exit(1)
  }

  // 优先挑一个所有必选规格组都有货的商品
  product = products.find((p) =>
    (p.specGroups || []).every(
      (g) => !g.required || (g.options || []).some((o) => o.inStock !== false),
    ),
  )
  if (!product) {
    console.error('✗ 没有找到必选规格齐全且有货的商品')
    process.exit(1)
  }

  settings = siteSettings || {}
  console.log(`测试商品：${product.name}（${product._id}）基础价 ¥${product.price}\n`)
} catch (error) {
  console.error(`✗ 读取 Sanity 失败：${error.message}`)
  process.exit(1)
}

// 按必选规格组各挑一个在售选项
const selections = (product.specGroups || [])
  .filter((g) => g.required)
  .map((g) => {
    const opt = (g.options || []).find((o) => o.inStock !== false)
    return { group: g.name, label: opt.label, priceDelta: Number(opt.priceDelta) || 0 }
  })

const unitPrice = round2(
  Number(product.price) + selections.reduce((sum, s) => sum + s.priceDelta, 0),
)
const QUANTITY = 1
const expectedSubtotal = round2(unitPrice * QUANTITY)

// 与 src/lib/pricing.ts 保持同一套算法
const promoRules = settings.promoRules || []
const applicable = promoRules.filter((r) => r.threshold > 0 && expectedSubtotal >= r.threshold)
const expectedDiscount = applicable.length ? round2(Math.max(...applicable.map((r) => r.discount))) : 0

const shippingFee = Number(settings.shippingFee) || 0
const freeThreshold = Number(settings.freeShippingThreshold) || 0
const expectedShipping =
  expectedSubtotal <= 0
    ? 0
    : freeThreshold > 0 && expectedSubtotal >= freeThreshold
      ? 0
      : round2(Math.max(0, shippingFee))
const expectedTotal = round2(Math.max(0, expectedSubtotal - expectedDiscount + expectedShipping))

console.log(
  `期望金额：小计 ¥${expectedSubtotal} − 满减 ¥${expectedDiscount} + 运费 ¥${expectedShipping} = ¥${expectedTotal}`,
)
console.log(
  `规格选择：${selections.map((s) => `${s.group}=${s.label}(+${s.priceDelta})`).join('，') || '(无必选规格)'}\n`,
)

let proofPath = ''

try {
  // ---------- 1. 上传付款截图 ----------
  console.log('[1/6] 上传付款截图')
  const png = await sharp({
    create: { width: 400, height: 300, channels: 3, background: { r: 240, g: 240, b: 240 } },
  })
    .png()
    .toBuffer()

  const fd = new FormData()
  fd.append('file', new Blob([png], { type: 'image/png' }), 'proof.png')
  fd.append('orderNo', orderNo)

  const upRes = await fetch(`${BASE}/api/orders/proof`, { method: 'POST', body: fd })
  const upJson = await upRes.json().catch(() => ({}))
  check('上传接口返回 200', upRes.status === 200, `HTTP ${upRes.status}`)
  proofPath = upJson.path || upJson.proofPath || ''
  check('返回截图路径', Boolean(proofPath), proofPath || JSON.stringify(upJson).slice(0, 120))
  if (!proofPath) throw new Error('上传失败，后续步骤跳过')

  // ---------- 2. 下单 ----------
  console.log('\n[2/6] 提交订单（服务端按 Sanity 重算金额）')
  const items = [
    {
      productId: product._id,
      quantity: QUANTITY,
      selections: selections.map((s) => ({ group: s.group, label: s.label })),
    },
  ]
  const orderRes = await fetch(`${BASE}/api/orders`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      orderNo,
      customerName: '测试收货人',
      phone: PHONE,
      address: '广东省深圳市南山区科技园测试路 1 号',
      note: '自动化冒烟测试，可删除',
      proofPath,
      items,
    }),
  })
  const orderJson = await orderRes.json().catch(() => ({}))
  check('下单接口返回 200', orderRes.status === 200, `HTTP ${orderRes.status}`)
  check('订单号回显一致', orderJson.orderNo === orderNo)
  check('初始状态为 pending_verify', orderJson.status === 'pending_verify', orderJson.status)
  // 注意：下单接口只回 orderNo / status / createdAt，金额要到查单接口才拿得到
  check('下单未返回金额字段（设计如此）', orderJson.total === undefined)

  // ---------- 3. 幂等 ----------
  console.log('\n[3/6] 重复提交同一订单号（应被幂等拦截）')
  const dupRes = await fetch(`${BASE}/api/orders`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      orderNo,
      customerName: '测试收货人',
      phone: PHONE,
      address: '广东省深圳市南山区科技园测试路 1 号',
      note: '自动化冒烟测试，可删除',
      proofPath,
      items,
    }),
  })
  const dupJson = await dupRes.json().catch(() => ({}))
  check(
    '重复提交被识别',
    dupJson.duplicated === true || dupRes.status === 409,
    `HTTP ${dupRes.status} duplicated=${dupJson.duplicated}`,
  )

  // ---------- 4. 查单 ----------
  console.log('\n[4/6] 买家侧查单（信息应脱敏）')
  const lookRes = await fetch(
    `${BASE}/api/orders/lookup?phone6=${PHONE6}&orderNo=${orderNo}`,
  )
  const lookJson = await lookRes.json().catch(() => ({}))
  check('查单接口返回 200', lookRes.status === 200, `HTTP ${lookRes.status}`)
  const found = (lookJson.orders || []).find((o) => o.orderNo === orderNo)
  check('能查到该订单', Boolean(found))
  if (found) {
    const blob = JSON.stringify(found)
    check('手机号已脱敏', !blob.includes(PHONE), found.customerName || '')
    check('返回签名截图链接', Boolean(found.proofSignedUrl))

    // 金额由服务端按 Sanity 重算，期望值在步骤 0 已按同一套算法算出
    console.log(
      `    金额明细：小计 ¥${found.subtotal} − 满减 ¥${found.discount} + 运费 ¥${found.shipping} = ¥${found.total}`,
    )
    check('小计正确', Number(found.subtotal) === expectedSubtotal, `¥${found.subtotal}，期望 ¥${expectedSubtotal}`)
    check('满减正确', Number(found.discount) === expectedDiscount, `¥${found.discount}，期望 ¥${expectedDiscount}`)
    check('运费正确', Number(found.shipping) === expectedShipping, `¥${found.shipping}，期望 ¥${expectedShipping}`)
    check('应付总额正确', Number(found.total) === expectedTotal, `¥${found.total}，期望 ¥${expectedTotal}`)

    if (found.proofSignedUrl) {
      console.log('\n[5/6] 签名链接可读性')
      const sRes = await fetch(found.proofSignedUrl)
      check('签名链接可访问', sRes.status === 200, `HTTP ${sRes.status}`)
    }
  } else {
    console.log('\n[5/6] 跳过签名链接检查（未查到订单）')
  }

  // ---------- 6. 公开 URL 不可读 ----------
  console.log('\n[6/6] 私有桶公开 URL 应不可读')
  const pubUrl = `${SUPA_URL}/storage/v1/object/public/${BUCKET}/${proofPath}`
  const pubRes = await fetch(pubUrl)
  check('公开 URL 被拒绝', pubRes.status >= 400, `HTTP ${pubRes.status}`)
} catch (error) {
  fail++
  console.log(`\n✗ 测试中断：${error.message}`)
} finally {
  // ---------- 清理 ----------
  console.log('\n清理测试数据')
  const { error: delErr } = await admin.from('orders').delete().eq('order_no', orderNo)
  check('删除测试订单', !delErr, delErr ? delErr.message : '')

  if (proofPath) {
    const { error: stErr } = await admin.storage.from(BUCKET).remove([proofPath])
    check('删除测试截图', !stErr, stErr ? stErr.message : '')
  }

  const { data: left } = await admin
    .from('orders')
    .select('order_no')
    .eq('order_no', orderNo)
  check('确认已无残留', (left || []).length === 0)

  console.log(`\n结果：通过 ${pass} 项，失败 ${fail} 项`)
  process.exit(fail === 0 ? 0 : 1)
}
