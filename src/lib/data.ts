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
 * - 已配置 Sanity：实时拉取 CMS 内容，60 秒 ISR 缓存。
 * - 未配置 Sanity：自动回退到 mock-data，保证本地开箱可跑。
 */

const REVALIDATE_SECONDS = 60

async function fetchSanity<T>(
  query: string,
  params: Record<string, unknown> = {},
): Promise<T | null> {
  if (!sanityClient) return null
  try {
    return await sanityClient.fetch<T>(query, params, {
      next: { revalidate: REVALIDATE_SECONDS },
    })
  } catch (error) {
    console.error('[sanity] 查询失败，回退到演示数据：', error)
    return null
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

export const getSiteSettings = cache(async (): Promise<SiteSettingsVM> => {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const doc: any = await fetchSanity(SITE_SETTINGS_QUERY)
  if (!doc) return MOCK_SITE_SETTINGS
  return {
    ...MOCK_SITE_SETTINGS,
    siteTitle: doc.siteTitle || MOCK_SITE_SETTINGS.siteTitle,
    tagline: doc.tagline || MOCK_SITE_SETTINGS.tagline,
    logoUrl: urlFor(doc.logo, 400) || MOCK_SITE_SETTINGS.logoUrl,
    announcement:
      Array.isArray(doc.announcement) && doc.announcement.length > 0
        ? doc.announcement
        : MOCK_SITE_SETTINGS.announcement,
    announcementInterval: Number(doc.announcementInterval) || 4500,
    paymentQrUrl: urlFor(doc.paymentQr) || MOCK_SITE_SETTINGS.paymentQrUrl,
    paymentAccountName: doc.paymentAccountName || MOCK_SITE_SETTINGS.paymentAccountName,
    paymentNotice: doc.paymentNotice || MOCK_SITE_SETTINGS.paymentNotice,
    customerServiceText: doc.customerServiceText || MOCK_SITE_SETTINGS.customerServiceText,
    customerServiceUrl: doc.customerServiceUrl || MOCK_SITE_SETTINGS.customerServiceUrl,
    customerServiceHours: doc.customerServiceHours || MOCK_SITE_SETTINGS.customerServiceHours,
    // 二维码给足分辨率：面板里按 220px 显示，但高分屏和长按识别需要清晰原图
    wechatQrUrl: urlFor(doc.wechatQr, 480) || MOCK_SITE_SETTINGS.wechatQrUrl,
    wechatId: doc.wechatId || MOCK_SITE_SETTINGS.wechatId,
    customerServiceNote: doc.customerServiceNote || MOCK_SITE_SETTINGS.customerServiceNote,
    promoRules:
      Array.isArray(doc.promoRules) && doc.promoRules.length > 0
        ? doc.promoRules.map((r: { label: string; threshold: number; discount: number }) => ({
            label: r.label,
            threshold: Number(r.threshold) || 0,
            discount: Number(r.discount) || 0,
          }))
        : MOCK_SITE_SETTINGS.promoRules,
    shippingFee: Number(doc.shippingFee) || 0,
    freeShippingThreshold: Number(doc.freeShippingThreshold) || 0,
    shippingPolicy: doc.shippingPolicy || MOCK_SITE_SETTINGS.shippingPolicy,
    returnPolicy: doc.returnPolicy || MOCK_SITE_SETTINGS.returnPolicy,
    copyright: doc.copyright || MOCK_SITE_SETTINGS.copyright,
    icp: doc.icp || '',
  }
})

export const getHomepage = cache(async (): Promise<HomepageVM> => {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const doc: any = await fetchSanity(HOMEPAGE_QUERY)
  if (!doc) return MOCK_HOMEPAGE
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
  if (!docs || docs.length === 0) return MOCK_CATEGORIES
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
  return MOCK_PRODUCTS.find((product) => product.slug === slug) ?? null
}

/** 服务端下单校验用：按 _id 批量取商品，用于重算金额 */
export async function getProductsByIds(ids: string[]): Promise<ProductVM[]> {
  if (ids.length === 0) return []
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const docs: any[] | null = await fetchSanity(PRODUCTS_BY_IDS_QUERY, { ids })
  if (docs && docs.length > 0) return docs.map(toProductVM)
  return MOCK_PRODUCTS.filter((product) => ids.includes(product.id))
}
