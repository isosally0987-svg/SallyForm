import { defineField, defineType } from 'sanity'

export const category = defineType({
  name: 'category',
  title: '商品分类',
  type: 'document',
  fields: [
    defineField({
      name: 'title',
      title: '分类名称',
      type: 'string',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'slug',
      title: 'URL 标识',
      type: 'slug',
      options: { source: 'title', maxLength: 48 },
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'sortOrder',
      title: '排序权重（越小越靠前）',
      type: 'number',
      initialValue: 100,
    }),
  ],
})
