import { cache } from 'react'
import { sanityClient, urlFor } from './sanity'
import {
  CATEGORIES_QUERY,
  HOMEPAGE_QUERY,
  PRODUCT_BY_SLUG_QUERY,
  PRODUCTS_BY_IDS_QUERY,
  PRODUCTS_QUERY,
  SITE_SETTINGS_QUERY,
} from './queries'
import {
  MOCK_CATEGORIES,
  MOCK_HOMEPAGE,
  MOCK_PRODUCTS,
  MOCK_SITE_SETTINGS,
} from './mock-data'
import type {
  CategoryVM,
  HomepageVM,
  ProductVM,
  SiteSettingsVM,
} from './types'

/**
 * 数据访问层：所有页面只调用这里的方法。
 *
 * 关于「演示数据回退」：
 * mock-data 里的演示商品、演示价格、演示收款码只在两种情况下允许出现——
 *   1. 本地开发（NODE_ENV !== 'production'）；
 *   2. 显式设置环境变量 ALLOW_MOCK_FALLBACK=true（应急逃生阀，不建议在生产开启）。
 * 生产环境一律禁止回退：Sanity 读取失败或内容缺失时宁可抛错（页面报错 / ISR 继续
 * 提供上一版缓存 / 构建失败），也绝不能把演示收款码和演示价格当成真数据渲染给买家。
 */
const REVALIDATE_SECONDS = 60

export const allowMockFallback =
  process.env.NODE_ENV !== 'production' || process.env.ALLOW_MOCK_FALLBACK === 'true'

/** Sanity 不可用或内容缺失时抛出，用于阻断演示数据外泄 */
export class SanityUnavailableError extends Error {
  constructor(message: string, cause?: unknown) {
    super(message)
    this.name = 'SanityUnavailableError'
    if (cause !== undefined) {
      ;(this as Error & { cause?: unknown }).cause = cause
    }
  }
}

/** 单例文档（全局设置 / 首页）缺失时：开发环境用演示数据，生产环境直接抛错 */
function mockOrFail<T>(mock: T, what: string): T {
  if (allowMockFallback) return mock
  throw new SanityUnavailableError(`Sanity 中缺少「${what}」内容，已阻止使用演示数据`)
}

