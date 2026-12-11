/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // 图片统一用 <img> + Sanity CDN 自带裁剪参数，避免 SVG/远程域名的优化器限制
  images: {
    remotePatterns: [{ protocol: 'https', hostname: 'cdn.sanity.io' }],
  },

  // Sanity 图片代理。
  //
  // 为什么需要：cdn.sanity.io 建在 Google Cloud 上，中国大陆没有任何边缘节点
  // （官方公开节点只在印度/澳大利亚/比利时/巴西/美国），国内访问经常直接取不到图，
  // 表现为全站图片裂图。站点本身（Netlify）从国内是能正常打开的，
  // 所以让浏览器改成向本站域名请求图片，由服务端去取 Sanity 的图即可绕开。
  //
  // 路径约定（由 src/lib/sanity.ts 的 urlFor 生成）：
  //   /sanity-img/{projectId}/{dataset}/{hash}-{dims}.{ext}?w=900&q=78&auto=format
  //   → https://cdn.sanity.io/images/{projectId}/{dataset}/{hash}-{dims}.{ext}?w=900&q=78&auto=format
  // 查询参数由 rewrite 自动透传，不需要在这里重复声明。
  async rewrites() {
    return [
      {
        source: '/sanity-img/:path*',
        destination: 'https://cdn.sanity.io/images/:path*',
      },
    ]
  },
}

export default nextConfig
