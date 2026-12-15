import { defineArrayMember, defineField, defineType } from 'sanity'

/**
 * 模块 1：网站全局设置（单例）
 * Logo、标题、公告栏、企业收款码、满减规则、配送/退换货政策都在这里改，改完全站生效。
 */
export const siteSettings = defineType({
  name: 'siteSettings',
  title: '网站全局设置',
  type: 'document',
  fields: [
    defineField({
      name: 'siteTitle',
      title: '网站标题',
      type: 'string',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'tagline',
      title: '一句话简介（用于 SEO 描述）',
      type: 'text',
      rows: 2,
    }),
    defineField({
      name: 'logo',
      title: 'Logo',
      type: 'image',
      options: { hotspot: true },
    }),
    defineField({
      name: 'announcement',
      title: '顶部公告栏（多条会自动轮播）',
      type: 'array',
      of: [defineArrayMember({ type: 'string' })],
      description: '每行一条，例如「全场满 ¥120 减 ¥18」',
    }),
    defineField({
      name: 'announcementInterval',
      title: '公告切换间隔（毫秒）',
      type: 'number',
      initialValue: 4500,
    }),

    defineField({
      name: 'paymentQr',
      title: '企业收款码',
      type: 'image',
      description: '上传新的收款码后，结算页立即全局生效，无需改代码',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'paymentAccountName',
      title: '收款主体名称',
      type: 'string',
    }),
    defineField({
      name: 'paymentNotice',
      title: '付款说明',
      type: 'text',
      rows: 3,
    }),

    defineField({
      name: 'customerServiceText',
      title: '客服入口文案',
      type: 'string',
      initialValue: '在线客服',
    }),
    defineField({
      name: 'customerServiceUrl',
      title: '客服链接（选填）',
      type: 'url',
      description:
        '填了企业微信「微信客服」链接（形如 https://work.weixin.qq.com/kfid/xxx）且未配置下方微信号时，客服入口直接跳转该链接。个人微信号无法用链接跳转，请用下方二维码。',
    }),
    defineField({
      name: 'wechatQr',
      title: '客服微信二维码',
      type: 'image',
      description:
        '微信 → 我 → 个人信息 → 我的二维码，截图上传。配置后客服入口会弹出二维码面板，用户长按识别或扫码添加。',
    }),
    defineField({
      name: 'wechatId',
      title: '客服微信号',
      type: 'string',
      description: '展示在二维码下方，支持一键复制，作为无法扫码时的兜底',
    }),
    defineField({
      name: 'customerServiceNote',
      title: '客服提示语',
      type: 'text',
      rows: 2,
      description: '显示在二维码面板底部，例如「加微信请备注订单号，客服会在 10 分钟内通过」',
    }),
    defineField({
      name: 'customerServiceHours',
      title: '客服服务时间',
      type: 'string',
      initialValue: '周一至周日 9:00–22:00',
    }),

    defineField({
      name: 'promoRules',
      title: '满减规则',
      type: 'array',
      description: '购物车按「已达标且减免最多」的一档计算',
      of: [
        defineArrayMember({
          type: 'object',
          fields: [
            defineField({
              name: 'label',
              title: '展示文案',
              type: 'string',
              validation: (rule) => rule.required(),
            }),
            defineField({
              name: 'threshold',
              title: '门槛金额（元）',
              type: 'number',
              validation: (rule) => rule.required().min(0),
            }),
            defineField({
              name: 'discount',
              title: '减免金额（元）',
              type: 'number',
              validation: (rule) => rule.required().min(0),
            }),
          ],
          preview: {
            select: { title: 'label', threshold: 'threshold', discount: 'discount' },
            prepare: ({ title, threshold, discount }) => ({
              title: title || '满减规则',
              subtitle: `满 ¥${threshold} 减 ¥${discount}`,
            }),
          },
        }),
      ],
    }),
    defineField({
      name: 'shippingFee',
      title: '基础运费（元）',
      type: 'number',
      initialValue: 12,
    }),
    defineField({
      name: 'freeShippingThreshold',
      title: '免运费门槛（元，0 表示不启用）',
      type: 'number',
      initialValue: 99,
    }),

    defineField({
      name: 'shippingPolicy',
      title: '配送说明（页脚）',
      type: 'text',
      rows: 4,
    }),
    defineField({
      name: 'returnPolicy',
      title: '退换货政策（页脚）',
      type: 'text',
      rows: 4,
    }),
    defineField({
      name: 'copyright',
      title: '版权声明',
      type: 'string',
    }),
    defineField({
      name: 'icp',
      title: 'ICP 备案号（选填）',
      type: 'string',
    }),
  ],
  preview: {
    select: { title: 'siteTitle' },
    prepare: ({ title }) => ({ title: title || '网站全局设置' }),
  },
})
