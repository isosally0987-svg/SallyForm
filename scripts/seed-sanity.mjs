/**
 * 一条命令把初始内容灌进 Sanity：分类 + 13 个商品 + 全局设置 + 首页。
 * 脚本可重复执行（createOrReplace），不会产生重复数据。
 *
 * 用法：
 *   1) 在项目根目录的 .env.local 里填好
 *        NEXT_PUBLIC_SANITY_PROJECT_ID=xxxxxxxx
 *        NEXT_PUBLIC_SANITY_DATASET=production
 *        SANITY_WRITE_TOKEN=sk...        （仅本脚本使用，不要加 NEXT_PUBLIC_ 前缀）
 *   2) npm run seed:sanity
 *
 * 注意：脚本里的「企业收款码」是占位图，上线前必须到 Studio 换成真实收款码。
 */
import { readFileSync, existsSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createClient } from '@sanity/client'
import sharp from 'sharp'
import { categories, homepage, products, siteSettings } from './seed-data.mjs'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')

// ---------- 读取 .env.local ----------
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

if (!projectId) {
  console.error('✗ 缺少 NEXT_PUBLIC_SANITY_PROJECT_ID，请先在 .env.local 里填写')
  process.exit(1)
}
if (!token) {
  console.error('✗ 缺少 SANITY_WRITE_TOKEN（Editor 权限的 API Token），请先在 .env.local 里填写')
  process.exit(1)
}

const client = createClient({
  projectId,
  dataset,
  apiVersion: '2024-10-01',
  token,
  useCdn: false,
})

// ---------- 图片上传（SVG 转 PNG 后上传为 image 资源） ----------
const assetCache = new Map()

async function uploadImage(relativePath, filename) {
  if (assetCache.has(relativePath)) return assetCache.get(relativePath)
  const absolute = join(root, 'public', relativePath)
  if (!existsSync(absolute)) {
    throw new Error(`找不到图片文件：${absolute}`)
  }
  const source = readFileSync(absolute)
  const buffer = relativePath.endsWith('.svg')
    ? await sharp(source).resize(800, 800, { fit: 'contain', background: '#ffffff' }).png().toBuffer()
    : source

  const asset = await client.assets.upload('image', buffer, {
    filename: filename ?? relativePath.replace(/\.svg$/, '.png'),
  })
  console.log(`  ↑ 已上传图片 ${relativePath} → ${asset._id}`)
  assetCache.set(relativePath, asset._id)
  return asset._id
}

const imageRef = (assetId) => ({
  _type: 'image',
  asset: { _type: 'reference', _ref: assetId },
})

// ---------- 写入文档 ----------
async function main() {
  console.log(`\n▶ 目标项目：${projectId} / 数据集：${dataset}\n`)

  console.log('1/4 创建商品分类…')
  for (const category of categories) {
    await client.createOrReplace({
      _id: category._id,
      _type: 'category',
      title: category.title,
      slug: { _type: 'slug', current: category.slug },
      sortOrder: category.sortOrder,
    })
  }
  console.log(`  ✓ ${categories.length} 个分类\n`)

  console.log('2/4 上传图片并创建商品…')
  for (const item of products) {
    const mainAsset = await uploadImage(join('mock', item.image))
    const galleryAssets = []
    for (const extra of item.gallery) {
      galleryAssets.push(imageRef(await uploadImage(join('mock', extra))))
    }

    await client.createOrReplace({
      _id: item._id,
      _type: 'product',
      name: item.name,
      slug: { _type: 'slug', current: item.slug },
      category: { _type: 'reference', _ref: `category-${item.categorySlug}` },
      price: item.price,
      mainImage: imageRef(mainAsset),
      gallery: galleryAssets,
      promoTag: item.promoTag || undefined,
      description: item.description,
      inStock: true,
      sortOrder: item.sortOrder,
      specGroups: item.specGroups,
    })
    console.log(`  ✓ ${item.name}`)
  }
  console.log(`  共 ${products.length} 个商品\n`)

  console.log('3/4 写入网站全局设置…')
  const logoAsset = await uploadImage('logo.png', 'logo.png')
  const qrAsset = await uploadImage(join('mock', 'payment-qr.svg'), 'payment-qr-placeholder.png')
  await client.createOrReplace({
    _id: 'siteSettings',
    _type: 'siteSettings',
    ...siteSettings,
    logo: imageRef(logoAsset),
    paymentQr: imageRef(qrAsset),
  })
  console.log('  ✓ 全局设置完成（收款码目前是占位图，务必替换）\n')

  console.log('4/4 写入首页模块…')
  const banners = []
  for (const banner of homepage.heroBanners) {
    const assetId = await uploadImage(join('mock', banner.image), banner.image.replace('.svg', '.png'))
    banners.push({
      _key: banner.image,
      _type: 'object',
      image: imageRef(assetId),
      title: banner.title,
      subtitle: banner.subtitle,
      ctaText: banner.ctaText,
      ctaLink: banner.ctaLink,
    })
  }
  await client.createOrReplace({
    _id: 'homepage',
    _type: 'homepage',
    heroBanners: banners,
    sellingPoints: homepage.sellingPoints.map((point, index) => ({
      _key: `point-${index}`,
      _type: 'object',
      ...point,
    })),
    reviews: homepage.reviews.map((review, index) => ({
      _key: `review-${index}`,
      _type: 'object',
      ...review,
    })),
  })
  console.log('  ✓ 首页模块完成\n')

  console.log('────────────────────────────────────────')
  console.log('✓ 初始内容已全部写入 Sanity')
  console.log(`  后台地址：https://www.sanity.io/manage/project/${projectId}`)
  console.log('  下一步：到 Studio 把「网站全局设置 → 企业收款码」换成真实收款码')
  console.log('────────────────────────────────────────\n')
}

main().catch((error) => {
  console.error('\n✗ 写入失败：', error?.message ?? error)
  if (error?.statusCode === 401 || error?.statusCode === 403) {
    console.error('  → Token 无效或权限不足，请确认用的是 Editor 权限的 API Token')
  }
  if (error?.statusCode === 404) {
    console.error('  → 项目 ID 或数据集不存在，请核对 NEXT_PUBLIC_SANITY_PROJECT_ID / DATASET')
  }
  process.exit(1)
})
