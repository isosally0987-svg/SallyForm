import { defineArrayMember, defineField, defineType } from 'sanity'

/**
 * 模块 2：首页模块（单例）
 * Banner 图、卖点介绍、买家评价。
 */
export const homepage = defineType({
  name: 'homepage',
  title: '首页模块',
  type: 'document',
  fields: [
    defineField({
      name: 'heroBanners',
      title: 'Banner 轮播图',
      type: 'array',
      of: [
        defineArrayMember({
          type: 'object',
          fields: [
            defineField({
              name: 'image',
              title: '图片（建议 1400×600）',
              type: 'image',
              options: { hotspot: true },
              validation: (rule) => rule.required(),
            }),
            defineField({ name: 'title', title: '主标题', type: 'string' }),
            defineField({ name: 'subtitle', title: '副标题', type: 'string' }),
            defineField({ name: 'ctaText', title: '按钮文案', type: 'string' }),
            defineField({
              name: 'ctaLink',
              title: '按钮链接',
              type: 'string',
              description: '站内链接示例：/?category=charging',
            }),
          ],
          preview: {
            select: { title: 'title', subtitle: 'subtitle', media: 'image' },
          },
        }),
      ],
    }),

    defineField({
      name: 'sellingPoints',
      title: '卖点介绍',
      type: 'array',
      of: [
        defineArrayMember({
          type: 'object',
          fields: [
            defineField({
              name: 'icon',
              title: '图标',
              type: 'string',
              options: {
                list: [
                  { title: '盾牌（正品保障）', value: 'shield' },
                  { title: '货车（配送）', value: 'truck' },
                  { title: '循环箭头（退换货）', value: 'refresh' },
                  { title: '耳机（客服）', value: 'headset' },
                ],
              },
              initialValue: 'shield',
            }),
            defineField({
              name: 'title',
              title: '标题',
              type: 'string',
              validation: (rule) => rule.required(),
            }),
            defineField({ name: 'desc', title: '说明', type: 'text', rows: 2 }),
          ],
          preview: { select: { title: 'title', subtitle: 'desc' } },
        }),
      ],
    }),

    defineField({
      name: 'reviews',
      title: '买家评价',
      type: 'array',
      of: [
        defineArrayMember({
          type: 'object',
          fields: [
            defineField({
              name: 'author',
              title: '昵称（建议脱敏，如 林**）',
              type: 'string',
              validation: (rule) => rule.required(),
            }),
            defineField({
              name: 'content',
              title: '评价内容',
              type: 'text',
              rows: 3,
              validation: (rule) => rule.required(),
            }),
            defineField({
              name: 'rating',
              title: '评分（1–5）',
              type: 'number',
              initialValue: 5,
              validation: (rule) => rule.min(1).max(5),
            }),
            defineField({ name: 'productName', title: '对应商品（选填）', type: 'string' }),
          ],
          preview: { select: { title: 'author', subtitle: 'content' } },
        }),
      ],
    }),
  ],
  preview: {
    prepare: () => ({ title: '首页模块' }),
  },
})