async function fetchSanity<T>(
  query: string,
  params: Record<string, unknown> = {},
): Promise<T | null> {
  if (!sanityClient) {
    if (allowMockFallback) return null
    throw new SanityUnavailableError(
      '未配置 Sanity（NEXT_PUBLIC_SANITY_PROJECT_ID），已阻止使用演示数据',
    )
  }
  try {
    return await sanityClient.fetch<T>(query, params, {
      next: { revalidate: REVALIDATE_SECONDS },
    })
  } catch (error) {
    console.error('[sanity] 查询失败：', error)
    if (allowMockFallback) return null
    // 抛出后：ISR 会继续提供上一版缓存页面；构建期则构建失败，Netlify 保留上一个成功部署
    throw new SanityUnavailableError('Sanity 内容读取失败，已阻止使用演示数据', error)
  }
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function toProductVM(doc: any): ProductVM {
  const gallery = Array.isArray(doc.gallery) ? doc.gallery : []
  const images = [doc.mainImage, ...gallery].filter(Boolean)
  return {
    id: doc._id,
    slug: doc.slug ?? '',
    name: doc.name ?? '未命名商品',
    categorySlug: doc.categorySlug ?? '',
    categoryTitle: doc.categoryTitle ?? '未分类',
    price: Number(doc.price) || 0,
    mainImageUrl: urlFor(doc.mainImage, 900),
    galleryUrls: images.map((img) => urlFor(img, 900)).filter(Boolean),
    promoTag: doc.promoTag || undefined,
    description: doc.description || undefined,
    inStock: doc.inStock !== false,
    specGroups: (Array.isArray(doc.specGroups) ? doc.specGroups : []).map(
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (group: any) => ({
        name: group.name ?? '规格',
        required: group.required !== false,
        autoSelect: Boolean(group.autoSelect),
        options: (Array.isArray(group.options) ? group.options : []).map(
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          (option: any) => ({
            label: option.label ?? '',
            colorHex: option.colorHex || undefined,
            priceDelta: Number(option.priceDelta) || 0,
            inStock: option.inStock !== false,
          }),
        ),
      }),
    ),
  }
}

/**
 * 生产环境的「中性默认值」：Sanity 里某个字段没填时用它，绝不回退演示数据。
 * 收款码、收款主体、促销规则一律留空——宁可页面提示「未配置」，
 * 也不能出现演示收款码或演示折扣（促销规则会参与服务端算价）。
 */
const NEUTRAL_SETTINGS: SiteSettingsVM = {
  siteTitle: '',
  tagline: '',
  logoUrl: '',
  announcement: [],
  announcementInterval: 4500,
  paymentQrUrl: '',
  paymentAccountName: '',
  paymentNotice: '',
  customerServiceText: '',
  customerServiceUrl: '',
  customerServiceHours: '',
  wechatQrUrl: '',
  wechatId: '',
  customerServiceNote: '',
  promoRules: [],
  shippingFee: 0,
  freeShippingThreshold: 0,
  shippingPolicy: '',
  returnPolicy: '',
  copyright: '',
  icp: '',
}

export const getSiteSettings = cache(async (): Promise<SiteSettingsVM> => {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const doc: any = await fetchSanity(SITE_SETTINGS_QUERY)
  if (!doc) return mockOrFail(MOCK_SITE_SETTINGS, '网站全局设置')
  // 字段级兜底：开发环境用演示值，生产环境用中性值
  const fb = allowMockFallback ? MOCK_SITE_SETTINGS : NEUTRAL_SETTINGS
  return {
    ...fb,
    siteTitle: doc.siteTitle || fb.siteTitle,
    tagline: doc.tagline || fb.tagline,
    logoUrl: urlFor(doc.logo, 400) || fb.logoUrl,
    announcement:
      Array.isArray(doc.announcement) && doc.announcement.length > 0
        ? doc.announcement
        : fb.announcement,
    announcementInterval: Number(doc.announcementInterval) || 4500,
    paymentQrUrl: urlFor(doc.paymentQr) || fb.paymentQrUrl,
    paymentAccountName: doc.paymentAccountName || fb.paymentAccountName,
    paymentNotice: doc.paymentNotice || fb.paymentNotice,
    customerServiceText: doc.customerServiceText || fb.customerServiceText,
    customerServiceUrl: doc.customerServiceUrl || fb.customerServiceUrl,
    customerServiceHours: doc.customerServiceHours || fb.customerServiceHours,
    // 二维码给足分辨率：面板里按 220px 显示，但高分屏和长按识别需要清晰原图
    wechatQrUrl: urlFor(doc.wechatQr, 480) || fb.wechatQrUrl,
    wechatId: doc.wechatId || fb.wechatId,
    customerServiceNote: doc.customerServiceNote || fb.customerServiceNote,
    promoRules:
      Array.isArray(doc.promoRules) && doc.promoRules.length > 0
        ? doc.promoRules.map((r: { label: string; threshold: number; discount: number }) => ({
            label: r.label,
            threshold: Number(r.threshold) || 0,
            discount: Number(r.discount) || 0,
          }))
        : fb.promoRules,
    shippingFee: Number(doc.shippingFee) || 0,
    freeShippingThreshold: Number(doc.freeShippingThreshold) || 0,
    shippingPolicy: doc.shippingPolicy || fb.shippingPolicy,
    returnPolicy: doc.returnPolicy || fb.returnPolicy,
    copyright: doc.copyright || fb.copyright,
    icp: doc.icp || '',
  }
})

export const getHomepage = cache(async (): Promise<HomepageVM> => {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const doc: any = await fetchSanity(HOMEPAGE_QUERY)
  if (!doc) return mockOrFail(MOCK_HOMEPAGE, '首页模块')
  const banners = Array.isArray(doc.heroBanners) ? doc.heroBanners : []
  const points = Array.isArray(doc.sellingPoints) ? doc.sellingPoints : []
  const reviews = Array.isArray(doc.reviews) ? doc.reviews : []
  return {
    heroBanners: banners
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      .map((b: any) => ({
        imageUrl: urlFor(b.image, 1400),
        title: b.title ?? '',
        subtitle: b.subtitle ?? '',
        ctaText: b.ctaText ?? '立即查看',
        ctaLink: b.ctaLink ?? '/',
      }))
      .filter((b: { imageUrl: string }) => Boolean(b.imageUrl)),
    sellingPoints: points.map((p: { icon?: string; title?: string; desc?: string }) => ({
      icon: p.icon ?? 'shield',
      title: p.title ?? '',
      desc: p.desc ?? '',
    })),
    reviews: reviews.map((r: { author?: string; content?: string; rating?: number; productName?: string }) => ({
      author: r.author ?? '匿名用户',
      content: r.content ?? '',
      rating: Number(r.rating) || 5,
      productName: r.productName || undefined,
    })),
  }
})

export const getCategories = cache(async (): Promise<CategoryVM[]> => {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const docs: any[] | null = await fetchSanity(CATEGORIES_QUERY)
  // 生产环境没有分类就显示空列表，不展示演示分类
  if (!docs || docs.length === 0) return allowMockFallback ? MOCK_CATEGORIES : []
  return docs.map((doc) => ({
    id: doc._id,
    title: doc.title ?? '未命名分类',
    slug: doc.slug ?? '',
  }))
})

export interface ProductQueryInput {
  category?: string
  q?: string
  page?: number
  pageSize?: number
}

export async function getProducts(
  input: ProductQueryInput = {},
): Promise<{ items: ProductVM[]; total: number }> {
  const category = input.category ?? ''
  const q = (input.q ?? '').trim()
  const pageSize = Math.min(48, Math.max(1, input.pageSize ?? 9))
  const page = Math.max(1, input.page ?? 1)
  const start = (page - 1) * pageSize

  const result = await fetchSanity<{ items: unknown[]; total: number }>(PRODUCTS_QUERY, {
    category,
    // GROQ 的 match 需要通配符形式的关键词
    q: q === '' ? '' : `*${q}*`,
    start,
    end: start + pageSize,
  })

  if (result && Array.isArray(result.items)) {
    return {
      items: result.items.map(toProductVM),
      total: Number(result.total) || 0,
    }
  }

  // 只有开发环境（或显式开启逃生阀）才会走到这里：查询失败时 fetchSanity 在生产会直接抛错
  if (!allowMockFallback) {
    throw new SanityUnavailableError('商品列表读取失败，已阻止使用演示数据')
  }

  // 演示数据走同样的筛选/分页逻辑
  const keyword = q.toLowerCase()
  const filtered = MOCK_PRODUCTS.filter((product) => {
    const matchCategory = category === '' || product.categorySlug === category
    const matchKeyword =
      keyword === '' ||
      product.name.toLowerCase().includes(keyword) ||
      (product.description ?? '').toLowerCase().includes(keyword)
    return matchCategory && matchKeyword
  })
  return {
    items: filtered.slice(start, start + pageSize),
    total: filtered.length,
  }
}

export async function getProductBySlug(slug: string): Promise<ProductVM | null> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const doc: any = await fetchSanity(PRODUCT_BY_SLUG_QUERY, { slug })
  if (doc) return toProductVM(doc)
  // 查询成功但查不到该商品 = 正常的 404；生产环境不去演示商品里找
  if (!allowMockFallback) return null
  return MOCK_PRODUCTS.find((product) => product.slug === slug) ?? null
}

/** 服务端下单校验用：按 _id 批量取商品，用于重算金额 */
export async function getProductsByIds(ids: string[]): Promise<ProductVM[]> {
  if (ids.length === 0) return []
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const docs: any[] | null = await fetchSanity(PRODUCTS_BY_IDS_QUERY, { ids })
  if (docs && docs.length > 0) return docs.map(toProductVM)
  // 生产环境返回空数组：下单接口会判定为「商品已下架或不存在」，
  // 绝不能拿演示商品的价格去重算订单金额
  if (!allowMockFallback) return []
  return MOCK_PRODUCTS.filter((product) => ids.includes(product.id))
}
