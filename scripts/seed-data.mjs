/**
 * 初始化内容数据（纯 JS，供 scripts/seed-sanity.mjs 使用）。
 * 与 src/lib/mock-data.ts 内容一致，但这里是不依赖 TS 的独立副本，
 * 这样 seed 脚本可以在不启动 Next.js 的情况下直接运行。
 */

export const categories = [
  { _id: 'category-charging', title: '充电配件', slug: 'charging', sortOrder: 10 },
  { _id: 'category-cables', title: '数据线', slug: 'cables', sortOrder: 20 },
  { _id: 'category-audio', title: '音频耳机', slug: 'audio', sortOrder: 30 },
  { _id: 'category-stands', title: '手机支架', slug: 'stands', sortOrder: 40 },
  { _id: 'category-hubs', title: '扩展坞', slug: 'hubs', sortOrder: 50 },
  { _id: 'category-cases', title: '保护壳膜', slug: 'cases', sortOrder: 60 },
  { _id: 'category-input', title: '键鼠外设', slug: 'input', sortOrder: 70 },
]

const IPHONE_MODELS = [
  'iPhone 16 Pro',
  'iPhone 16 Pro Max',
  'iPhone 16',
  'iPhone 15 Pro',
  'iPhone 15 Pro Max',
  'iPhone 15',
  'iPhone 14 Pro',
  'iPhone 14',
  'iPhone 13',
  '华为 Mate 60 Pro',
  '小米 15 Pro',
]

const opt = (label, priceDelta = 0, colorHex) => ({
  label,
  priceDelta,
  inStock: true,
  ...(colorHex ? { colorHex } : {}),
})

