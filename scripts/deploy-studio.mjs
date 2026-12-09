#!/usr/bin/env node
/**
 * 部署 Sanity Studio（内容后台）。
 * 令牌从 shop-3c/.env.local 的 SANITY_WRITE_TOKEN 读取，无需手动输入。
 *
 * 用法：node scripts/deploy-studio.mjs
 */
import { readFileSync, existsSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const envPath = join(root, '.env.local')

if (!existsSync(envPath)) {
  console.error('✗ 找不到 .env.local，请先在项目根目录创建并填入 SANITY_WRITE_TOKEN')
  process.exit(1)
}

const env = {}
for (const line of readFileSync(envPath, 'utf8').split(/\r?\n/)) {
  const m = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/)
  if (m && !line.trimStart().startsWith('#')) env[m[1]] = m[2].replace(/^["']|["']$/g, '')
}

const token = env.SANITY_WRITE_TOKEN
if (!token) {
  console.error('✗ .env.local 里的 SANITY_WRITE_TOKEN 为空')
  console.error('  在 https://www.sanity.io/manage → 项目 uhq5a8mo → API → Tokens → Add API token')
  console.error('  权限选 Editor，复制 sk... 填进 .env.local 的 SANITY_WRITE_TOKEN')
  process.exit(1)
}

console.log('→ 使用 .env.local 中的令牌部署 Studio ...')

const result = spawnSync(
  process.platform === 'win32' ? 'npx.cmd' : 'npx',
  ['sanity', 'deploy'],
  {
    cwd: join(root, 'studio'),
    stdio: 'inherit',
    shell: process.platform === 'win32',
    env: { ...process.env, SANITY_AUTH_TOKEN: token },
  },
)

process.exit(result.status ?? 1)
