import { createClient, type SanityClient } from '@sanity/client'
import imageUrlBuilder from '@sanity/image-url'
import { toProxyUrl } from './image-proxy'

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
 * 把 Sanity 图片对象转成图片地址。
 * width 传数字时由 Sanity CDN 做裁剪 + 自动格式（webp/avif），省流量。
 *
 * 返回的是**站内代理路径**而不是 cdn.sanity.io 的绝对地址：
 * cdn.sanity.io 建在 Google Cloud 上，中国大陆没有边缘节点，国内访问经常
 * 取不到图（全站裂图）。走本站域名代理后由服务端去取，绕开跨境链路问题。
 * 代理规则见 next.config.mjs 的 rewrites，转换逻辑见 image-proxy.ts。
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function urlFor(source: any, width?: number): string {
  if (!builder || !source) return ''
  let img = builder.image(source).quality(78).auto('format')
  if (width) img = img.width(width)
  return toProxyUrl(img.url())
}