export const products = [
  {
    _id: 'product-gan-65w-charger',
    slug: 'gan-65w-charger',
    name: '氮化镓 65W 三口快充头',
    categorySlug: 'charging',
    price: 99,
    image: 'p1.svg',
    gallery: ['p1-b.svg'],
    promoTag: '满¥120减¥18',
    description:
      '2C1A 三口同充，单口最高 65W，可同时给笔记本、手机、耳机供电。折叠插脚设计，出差收纳不刮包。',
    sortOrder: 10,
    specGroups: [
      {
        name: '颜色',
        required: true,
        autoSelect: false,
        options: [opt('深空灰', 0, '#3a3f4b'), opt('冰川白', 0, '#f2f4f7')],
      },
      {
        name: '套装',
        required: true,
        autoSelect: false,
        options: [opt('单头', 0), opt('头 + 1.5m 编织线', 29)],
      },
    ],
  },
  {
    _id: 'product-100w-braided-cable',
    slug: '100w-braided-cable',
    name: '100W 编织快充数据线',
    categorySlug: 'cables',
    price: 39,
    image: 'p2.svg',
    gallery: [],
    promoTag: '满¥120减¥18',
    description:
      '尼龙编织外被，弯折寿命 30000 次；内置 E-Marker 芯片，支持 100W 双向快充与 480Mbps 传输。',
    sortOrder: 20,
    specGroups: [
      {
        name: '长度',
        required: true,
        autoSelect: false,
        options: [opt('1m', 0), opt('2m', 10), opt('3m', 20)],
      },
      {
        name: '接口',
        required: true,
        autoSelect: false,
        options: [opt('C 转 C', 0), opt('C 转 Lightning', 15)],
      },
    ],
  },
  {
    _id: 'product-magsafe-powerbank',
    slug: 'magsafe-powerbank-10000',
    name: '磁吸无线充电宝 10000mAh',
    categorySlug: 'charging',
    price: 159,
    image: 'p3.svg',
    gallery: [],
    promoTag: '满¥299减¥50',
    description: '强磁吸附不挡镜头，15W 无线 + 22.5W 有线双输出，折叠支架可横竖屏使用。',
    sortOrder: 30,
    specGroups: [
      {
        name: '颜色',
        required: true,
        autoSelect: false,
        options: [
          opt('深空灰', 0, '#3a3f4b'),
          opt('冰川白', 0, '#f2f4f7'),
          opt('雾霾蓝', 0, '#8fa8c8'),
        ],
      },
      {
        name: '容量',
        required: true,
        autoSelect: false,
        options: [opt('10000mAh', 0), opt('20000mAh', 60)],
      },
    ],
  },
  {
    _id: 'product-anc-earbuds-pro',
    slug: 'anc-earbuds-pro',
    name: '主动降噪蓝牙耳机 Pro',
    categorySlug: 'audio',
    price: 199,
    image: 'p4.svg',
    gallery: [],
    promoTag: '满¥299减¥50',
    description: '42dB 深度降噪，双设备无缝切换，单次续航 8 小时，配合充电盒可达 32 小时。',
    sortOrder: 40,
    specGroups: [
      {
        name: '颜色',
        required: true,
        autoSelect: false,
        options: [opt('曜石黑', 0, '#1f232b'), opt('云雾白', 0, '#eef0f3')],
      },
      {
        name: '版本',
        required: true,
        autoSelect: false,
        options: [opt('标准版', 0), opt('无线充版', 40)],
      },
    ],
  },
  {
    _id: 'product-foldable-phone-stand',
    slug: 'foldable-phone-stand',
    name: '铝合金折叠手机支架',
    categorySlug: 'stands',
    price: 59,
    image: 'p5.svg',
    gallery: [],
    promoTag: '满¥120减¥18',
    description: '航空铝一体成型，可折叠至 1.2cm 厚，支持 360° 旋转与多角度悬停。',
    sortOrder: 50,
    specGroups: [
      {
        name: '颜色',
        required: true,
        autoSelect: false,
        options: [opt('银灰', 0, '#b8bec8'), opt('深空灰', 0, '#3a3f4b')],
      },
      {
        name: '款式',
        required: true,
        autoSelect: false,
        options: [opt('桌面款', 0), opt('落地款', 80)],
      },
    ],
  },
  {
    _id: 'product-type-c-hub-7in1',
    slug: 'type-c-hub-7in1',
    name: '七合一 Type-C 扩展坞',
    categorySlug: 'hubs',
    price: 169,
    image: 'p6.svg',
    gallery: [],
    promoTag: '满¥299减¥50',
    description: 'HDMI 4K60 + PD 100W + 3×USB-A + SD/TF，一根线把笔记本变工作站。',
    sortOrder: 60,
    specGroups: [
      {
        name: '款式',
        required: true,
        autoSelect: false,
        options: [opt('七合一', 0), opt('十一合一', 70)],
      },
      {
        name: '颜色',
        required: true,
        autoSelect: false,
        options: [opt('深空灰', 0, '#3a3f4b'), opt('银色', 0, '#cfd4dc')],
      },
    ],
  },
  {
    _id: 'product-magsafe-shockproof-case',
    slug: 'magsafe-shockproof-case',
    name: '磁吸防摔保护壳',
    categorySlug: 'cases',
    price: 49,
    image: 'p7.svg',
    gallery: [],
    promoTag: '',
    description: '四角气囊缓震，1.8 米跌落测试通过；内置磁吸环，兼容磁吸充电与卡包。',
    sortOrder: 70,
    specGroups: [
      {
        name: '颜色',
        required: true,
        autoSelect: false,
        options: [
          opt('透明', 0, '#e6ebf2'),
          opt('黑色', 0, '#1f232b'),
          opt('蓝色', 0, '#4f7cf7'),
          opt('绿色', 0, '#3aa76d'),
        ],
      },
      {
        name: '机型',
        required: true,
        autoSelect: false,
        options: IPHONE_MODELS.map((model) => opt(model, 0)),
      },
    ],
  },
  {
    _id: 'product-tempered-glass-2pack',
    slug: 'tempered-glass-2pack',
    name: '全屏钢化膜 2 片装',
    categorySlug: 'cases',
    price: 29,
    image: 'p8.svg',
    gallery: [],
    promoTag: '',
    description: '9H 硬度，疏油层抗指纹，附贴膜神器，新手也能一次贴好。',
    sortOrder: 80,
    specGroups: [
      {
        name: '机型',
        required: true,
        autoSelect: false,
        options: IPHONE_MODELS.map((model) => opt(model, 0)),
      },
      {
        name: '数量',
        required: true,
        autoSelect: false,
        options: [opt('2 片装', 0), opt('4 片装', 20)],
      },
    ],
  },
  {
    _id: 'product-mech-keyboard-87',
    slug: 'mech-keyboard-87',
    name: '87 键机械键盘',
    categorySlug: 'input',
    price: 299,
    image: 'p9.svg',
    gallery: [],
    promoTag: '满¥299减¥50',
    description: 'Gasket 结构 + 全键热插拔，支持蓝牙 5.2 / 2.4G / 有线三模，4000mAh 电池。',
    sortOrder: 90,
    specGroups: [
      {
        name: '轴体',
        required: true,
        autoSelect: false,
        options: [opt('红轴（线性）', 0), opt('茶轴（段落）', 0), opt('青轴（清脆）', 0)],
      },
      {
        name: '颜色',
        required: true,
        autoSelect: false,
        options: [opt('白色', 0, '#f2f4f7'), opt('黑色', 0, '#1f232b')],
      },
      {
        name: '背光',
        required: true,
        autoSelect: false,
        options: [opt('无光', 0), opt('RGB', 30)],
      },
    ],
  },
  {
    _id: 'product-ergo-wireless-mouse',
    slug: 'ergo-wireless-mouse',
    name: '人体工学无线鼠标',
    categorySlug: 'input',
    price: 129,
    image: 'p10.svg',
    gallery: [],
    promoTag: '满¥120减¥18',
    description: '静音微动，2400DPI 四档可调，拇指侧键支持前进后退。',
    sortOrder: 100,
    specGroups: [
      {
        name: '颜色',
        required: true,
        autoSelect: false,
        options: [opt('黑色', 0, '#1f232b'), opt('白色', 0, '#f2f4f7')],
      },
      {
        name: '连接方式',
        required: true,
        autoSelect: false,
        options: [opt('2.4G 接收器', 0), opt('蓝牙 + 2.4G 双模', 20)],
      },
    ],
  },
  {
    _id: 'product-car-magsafe-mount',
    slug: 'car-magsafe-mount',
    name: '车载磁吸快充支架',
    categorySlug: 'stands',
    price: 79,
    image: 'p11.svg',
    gallery: [],
    promoTag: '',
    description: '15W 无线快充，环形强磁 + 双重锁扣，急刹不脱落。',
    sortOrder: 110,
    specGroups: [
      {
        name: '款式',
        required: true,
        autoSelect: false,
        options: [opt('出风口款', 0), opt('吸盘款', 20)],
      },
      {
        name: '颜色',
        required: true,
        autoSelect: false,
        options: [opt('黑色', 0, '#1f232b')],
      },
    ],
  },
  {
    _id: 'product-mini-30w-charger',
    slug: 'mini-30w-charger',
    name: '30W 迷你充电头',
    categorySlug: 'charging',
    price: 59,
    image: 'p12.svg',
    gallery: [],
    promoTag: '满¥120减¥18',
    description: '口红大小，30W PD 快充，可给手机、平板、轻薄本应急供电。',
    sortOrder: 120,
    // 单规格「随机」示例：autoSelect 让页面进来就自动选中
    specGroups: [
      {
        name: '颜色',
        required: true,
        autoSelect: true,
        options: [opt('随机（白/灰随机发）', 0)],
      },
    ],
  },
  {
    _id: 'product-desktop-charging-station',
    slug: 'desktop-charging-station-120w',
    name: '120W 四口桌面充电站',
    categorySlug: 'charging',
    price: 259,
    image: 'p13.svg',
    gallery: [],
    promoTag: '满¥299减¥50',
    description: '3C1A 四口智能分配，单口最高 100W，桌面线材一根搞定。',
    sortOrder: 130,
    specGroups: [
      {
        name: '颜色',
        required: true,
        autoSelect: false,
        options: [opt('深空灰', 0, '#3a3f4b'), opt('白色', 0, '#f2f4f7')],
      },
      {
        name: '套装',
        required: true,
        autoSelect: false,
        options: [opt('标配', 0), opt('含 100W C 口线', 39)],
      },
    ],
  },
]

