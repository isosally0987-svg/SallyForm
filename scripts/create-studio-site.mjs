#!/usr/bin/env node
/**
 * 创建并配置 Sanity Studio 的 Netlify 站点。
 * 复用主站已授权的 GitHub installation，避免重复授权。
 *
 * 用法：node scripts/create-studio-site.mjs
 */
import { readFileSync } from 'node:fs'

const env = readFileSync('.env.local', 'utf8')
const get = (k) => (env.match(new RegExp('^' + k + '=(.*)$', 'm')) || [])[1]?.trim() || ''

const token = get('NETLIFY_AUTH_TOKEN')
const projectId = get('NEXT_PUBLIC_SANITY_PROJECT_ID')
const dataset = get('NEXT_PUBLIC_SANITY_DATASET')

if (!token) {
  console.error('✗ .env.local 缺少 NETLIFY_AUTH_TOKEN')
  process.exit(1)
}

const MAIN_SITE = '6fee03fb-5434-4c19-a8fe-3dd0b58e7dd0'
const REPO = 'isosally0987-svg/SallyForm'
const NAME = 'vapeshow-studio'

const api = async (path, options = {}) => {
  const res = await fetch('https://api.netlify.com/api/v1' + path, {
    ...options,
    headers: {
      Authorization: 'Bearer ' + token,
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  })
  const text = await res.text()
  let json
  try {
    json = JSON.parse(text)
  } catch {
    json = text
  }
  return { ok: res.ok, status: res.status, json }
}

// 1. 读取主站的 GitHub installation，新站点复用同一份授权
const main = await api('/sites/' + MAIN_SITE)
if (!main.ok) {
  console.error('✗ 读取主站失败（HTTP ' + main.status + '）')
  process.exit(1)
}
const installationId = main.json.build_settings?.installation_id
const accountId = main.json.account_id
console.log('account_id     :', accountId)
console.log('installation_id:', installationId)

// 2. 创建站点（若已存在则跳过）
let siteId = null
const created = await api('/sites', {
  method: 'POST',
  body: JSON.stringify({
    name: NAME,
    repo: {
      provider: 'github',
      repo_path: REPO,
      repo_branch: 'main',
      dir: 'studio',
      installation_id: installationId,
    },
  }),
})

if (created.ok) {
  siteId = created.json.id
  console.log('✓ 站点已创建:', created.json.name, siteId)
} else if (created.status === 422 && String(JSON.stringify(created.json)).includes('name')) {
  console.log('  站点名已被占用，查找已有站点 ...')
  const list = await api('/sites?filter=all')
  const found = (Array.isArray(list.json) ? list.json : []).find((s) => s.name === NAME)
  if (!found) {
    console.error('✗ 创建失败且找不到同名站点:', JSON.stringify(created.json).slice(0, 300))
    process.exit(1)
  }
  siteId = found.id
  console.log('✓ 复用已有站点:', found.name, siteId)
} else {
  console.error('✗ 创建失败（HTTP ' + created.status + '）:', JSON.stringify(created.json).slice(0, 400))
  process.exit(1)
}

// 3. 显式设置构建参数，避免与根目录商城的 netlify.toml 混淆
const patched = await api('/sites/' + siteId, {
  method: 'PATCH',
  body: JSON.stringify({
    build_settings: {
      base: 'studio',
      cmd: 'npm run build',
      dir: 'dist',
    },
  }),
})
console.log(patched.ok ? '✓ 构建参数已设置' : '✗ 构建参数设置失败（HTTP ' + patched.status + '）')
if (patched.ok) {
  const bs = patched.json.build_settings || {}
  console.log('  base   :', bs.base)
  console.log('  command:', bs.cmd)
  console.log('  publish:', bs.dir)
}

// 4. 环境变量：projectId 与 dataset 不是密钥，前端代码本来就公开
const envPayload = [
  { key: 'SANITY_STUDIO_PROJECT_ID', values: [{ value: projectId, context: 'all' }] },
  { key: 'SANITY_STUDIO_DATASET', values: [{ value: dataset, context: 'all' }] },
]
const envRes = await api('/accounts/' + accountId + '/env?site_id=' + siteId, {
  method: 'POST',
  body: JSON.stringify(envPayload),
})
console.log(envRes.ok ? '✓ 环境变量已写入' : '  环境变量写入返回 HTTP ' + envRes.status + '，尝试逐个更新')

if (!envRes.ok) {
  for (const item of envPayload) {
    const r = await api('/accounts/' + accountId + '/env/' + item.key + '?site_id=' + siteId, {
      method: 'PUT',
      body: JSON.stringify({ key: item.key, values: item.values }),
    })
    console.log('  ' + (r.ok ? '✓' : '✗') + ' ' + item.key + '（HTTP ' + r.status + '）')
  }
}

// 5. 输出后续信息
const final = await api('/sites/' + siteId)
if (final.ok) {
  console.log('')
  console.log('站点 ID  :', siteId)
  console.log('站点 URL :', final.json.ssl_url || final.json.url)
  console.log('管理后台 : https://app.netlify.com/projects/' + final.json.name)
}
