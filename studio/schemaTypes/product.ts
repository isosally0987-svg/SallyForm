import { defineArrayMember, defineField, defineType } from 'sanity'

/**
 * 模块 3：商品库
 *
 * 规格用「规格组数组」建模，不写死字段：
 *   - 只有口味/只有颜色的商品 → 1 个规格组
 *   - 颜色 + 套装 → 2 个规格组
 *   - 随机款 → 1 个规格组 + 勾选「进页面自动选中第一个选项」
 * 以后上新几十个新选项，只需要在后台给对应规格组加词条，前端不用改代码。
 */
export const product = defineType({
  name: 'product',
  title: '商品',
  type: 'document',
  fields: [
    defineField({
      name: 'name',
      title: '商品名称',
      type: 'string',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'slug',
      title: 'URL 标识',
      type: 'slug',
      options: { source: 'name', maxLength: 64 },
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'category',
      title: '分类',
      type: 'reference',
      to: [{ type: 'category' }],
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'price',
      title: '基础价（元）',
      type: 'number',
      description: '规格加价会在此基础上叠加',
      validation: (rule) => rule.required().min(0),
    }),
    defineField({
      name: 'mainImage',
      title: '主图',
      type: 'image',
      options: { hotspot: true },
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'gallery',
      title: '详情图（多图）',
      type: 'array',
      of: [defineArrayMember({ type: 'image', options: { hotspot: true } })],
    }),
    defineField({
      name: 'promoTag',
      title: '促销标签（仅展示，如「满¥120减¥18」）',
      type: 'string',
    }),
    defineField({
      name: 'description',
      title: '商品简介',
      type: 'text',
      rows: 4,
    }),
    defineField({
      name: 'inStock',
      title: '有货',
      type: 'boolean',
      initialValue: true,
    }),
    defineField({
      name: 'sortOrder',
      title: '排序权重（越小越靠前）',
      type: 'number',
      initialValue: 100,
    }),

    defineField({
      name: 'specGroups',
      title: '规格组',
      type: 'array',
      description: '每组代表一个维度，例如「颜色」「长度」「套装」',
      of: [
        defineArrayMember({
          type: 'object',
          fields: [
            defineField({
              name: 'name',
              title: '规格名（如 颜色 / 长度 / 套装）',
              type: 'string',
              validation: (rule) => rule.required(),
            }),
            defineField({
              name: 'required',
              title: '必选',
              type: 'boolean',
              initialValue: true,
              description: '未选齐必选规格时，前端不允许加入购物车',
            }),
            defineField({
              name: 'autoSelect',
              title: '进页面自动选中第一个选项',
              type: 'boolean',
              initialValue: false,
              description: '用于「随机」「默认款」这类不需要用户点选的规格',
            }),
            defineField({
              name: 'options',
              title: '选项',
              type: 'array',
              validation: (rule) => rule.min(1),
              of: [
                defineArrayMember({
                  type: 'object',
                  fields: [
                    defineField({
                      name: 'label',
                      title: '选项名',
                      type: 'string',
                      validation: (rule) => rule.required(),
                    }),
                    defineField({
                      name: 'colorHex',
                      title: '色板值（选填，如 #3a3f4b）',
                      type: 'string',
                      description: '填了会在按钮里显示一个色点',
                    }),
                    defineField({
                      name: 'priceDelta',
                      title: '加价（元，可为负）',
                      type: 'number',
                      initialValue: 0,
                    }),
                    defineField({
                      name: 'inStock',
                      title: '有货',
                      type: 'boolean',
                      initialValue: true,
                    }),
                  ],
                  preview: {
                    select: { title: 'label', priceDelta: 'priceDelta', inStock: 'inStock' },
                    prepare: ({ title, priceDelta, inStock }) => ({
                      title: title || '选项',
                      subtitle: `${priceDelta ? `加价 ¥${priceDelta}` : '不加价'}${
                        inStock === false ? ' · 缺货' : ''
                      }`,
                    }),
                  },
                }),
              ],
            }),
          ],
          preview: {
            select: { name: 'name', options: 'options' },
            prepare: ({ name, options }) => ({
              title: name || '规格组',
              subtitle: `${Array.isArray(options) ? options.length : 0} 个选项`,
            }),
          },
        }),
      ],
    }),
  ],
  preview: {
    select: { title: 'name', price: 'price', media: 'mainImage' },
    prepare: ({ title, price, media }) => ({
      title: title || '商品',
      subtitle: price !== undefined ? `¥${price}` : undefined,
      media,
    }),
  },
})