export const siteSettings = {
  siteTitle: '雾秀数码 · 3C 配件直营',
  tagline: '充电、数据线、支架、扩展坞——把桌面和随身装备配齐',
  announcement: [
    '全场满 ¥120 减 ¥18，满 ¥299 减 ¥50',
    '订单满 ¥99 免运费，默认顺丰 / 中通发出',
    '订单查询：输入手机号后六位即可查看进度',
  ],
  announcementInterval: 4500,
  paymentAccountName: '雾秀数码（企业收款码）',
  paymentNotice:
    '请按页面显示的「应付金额」扫码付款，并在备注中填写订单号；付款完成后上传付款详情截图，客服核对到账后更新订单状态。',
  customerServiceText: '在线客服',
  customerServiceUrl: 'https://work.weixin.qq.com/',
  customerServiceHours: '周一至周日 9:00–22:00',
  promoRules: [
    { label: '满¥120减¥18', threshold: 120, discount: 18 },
    { label: '满¥299减¥50', threshold: 299, discount: 50 },
  ],
  shippingFee: 12,
  freeShippingThreshold: 99,
  shippingPolicy:
    '订单确认后 24 小时内发货（节假日顺延）。默认使用顺丰或中通快递，订单金额满 ¥99 免运费，未满收取 ¥12 运费。港澳台及偏远地区暂不支持配送。',
  returnPolicy:
    '签收后 7 天内，商品未拆封、不影响二次销售可申请无理由退货；质量问题 15 天内免费换新，运费由我们承担。定制类商品（如指定刻字）不支持无理由退货。',
  copyright: '© 2026 雾秀数码科技有限公司 保留所有权利',
  icp: '',
}

