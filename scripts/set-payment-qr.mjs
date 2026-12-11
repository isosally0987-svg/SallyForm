/**
 * 替换「网站全局设置」里的企业收款码。
 *
 * 用法：
 *   node scripts/set-payment-qr.mjs <图片绝对路径>
 *
 * 做的事：
 *   1) 把图片上传为 Sanity image asset
 *   2) patch siteSettings.paymentQr 指向新 asset
 *   3) 可选：--account "收款主体名称" 同步更新收款主体
 *
 * 不会删除旧 asset，方便回滚；确认无误后可到 Sanity 后台手动清理。
 */
import { readFileSync, existsSync } from 'node:fs'
import { basename, dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createClient } from '@sanity/client'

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
loadEnvFile(join(root, '.env'))

const projectId = process.env.NEXT_PUBLIC_SANITY_PROJECT_ID
const dataset = process.env.NEXT_PUBLIC_SANITY_DATASET || 'production'
const token = process.env.SANITY_WRITE_TOKEN

if (!projectId || !token) {
  console.error('✗ 缺少 NEXT_PUBLIC_SANITY_PROJECT_ID 或 SANITY_WRITE_TOKEN')
  process.exit(1)
}

const args = process.argv.slice(2)
const imagePath = args.find((a) => !a.startsWith('--'))
const accountIndex = args.indexOf('--account')
const accountName = accountIndex !== -1 ? args[accountIndex + 1] : undefined

if (!imagePath || !existsSync(imagePath)) {
  console.error('✗ 请传入存在的图片路径：node scripts/set-payment-qr.mjs <图片绝对路径>')
  process.exit(1)
}

const client = createClient({
  projectId,
  dataset,
  apiVersion: '2024-10-01',
  token,
  useCdn: false,
})

const before = await client.fetch(
  `*[_type=="siteSettings"][0]{_id,_rev,paymentAccountName,"oldAsset":paymentQr.asset._ref}`,
)

if (!before?._id) {
  console.error('✗ 没有找到 siteSettings 文档')
  process.exit(1)
}

console.log('当前收款码 asset：', before.oldAsset || '(无)')
console.log('当前收款主体    ：', before.paymentAccountName || '(未设置)')

const buffer = readFileSync(imagePath)
const asset = await client.assets.upload('image', buffer, {
  filename: basename(imagePath),
  contentType: imagePath.toLowerCase().endsWith('.png') ? 'image/png' : 'image/jpeg',
})

console.log('\n✓ 新 asset 已上传：', asset._id)

const patch = {
  paymentQr: {
    _type: 'image',
    asset: { _type: 'reference', _ref: asset._id },
  },
}

if (accountName) {
  patch.paymentAccountName = accountName
}

const result = await client
  .patch(before._id)
  .set(patch)
  .commit({ autoGenerateArrayKeys: true })

console.log('✓ siteSettings 已更新，rev =', result._rev)

// 校验：重新读一遍，确认写进去了
const after = await client.fetch(
  `*[_type=="siteSettings"][0]{paymentAccountName,"asset":paymentQr.asset._ref,"url":paymentQr.asset->url,"dims":paymentQr.asset->metadata.dimensions}`,
)

console.log('\n校验结果：')
console.log('  收款主体：', after.paymentAccountName)
console.log('  asset   ：', after.asset)
console.log('  图片地址：', after.url)
console.log('  尺寸    ：', after.dims ? `${after.dims.width}x${after.dims.height}` : '-')

if (after.asset !== asset._id) {
  console.error('\n✗ 校验失败：写入的 asset 与读取结果不一致')
  process.exit(1)
}

console.log('\n完成。旧 asset 保留为：', before.oldAsset, '（可在 Sanity 后台确认无误后清理）')
