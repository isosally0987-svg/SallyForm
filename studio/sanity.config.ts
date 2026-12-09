import { defineConfig } from 'sanity'
import { structureTool } from 'sanity/structure'
import { visionTool } from '@sanity/vision'
import { schemaTypes } from './schemaTypes'

const projectId = process.env.SANITY_STUDIO_PROJECT_ID
const dataset = process.env.SANITY_STUDIO_DATASET || 'production'

if (!projectId) {
  throw new Error('请在 studio/.env 中配置 SANITY_STUDIO_PROJECT_ID')
}

/** 单例文档：全局设置与首页各只有一份，固定 documentId，避免误建多份 */
const SINGLETON_TYPES = ['siteSettings', 'homepage']

export default defineConfig({
  name: 'shop-3c',
  title: '3C 独立站内容后台',
  projectId,
  dataset,
  plugins: [
    structureTool({
      structure: (S) =>
        S.list()
          .title('内容后台')
          .id('content-root')
          .items([
            S.listItem()
              .title('网站全局设置')
              .id('siteSettings')
              .child(S.document().schemaType('siteSettings').documentId('siteSettings')),
            S.listItem()
              .title('首页模块')
              .id('homepage')
              .child(S.document().schemaType('homepage').documentId('homepage')),
            S.divider(),
            S.documentTypeListItem('category').title('商品分类'),
            S.documentTypeListItem('product').title('商品库'),
          ]),
    }),
    visionTool(),
  ],
  schema: {
    types: schemaTypes,
  },
  document: {
    // 单例文档禁止删除 / 复制，避免前台读不到配置
    actions: (prev, context) =>
      SINGLETON_TYPES.includes(context.schemaType)
        ? prev.filter((action) => action.action !== 'delete' && action.action !== 'duplicate')
        : prev,
  },
})
