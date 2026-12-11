/**
 * Sanity 图片地址的站内代理转换。
 *
 * 独立成文件（不依赖 @sanity/client），这样客户端组件也能安全引用，
 * 不会把 Sanity SDK 打进浏览器包。
 *
 * 背景：cdn.sanity.io 建在 Google Cloud 上，中国大陆没有任何边缘节点
 * （官方公开节点只在印度 / 澳大利亚 / 比利时 / 巴西 / 美国），
 * 国内访问经常直接取不到图，表现为全站裂图。
 * 站点本身（Netlify）从国内能正常打开，所以改成向本站域名请求图片，
 * 由服务端去取 Sanity 的图即可绕开跨境链路问题。
 *
 * 代理规则见 next.config.mjs 的 rewrites：
 *   /sanity-img/{projectId}/{dataset}/{hash}-{dims}.{ext}?查询参数
 *   → https://cdn.sanity.io/images/{projectId}/{dataset}/{hash}-{dims}.{ext}?查询参数
 */

/** Sanity 图片 CDN 的原始前缀 */
export const SANITY_CDN_PREFIX = 'https://cdn.sanity.io/images/'

/** 站内代理前缀，必须和 next.config.mjs 的 rewrite source 保持一致 */
export const PROXY_PREFIX = '/sanity-img/'

/**
 * 把 cdn.sanity.io 的绝对地址换成站内代理路径。
 * 非 Sanity 地址（例如内置演示图 /mock/*.svg）原样返回。
 */
export function toProxyUrl(url: string): string {
  if (typeof url !== 'string' || !url.startsWith(SANITY_CDN_PREFIX)) return url
  return PROXY_PREFIX + url.slice(SANITY_CDN_PREFIX.length)
}
