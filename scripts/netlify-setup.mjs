// Netlify 站点配置脚本：设置环境变量、触发部署、查看部署状态。
//
// 用法：
//   node scripts/netlify-setup.mjs --list      列出账号下的站点
//   node scripts/netlify-setup.mjs --setup     设置环境变量（不触发部署）
//   node scripts/netlify-setup.mjs --deploy    设置环境变量并触发部署
//   node scripts/netlify-setup.mjs --status    查看最近部署状态与失败原因
//
// 可选：
//   --force   允许覆盖按 production / deploy-preview 等拆了多份 context 的变量。
//             默认会跳过这类变量并给出警告，因为 PATCH 会抹掉该变量的全部现有值。
//
// 前置：在 .env.local 里补两行
//   NETLIFY_AUTH_TOKEN=nfp_...     （Netlify → User settings → Applications → New access token）
//   NETLIFY_SITE_ID=xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx
//                                   （站点 → Site configuration → General → Site details → Site ID）
//
// 安全：脚本只把密钥写进 Netlify，不在终端回显任何密钥值。

import fs from 'node:fs'
import path from 'node:path'

const API = 'https://api.netlify.com/api/v1'
const ENV_FILE = path.join(process.cwd(), '.env.local')

function readEnv() {
  if (!fs.existsSync(ENV_FILE)) {
    console.error('✗ 找不到 .env.local')
    process.exit(1)
  }
  const text = fs.readFileSync(ENV_FILE, 'utf8')
  const get = (key) => {
    const m = text.match(new RegExp(`^${key}=(.*)$`, 'm'))
    return m ? m[1].trim() : ''
  }
  return { get }
}

const { get } = readEnv()
const token = get('NETLIFY_AUTH_TOKEN')
let siteId = get('NETLIFY_SITE_ID')

// --force：允许覆盖按 production / deploy-preview 等拆了多份 context 的变量。
// 默认不覆盖，因为 PATCH 会抹掉该变量的全部现有值。
const force = process.argv.includes('--force')

// 需要同步到 Netlify 的变量（刻意不含 SANITY_WRITE_TOKEN）
const KEYS = [
  'NEXT_PUBLIC_SANITY_PROJECT_ID',
  'NEXT_PUBLIC_SANITY_DATASET',
  'NEXT_PUBLIC_SANITY_API_VERSION',
  'NEXT_PUBLIC_SUPABASE_URL',
  'NEXT_PUBLIC_SUPABASE_ANON_KEY',
  'SUPABASE_SERVICE_ROLE_KEY',
  'ADMIN_PASSWORD',
]

if (!token) {
  console.error('✗ .env.local 里缺少 NETLIFY_AUTH_TOKEN')
  console.error('  获取方式：Netlify → User settings → Applications → New access token')
  process.exit(1)
}

async function api(endpoint, options = {}) {
  const res = await fetch(`${API}${endpoint}`, {
    ...options,
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  })
  const body = await res.text()
  let json
  try {
    json = body ? JSON.parse(body) : null
  } catch {
    json = body
  }
  return { ok: res.ok, status: res.status, json }
}

async function listSites() {
  const { ok, status, json } = await api('/sites?per_page=50')
  if (!ok) {
    console.error(`✗ 列站点失败（HTTP ${status}）：`, JSON.stringify(json).slice(0, 300))
    process.exit(1)
  }
  if (!json.length) {
    console.log('账号下还没有站点。请先在 Netlify 网页端 Import from Git 导入 SallyForm。')
    return
  }
  console.log(`找到 ${json.length} 个站点：\n`)
  for (const s of json) {
    console.log(`  ${s.name}`)
    console.log(`    Site ID : ${s.id}`)
    console.log(`    地址    : ${s.ssl_url || s.url}`)
    console.log(`    仓库    : ${s.build_settings?.repo_url || '(未关联)'}`)
    console.log()
  }
  console.log('把对应站点的 Site ID 填进 .env.local 的 NETLIFY_SITE_ID=，再跑 --setup')
}

async function resolveSite() {
  if (siteId) return siteId
  const { ok, json } = await api('/sites?per_page=50')
  if (!ok || !json?.length) {
    console.error('✗ 无法确定站点：.env.local 里没有 NETLIFY_SITE_ID，且账号下没有站点')
    console.error('  先在 Netlify 网页端 Import from Git 导入 SallyForm，再跑 --list 查看 Site ID')
    process.exit(1)
  }
  if (json.length > 1) {
    console.error('✗ 账号下有多个站点，请在 .env.local 里指定 NETLIFY_SITE_ID（先跑 --list 查看）')
    process.exit(1)
  }
  siteId = json[0].id
  console.log(`自动选中唯一站点：${json[0].name}（${siteId}）`)
  return siteId
}

