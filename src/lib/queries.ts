/**
 * GROQ 查询集中管理。
 * 商品/规格/全局设置全部来自 Sanity，前端不写死任何内容。
 */

const PRODUCT_FIELDS = `
  _id,
  "slug": slug.current,
  name,
  price,
  mainImage,
  gallery,
  promoTag,
  description,
  inStock,
  sortOrder,
  "categorySlug": category->slug.current,
  "categoryTitle": category->title,
  specGroups[]{
    name,
    required,
    autoSelect,
    options[]{ label, colorHex, priceDelta, inStock }
  }
`

/** 商品列表：分类 + 关键词 + 分页 */
export const PRODUCTS_QUERY = `{
  "items": *[
    _type == "product"
    && ($category == "" || category->slug.current == $category)
    && ($q == "" || name match $q || description match $q)
  ] | order(sortOrder asc, _createdAt desc)[$start...$end] { ${PRODUCT_FIELDS} },
  "total": count(*[
    _type == "product"
    && ($category == "" || category->slug.current == $category)
    && ($q == "" || name match $q || description match $q)
  ])
}`

export const PRODUCT_BY_SLUG_QUERY = `*[
  _type == "product" && slug.current == $slug
][0] { ${PRODUCT_FIELDS} }`

export const PRODUCTS_BY_IDS_QUERY = `*[
  _type == "product" && _id in $ids
] { ${PRODUCT_FIELDS} }`

export const CATEGORIES_QUERY = `*[
  _type == "category"
] | order(sortOrder asc, title asc) { _id, title, "slug": slug.current }`

export const SITE_SETTINGS_QUERY = `*[_type == "siteSettings"][0] {
  siteTitle,
  tagline,
  logo,
  announcement,
  announcementInterval,
  paymentQr,
  paymentAccountName,
  paymentNotice,
  customerServiceText,
  customerServiceUrl,
  customerServiceHours,
  customerServiceNote,
  wechatQr,
  wechatId,
  promoRules[]{ label, threshold, discount },
  shippingFee,
  freeShippingThreshold,
  shippingPolicy,
  returnPolicy,
  copyright,
  icp
}`

export const HOMEPAGE_QUERY = `*[_type == "homepage"][0] {
  heroBanners[]{ image, title, subtitle, ctaText, ctaLink },
  sellingPoints[]{ icon, title, desc },
  reviews[]{ author, content, rating, productName }
}`
