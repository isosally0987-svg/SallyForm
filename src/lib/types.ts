/**
 * 前端统一使用的「视图模型」（View Model）。
 * Sanity 原始文档在 src/lib/data.ts 里被转换成这些类型，
 * 组件层不直接接触 Sanity / Supabase 的原始结构。
 */

/** 规格选项：例如「深空灰」「1m」「随机」 */
export interface SpecOptionVM {
  label: string
  /** 色板值，可选；有值时按钮里会渲染一个色点 */
  colorHex?: string
  /** 相对商品基础价的加价，可为负数 */
  priceDelta?: number
  /** false 表示该选项暂时缺货，按钮置灰不可选 */
  inStock?: boolean
}

/** 规格组：例如「颜色」「长度」「款式」 */
export interface SpecGroupVM {
  name: string
  /** 是否必选。未选齐必选规格时不允许加入购物车 */
  required: boolean
  /** true 时进页面自动选中第一个选项（用于「随机」「默认款」这类规格） */
  autoSelect?: boolean
  options: SpecOptionVM[]
}

export interface ProductVM {
  id: string
  slug: string
  name: string
  categorySlug: string
  categoryTitle: string
  price: number
  mainImageUrl: string
  galleryUrls: string[]
  /** 促销标签，仅展示用，例如「满¥120减¥18」 */
  promoTag?: string
  description?: string
  inStock: boolean
  specGroups: SpecGroupVM[]
}

export interface CategoryVM {
  id: string
  title: string
  slug: string
}

export interface PromoRule {
  label: string
  threshold: number
  discount: number
}

export interface SiteSettingsVM {
  siteTitle: string
  tagline: string
  logoUrl: string
  announcement: string[]
  /** 公告轮播间隔，毫秒 */
  announcementInterval: number
  paymentQrUrl: string
  paymentAccountName: string
  paymentNotice: string
  customerServiceText: string
  customerServiceUrl: string
  customerServiceHours: string
  /** 客服微信二维码图片地址，为空表示未配置 */
  wechatQrUrl: string
  /** 客服微信号，为空表示未配置 */
  wechatId: string
  /** 二维码面板底部的提示语 */
  customerServiceNote: string
  promoRules: PromoRule[]
  shippingFee: number
  freeShippingThreshold: number
  shippingPolicy: string
  returnPolicy: string
  copyright: string
  icp: string
}

export interface HeroBannerVM {
  imageUrl: string
  title: string
  subtitle: string
  ctaText: string
  ctaLink: string
}

export interface SellingPointVM {
  icon: string
  title: string
  desc: string
}

export interface ReviewVM {
  author: string
  content: string
  rating: number
  productName?: string
}

export interface HomepageVM {
  heroBanners: HeroBannerVM[]
  sellingPoints: SellingPointVM[]
  reviews: ReviewVM[]
}

/** 购物车里记录的「已选规格」 */
export interface CartSelection {
  group: string
  label: string
}

export interface CartItem {
  /** productId + 规格组合，保证同商品不同规格分属不同行 */
  key: string
  productId: string
  slug: string
  name: string
  imageUrl: string
  selections: CartSelection[]
  unitPrice: number
  quantity: number
}

/** 订单状态：值与数据库 check 约束保持一致 */
export type OrderStatus =
  | 'pending_verify'
  | 'confirmed'
  | 'shipped'
  | 'completed'
  | 'cancelled'

export const ORDER_STATUS_LABEL: Record<OrderStatus, string> = {
  pending_verify: '待核对',
  confirmed: '已确认',
  shipped: '已发货',
  completed: '已完成',
  cancelled: '已取消',
}

/** 查单接口返回给前端的脱敏订单 */
export interface OrderLookupResult {  orderNo: string
  status: OrderStatus
  statusLabel: string
  createdAt: string
  items: {
    name: string
    selections: CartSelection[]
    unitPrice: number
    quantity: number
    lineTotal: number
  }[]
  subtotal: number
  discount: number
  shipping: number
  total: number
  customerNameMasked: string
  phoneMasked: string
  addressMasked: string
  proofSignedUrl: string | null
  /** 物流公司，未发货时为 null */
  shippingCarrier: string | null
  /** 运单号，未发货时为 null */
  trackingNo: string | null
  /** 发货时间，未发货时为 null */
  shippedAt: string | null
}

/**
 * 商家后台看到的订单：收货信息**未脱敏**（要靠它发货），
 * 因此只在通过口令校验的 /api/admin/orders 里返回。
 */
export interface AdminOrderView {
  orderNo: string
  status: OrderStatus
  statusLabel: string
  createdAt: string
  updatedAt: string
  customerName: string
  phone: string
  address: string
  note: string
  items: {
    name: string
    selections: CartSelection[]
    unitPrice: number
    quantity: number
    lineTotal: number
  }[]
  subtotal: number
  discount: number
  shipping: number
  total: number
  proofSignedUrl: string | null
  shippingCarrier: string | null
  trackingNo: string | null
  shippedAt: string | null
  adminNote: string | null
}

/** 常用物流公司，后台发货表单的下拉选项 */
export const SHIPPING_CARRIERS = [
  '顺丰速运',
  '中通快递',
  '圆通速递',
  '韵达快递',
  '申通快递',
  '极兔速递',
  '京东快递',
  '邮政EMS',
  '德邦快递',
] as const
