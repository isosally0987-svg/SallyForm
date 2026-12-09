/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // 图片统一用 <img> + Sanity CDN 自带裁剪参数，避免 SVG/远程域名的优化器限制
  images: {
    remotePatterns: [{ protocol: 'https', hostname: 'cdn.sanity.io' }],
  },
}

export default nextConfig
