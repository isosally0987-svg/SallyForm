import type {
  CategoryVM,
  HomepageVM,
  ProductVM,
  SiteSettingsVM,
} from './types'

/**
 * 演示数据：仅在未配置 Sanity（NEXT_PUBLIC_SANITY_PROJECT_ID 为空）时使用，
 * 目的是让项目 clone 下来就能跑通「浏览 → 选规格 → 加购 → 结算」全流程。
 * 配置好 Sanity 后，这些数据不再参与渲染。
 */

export const MOCK_CATEGORIES: CategoryVM[] = [
  { id: 'c-charging', title: '充电配件', slug: 'charging' },
  { id: 'c-cables', title: '数据线', slug: 'cables' },
  { id: 'c-audio', title: '音频耳机', slug: 'audio' },
  { id: 'c-stands', title: '手机支架', slug: 'stands' },
  { id: 'c-hubs', title: '扩展坞', slug: 'hubs' },
  { id: 'c-cases', title: '保护壳膜', slug: 'cases' },
  { id: 'c-input', title: '键鼠外设', slug: 'input' },
]

export const MOCK_PRODUCTS: ProductVM[] = [
  {
    id: 'p1',
    slug: 'gan-65w-charger',
    name: '氮化镓 65W 三口快充头',
    categorySlug: 'charging',
    categoryTitle: '充电配件',
    price: 99,
    mainImageUrl: '/mock/p1.svg',
    galleryUrls: ['/mock/p1.svg', '/mock/p1-b.svg'],
    promoTag: '满¥120减¥18',
    description:
      '2C1A 三口同充，单口最高 65W，可同时给笔记本、手机、耳机供电。折叠插脚设计，出差收纳不刮包。',
    inStock: true,
    specGroups: [
      {
        name: '颜色',
        required: true,
        options: [
          { label: '深空灰', colorHex: '#3a3f4b' },
          { label: '冰川白', colorHex: '#f2f4f7' },
        ],
      },
      {
        name: '套装',
        required: true,
        options: [
          { label: '单头', priceDelta: 0 },
          { label: '头 + 1.5m 编织线', priceDelta: 29 },
        ],
      },
    ],
  },
  {
    id: 'p2',
    slug: '100w-braided-cable',
    name: '100W 编织快充数据线',
    categorySlug: 'cables',
    categoryTitle: '数据线',
    price: 39,
    mainImageUrl: '/mock/p2.svg',
    galleryUrls: ['/mock/p2.svg'],
    promoTag: '满¥120减¥18',
    description: '尼龙编织外被，弯折寿命 30000 次；内置 E-Marker 芯片，支持 100W 双向快充与 480Mbps 传输。',
    inStock: true,
    specGroups: [
      {
        name: '长度',
        required: true,
        options: [
          { label: '1m', priceDelta: 0 },
          { label: '2m', priceDelta: 10 },
          { label: '3m', priceDelta: 20 },
        ],
      },
      {
        name: '接口',
        required: true,
        options: [
          { label: 'C 转 C', priceDelta: 0 },
          { label: 'C 转 Lightning', priceDelta: 15 },
        ],
      },
    ],
  },
  {
    id: 'p3',
    slug: 'magsafe-powerbank-10000',
    name: '磁吸无线充电宝 10000mAh',
    categorySlug: 'charging',
    categoryTitle: '充电配件',
    price: 159,
    mainImageUrl: '/mock/p3.svg',
    galleryUrls: ['/mock/p3.svg'],
    promoTag: '满¥299减¥50',
    description: '强磁吸附不挡镜头，15W 无线 + 22.5W 有线双输出，折叠支架可横竖屏使用。',
    inStock: true,
    specGroups: [
      {
        name: '颜色',
        required: true,
        options: [
          { label: '深空灰', colorHex: '#3a3f4b' },
          { label: '冰川白', colorHex: '#f2f4f7' },
          { label: '雾霾蓝', colorHex: '#8fa8c8' },
        ],
      },
      {
        name: '容量',
        required: true,
        options: [
          { label: '10000mAh', priceDelta: 0 },
          { label: '20000mAh', priceDelta: 60 },
        ],
      },
    ],
  },
  {
    id: 'p4',
    slug: 'anc-earbuds-pro',
    name: '主动降噪蓝牙耳机 Pro',
    categorySlug: 'audio',
    categoryTitle: '音频耳机',
    price: 199,
    mainImageUrl: '/mock/p4.svg',
    galleryUrls: ['/mock/p4.svg'],
    promoTag: '满¥299减¥50',
    description: '42dB 深度降噪，双设备无缝切换，单次续航 8 小时，配合充电盒可达 32 小时。',
    inStock: true,
    specGroups: [
      {
        name: '颜色',
        required: true,
        options: [
          { label: '曜石黑', colorHex: '#1f232b' },
          { label: '云雾白', colorHex: '#eef0f3' },
        ],
      },
      {
        name: '版本',
        required: true,
        options: [
          { label: '标准版', priceDelta: 0 },
          { label: '无线充版', priceDelta: 40 },
        ],
      },
    ],
  },
  {
    id: 'p5',
    slug: 'foldable-phone-stand',
    name: '铝合金折叠手机支架',
    categorySlug: 'stands',
    categoryTitle: '手机支架',
    price: 59,
    mainImageUrl: '/mock/p5.svg',
    galleryUrls: ['/mock/p5.svg'],
    promoTag: '满¥120减¥18',
    description: '航空铝一体成型，可折叠至 1.2cm 厚，支持 360° 旋转与多角度悬停。',
    inStock: true,
    specGroups: [
      {
        name: '颜色',
        required: true,
        options: [
          { label: '银灰', colorHex: '#b8bec8' },
          { label: '深空灰', colorHex: '#3a3f4b' },
        ],
      },
      {
        name: '款式',
        required: true,
        options: [
          { label: '桌面款', priceDelta: 0 },
          { label: '落地款', priceDelta: 80 },
        ],
      },
    ],
  },
  {
    id: 'p6',
    slug: 'type-c-hub-7in1',
    name: '七合一 Type-C 扩展坞',
    categorySlug: 'hubs',
    categoryTitle: '扩展坞',
    price: 169,
    mainImageUrl: '/mock/p6.svg',
    galleryUrls: ['/mock/p6.svg'],
    promoTag: '满¥299减¥50',
    description: 'HDMI 4K60 + PD 100W + 3×USB-A + SD/TF，一根线把笔记本变工作站。',
    inStock: true,
    specGroups: [
      {
        name: '款式',
        required: true,
        options: [
          { label: '七合一', priceDelta: 0 },
          { label: '十一合一', priceDelta: 70 },
        ],
      },
      {
        name: '颜色',
        required: true,
        options: [
          { label: '深空灰', colorHex: '#3a3f4b' },
          { label: '银色', colorHex: '#cfd4dc' },
        ],
      },
    ],
  },
  {
    id: 'p7',
    slug: 'magsafe-shockproof-case',
    name: '磁吸防摔保护壳',
    categorySlug: 'cases',
    categoryTitle: '保护壳膜',
    price: 49,
    mainImageUrl: '/mock/p7.svg',
    galleryUrls: ['/mock/p7.svg'],
    description: '四角气囊缓震，1.8 米跌落测试通过；内置磁吸环，兼容磁吸充电与卡包。',
    inStock: true,
    specGroups: [
      {
        name: '颜色',
        required: true,
        options: [
          { label: '透明', colorHex: '#e6ebf2' },
          { label: '黑色', colorHex: '#1f232b' },
          { label: '蓝色', colorHex: '#4f7cf7' },
          { label: '绿色', colorHex: '#3aa76d' },
        ],
      },
      {
        name: '机型',
        required: true,
        options: [
          { label: 'iPhone 16 Pro' },
          { label: 'iPhone 16 Pro Max' },
          { label: 'iPhone 16' },
          { label: 'iPhone 15 Pro' },
          { label: 'iPhone 15 Pro Max' },
          { label: 'iPhone 15' },
          { label: 'iPhone 14 Pro' },
          { label: 'iPhone 14' },
          { label: 'iPhone 13' },
          { label: '华为 Mate 60 Pro' },
          { label: '小米 15 Pro' },
        ],
      },
    ],
  },
  {
    id: 'p8',
    slug: 'tempered-glass-2pack',
    name: '全屏钢化膜 2 片装',
    categorySlug: 'cases',
    categoryTitle: '保护壳膜',
    price: 29,
    mainImageUrl: '/mock/p8.svg',
    galleryUrls: ['/mock/p8.svg'],
    description: '9H 硬度，疏油层抗指纹，附贴膜神器，新手也能一次贴好。',
    inStock: true,
    specGroups: [
      {
        name: '机型',
        required: true,
        options: [
          { label: 'iPhone 16 Pro' },
          { label: 'iPhone 16 Pro Max' },
          { label: 'iPhone 16' },
          { label: 'iPhone 15 Pro' },
          { label: 'iPhone 15 Pro Max' },
          { label: 'iPhone 15' },
          { label: 'iPhone 14 Pro' },
          { label: 'iPhone 14' },
          { label: 'iPhone 13' },
          { label: '华为 Mate 60 Pro' },
          { label: '小米 15 Pro' },
        ],
      },
      {
        name: '数量',
        required: true,
        options: [
          { label: '2 片装', priceDelta: 0 },
          { label: '4 片装', priceDelta: 20 },
        ],
      },
    ],
  },
  {
    id: 'p9',
    slug: 'mech-keyboard-87',
    name: '87 键机械键盘',
    categorySlug: 'input',
    categoryTitle: '键鼠外设',
    price: 299,
    mainImageUrl: '/mock/p9.svg',
    galleryUrls: ['/mock/p9.svg'],
    promoTag: '满¥299减¥50',
    description: 'Gasket 结构 + 全键热插拔，支持蓝牙 5.2 / 2.4G / 有线三模，4000mAh 电池。',
    inStock: true,
    specGroups: [
      {
        name: '轴体',
        required: true,
        options: [
          { label: '红轴（线性）', priceDelta: 0 },
          { label: '茶轴（段落）', priceDelta: 0 },
          { label: '青轴（清脆）', priceDelta: 0 },
        ],
      },
      {
        name: '颜色',
        required: true,
        options: [
          { label: '白色', colorHex: '#f2f4f7' },
          { label: '黑色', colorHex: '#1f232b' },
        ],
      },
      {
        name: '背光',
        required: true,
        options: [
          { label: '无光', priceDelta: 0 },
          { label: 'RGB', priceDelta: 30 },
        ],
      },
    ],
  },
  {
    id: 'p10',
    slug: 'ergo-wireless-mouse',
    name: '人体工学无线鼠标',
    categorySlug: 'input',
    categoryTitle: '键鼠外设',
    price: 129,
    mainImageUrl: '/mock/p10.svg',
    galleryUrls: ['/mock/p10.svg'],
    promoTag: '满¥120减¥18',
    description: '静音微动，2400DPI 四档可调，拇指侧键支持前进后退。',
    inStock: true,
    specGroups: [
      {
        name: '颜色',
        required: true,
        options: [
          { label: '黑色', colorHex: '#1f232b' },
          { label: '白色', colorHex: '#f2f4f7' },
        ],
      },
      {
        name: '连接方式',
        required: true,
        options: [
          { label: '2.4G 接收器', priceDelta: 0 },
          { label: '蓝牙 + 2.4G 双模', priceDelta: 20 },
        ],
      },
    ],
  },
  {
    id: 'p11',
    slug: 'car-magsafe-mount',
    name: '车载磁吸快充支架',
    categorySlug: 'stands',
    categoryTitle: '手机支架',
    price: 79,
    mainImageUrl: '/mock/p11.svg',
    galleryUrls: ['/mock/p11.svg'],
    description: '15W 无线快充，环形强磁 + 双重锁扣，急刹不脱落。',
    inStock: true,
    specGroups: [
      {
        name: '款式',
        required: true,
        options: [
          { label: '出风口款', priceDelta: 0 },
          { label: '吸盘款', priceDelta: 20 },
        ],
      },
      {
        name: '颜色',
        required: true,
        options: [{ label: '黑色', colorHex: '#1f232b' }],
      },
    ],
  },
  {
    id: 'p12',
    slug: 'mini-30w-charger',
    name: '30W 迷你充电头',
    categorySlug: 'charging',
    categoryTitle: '充电配件',
    price: 59,
    mainImageUrl: '/mock/p12.svg',
    galleryUrls: ['/mock/p12.svg'],
    promoTag: '满¥120减¥18',
    description: '口红大小，30W PD 快充，可给手机、平板、轻薄本应急供电。',
    inStock: true,
    // 单规格「随机」示例：autoSelect 让页面进来就自动选中，无需用户点选
    specGroups: [
      {
        name: '颜色',
        required: true,
        autoSelect: true,
        options: [{ label: '随机（白/灰随机发）', priceDelta: 0 }],
      },
    ],
  },
  {
    id: 'p13',
    slug: 'desktop-charging-station-120w',
    name: '120W 四口桌面充电站',
    categorySlug: 'charging',
    categoryTitle: '充电配件',
    price: 259,
    mainImageUrl: '/mock/p13.svg',
    galleryUrls: ['/mock/p13.svg'],
    promoTag: '满¥299减¥50',
    description: '3C1A 四口智能分配，单口最高 100W，桌面线材一根搞定。',
    inStock: true,
    specGroups: [
      {
        name: '颜色',
        required: true,
        options: [
          { label: '深空灰', colorHex: '#3a3f4b' },
          { label: '白色', colorHex: '#f2f4f7' },
        ],
      },
      {
        name: '套装',
        required: true,
        options: [
          { label: '标配', priceDelta: 0 },
          { label: '含 100W C 口线', priceDelta: 39 },
        ],
      },
    ],
  },
]

