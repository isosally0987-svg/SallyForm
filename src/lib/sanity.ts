import { createClient, type SanityClient } from '@sanity/client'
import imageUrlBuilder from '@sanity/image-url'

/** 未配置 NEXT_PUBLIC_SANITY_PROJECT_ID 时走内置演示数据 */
export const sanityConfigured = Boolean(process.env.NEXT_PUBLIC_SANITY_PROJECT_ID)

export const sanityClient: SanityClient | null = sanityConfigured
  ? createClient({
      projectId: process.env.NEXT_PUBLIC_SANITY_PROJECT_ID,
      dataset: process.env.NEXT_PUBLIC_SANITY_DATASET || 'production',
      apiVersion: process.env.NEXT_PUBLIC_SANITY_API_VERSION || '2024-10-01',
      // 公开只读数据走 CDN，响应快且不占 API 配额
      useCdn: true,
    })
  : null

const builder = sanityClient ? imageUrlBuilder(sanityClient) : null

/**
 * 把 Sanity 图片对象转成 CDN 链接。
 * width 传数字时由 Sanity CDN 做裁剪 + 自动格式（webp/avif），省流量。
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function urlFor(source: any, width?: number): string {
  if (!builder || !source) return ''
  let img = builder.image(source).quality(78).auto('format')
  if (width) img = img.width(width)
  return img.url()
}