export const homepage = {
  heroBanners: [
    {
      image: 'banner-1.svg',
      title: '氮化镓快充专场',
      subtitle: '65W 三口同充，出差一颗搞定',
      ctaText: '立即选购',
      ctaLink: '/?category=charging',
    },
    {
      image: 'banner-2.svg',
      title: '桌面整理计划',
      subtitle: '扩展坞 + 支架 + 充电站，一根线清爽桌面',
      ctaText: '看看桌面套装',
      ctaLink: '/?category=hubs',
    },
    {
      image: 'banner-3.svg',
      title: '新机防护组合',
      subtitle: '防摔壳 + 钢化膜，两件立减',
      ctaText: '去挑配件',
      ctaLink: '/?category=cases',
    },
  ],
  sellingPoints: [
    { icon: 'shield', title: '正品保障', desc: '全系配件官方渠道采购，支持序列号验真' },
    { icon: 'truck', title: '满 ¥99 免运费', desc: '24 小时内发货，顺丰 / 中通可选' },
    { icon: 'refresh', title: '7 天无理由退货', desc: '质量问题 15 天免费换新，运费我们出' },
    { icon: 'headset', title: '在线客服', desc: '周一至周日 9:00–22:00，售前售后随时问' },
  ],
  reviews: [
    {
      author: '林**',
      content: '65W 充电头确实小巧，三口同时充笔记本和手机也不烫，折叠插脚放包里很省地方。',
      rating: 5,
      productName: '氮化镓 65W 三口快充头',
    },
    {
      author: '陈**',
      content: '磁吸充电宝吸得很稳，边充边拍照不挡镜头，10000mAh 通勤两天够用。',
      rating: 5,
      productName: '磁吸无线充电宝 10000mAh',
    },
    {
      author: '王**',
      content: '七合一扩展坞接 4K 显示器没问题，PD 供电也够，笔记本只插一根线就行。',
      rating: 4,
      productName: '七合一 Type-C 扩展坞',
    },
  ],
}