export const MOCK_SITE_SETTINGS: SiteSettingsVM = {
  siteTitle: '雾秀数码 · 3C 配件直营',
  tagline: '充电、数据线、支架、扩展坞——把桌面和随身装备配齐',
  logoUrl: '/logo.png',
  announcement: [
    '全场满 ¥120 减 ¥18，满 ¥299 减 ¥50',
    '订单满 ¥99 免运费，默认顺丰 / 中通发出',
    '订单查询：输入手机号后六位即可查看进度',
  ],
  announcementInterval: 4500,
  paymentQrUrl: '/mock/payment-qr.svg',
  paymentAccountName: '雾秀数码（企业收款码）',
  paymentNotice:
    '请按页面显示的「应付金额」扫码付款，并在备注中填写订单号；付款完成后上传付款详情截图，客服核对到账后更新订单状态。',
  customerServiceText: '在线客服',
  customerServiceUrl: '',
  customerServiceHours: '周一至周日 9:00–22:00',
  wechatQrUrl: '',
  wechatId: '',
  customerServiceNote: '',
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

export const MOCK_HOMEPAGE: HomepageVM = {
  heroBanners: [
    {
      imageUrl: '/mock/banner-1.svg',
      title: '氮化镓快充专场',
      subtitle: '65W 三口同充，出差一颗搞定',
      ctaText: '立即选购',
      ctaLink: '/?category=charging',
    },
    {
      imageUrl: '/mock/banner-2.svg',
      title: '桌面整理计划',
      subtitle: '扩展坞 + 支架 + 充电站，一根线清爽桌面',
      ctaText: '看看桌面套装',
      ctaLink: '/?category=hubs',
    },
    {
      imageUrl: '/mock/banner-3.svg',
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