async function setupEnv() {
  await resolveSite()
  console.log('\n同步环境变量：\n')

  const missing = KEYS.filter((k) => !get(k))
  if (missing.length) {
    console.error('✗ .env.local 里这些变量还是空的，先补齐：')
    for (const k of missing) console.error(`    ${k}`)
    process.exit(1)
  }

  // 新版 Netlify 把环境变量 API 迁到了 account 级端点：
  //   GET    /accounts/{account_id}/env?site_id={site_id}          列出变量
  //   POST   /accounts/{account_id}/env?site_id={site_id}          新建
  //   PUT    /accounts/{account_id}/env/{key}?site_id={site_id}    更新（整份替换 values）
  //   DELETE /accounts/{account_id}/env/{key}?site_id={site_id}    删除
  // 旧的 POST /sites/{site_id}/env 已废弃（GET 仍可用，POST 返回 404）。
  //
  // 请求体格式（实测结论，别再踩）：
  //   POST → [{ key, values: [{ value, context }] }]   传扁平结构会被静默忽略
  //   PUT  → { key, values: [{ value, context }] }     整份替换，scopes 自动保留
  //   PATCH→ { context, value }                        只更新单个 context，**不要用**：
  //          · context 传 'all' → 422 "context can't be set to all"
  //          · context 传 'production' → 200，但会把原本单个 all 值**炸成
  //            dev / branch-deploy / deploy-preview / production 四份**，属于破坏性副作用
  const siteRes = await api(`/sites/${siteId}`)
  if (!siteRes.ok) {
    console.error(`✗ 读取站点信息失败（HTTP ${siteRes.status}）`)
    process.exit(1)
  }
  const accountId = siteRes.json.account_id
  if (!accountId) {
    console.error('✗ 站点信息里没有 account_id')
    process.exit(1)
  }

  const listRes = await api(`/accounts/${accountId}/env?site_id=${siteId}`)
  if (!listRes.ok) {
    console.error(`✗ 读取现有环境变量失败（HTTP ${listRes.status}）：`, JSON.stringify(listRes.json).slice(0, 300))
    process.exit(1)
  }
  const existing = new Map((listRes.json || []).map((v) => [v.key, v]))

  let failed = 0
  let skipped = 0

  for (const key of KEYS) {
    const value = get(key)
    const current = existing.get(key)

    if (!current) {
      // ---------- 新建 ----------
      const r = await api(`/accounts/${accountId}/env?site_id=${siteId}`, {
        method: 'POST',
        body: JSON.stringify([{ key, values: [{ value, context: 'all' }] }]),
      })
      if (r.ok) {
        console.log(`  ✓ ${key}（新建）`)
      } else {
        failed++
        console.error(`  ✗ ${key} 新建失败（HTTP ${r.status}）：${JSON.stringify(r.json).slice(0, 160)}`)
      }
      continue
    }

    // ---------- 更新前的保护 ----------
    // PUT 会**整份替换该变量的 values**（官方文档："Existing values will be replaced by values
    // provided"）。如果现有变量按 production / deploy-preview 等拆了多份，直接写 context=all
    // 会把那些分支配置抹掉，所以这里先拦一道。
    const contexts = (current.values || []).map((v) => v.context)
    const hasSplitContext = contexts.some((c) => c !== 'all')
    if (hasSplitContext && !force) {
      skipped++
      console.warn(
        `  ⚠ ${key} 跳过多 context 变量：现有 context = ${JSON.stringify(contexts)}\n` +
          `      直接覆盖会抹掉分支专属配置。确认要覆盖请加 --force`,
      )
      continue
    }

    // ---------- 更新（PUT 整份替换）----------
    const r = await api(`/accounts/${accountId}/env/${key}?site_id=${siteId}`, {
      method: 'PUT',
      body: JSON.stringify({ key, values: [{ value, context: 'all' }] }),
    })
    if (r.ok) {
      console.log(`  ✓ ${key}（更新）`)
    } else {
      failed++
      console.error(`  ✗ ${key} 更新失败（HTTP ${r.status}）：${JSON.stringify(r.json).slice(0, 160)}`)
    }
  }

  console.log('')
  if (failed) {
    console.error(`有 ${failed} 个变量写入失败`)
    process.exit(1)
  }
  if (skipped) {
    console.log(`有 ${skipped} 个变量被跳过（多 context 保护），其余已同步（context = all）`)
    return
  }
  console.log('环境变量已全部同步（context = all）')
}

async function triggerDeploy() {
  await resolveSite()
  const { ok, status, json } = await api(`/sites/${siteId}/builds`, { method: 'POST' })
  if (!ok) {
    console.error(`✗ 触发构建失败（HTTP ${status}）：`, JSON.stringify(json).slice(0, 300))
    process.exit(1)
  }
  console.log(`\n✓ 已触发构建：${json.id}`)
  console.log(`  管理页：${json.admin_url || ''}`)
  console.log('\n用 --status 查看构建进度')
}

async function showStatus() {
  await resolveSite()
  const { ok, status, json } = await api(`/sites/${siteId}/deploys?per_page=5`)
  if (!ok) {
    console.error(`✗ 查询失败（HTTP ${status}）：`, JSON.stringify(json).slice(0, 300))
    process.exit(1)
  }
  console.log('最近部署：\n')
  for (const d of json) {
    const stateLabel =
      { ready: '✓ 成功', error: '✗ 失败', building: '⋯ 构建中', queued: '⋯ 排队中', new: '⋯ 新建' }[
        d.state
      ] || d.state
    console.log(`  ${stateLabel}  ${d.id}`)
    console.log(`    分支/提交：${d.branch || '-'} @ ${(d.commit_ref || '').slice(0, 7)}`)
    console.log(`    时间     ：${d.created_at}`)
    if (d.deploy_ssl_url) console.log(`    预览     ：${d.deploy_ssl_url}`)
    if (d.error_message) console.log(`    错误     ：${d.error_message}`)
    console.log(`    日志     ：${d.admin_url || ''}`)
    console.log()
  }
}

const arg = process.argv[2]
if (arg === '--list') {
  await listSites()
} else if (arg === '--setup') {
  await setupEnv()
} else if (arg === '--deploy') {
  await setupEnv()
  await triggerDeploy()
} else if (arg === '--status') {
  await showStatus()
} else {
  console.log('用法：node scripts/netlify-setup.mjs [--list | --setup | --deploy | --status] [--force]')
  console.log('')
  console.log('  --force  允许覆盖按 production / deploy-preview 等拆了多份 context 的变量')
  process.exit(1)
}
