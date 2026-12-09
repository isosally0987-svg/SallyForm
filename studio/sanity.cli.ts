import { defineCliConfig } from 'sanity/cli'

export default defineCliConfig({
  api: {
    projectId: process.env.SANITY_STUDIO_PROJECT_ID,
    dataset: process.env.SANITY_STUDIO_DATASET || 'production',
  },
  // 固定 Studio 部署域名，避免 deploy 时交互提问（域名需全局唯一）
  studioHost: 'shop-3c-studio-uhq5a8mo',
})
