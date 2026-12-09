# 3C 数码配件独立站（Sanity + Supabase + Vercel）

零成本技术栈：

| 职责 | 服务 | 免费额度内能做什么 |
| --- | --- | --- |
| 内容后台（商品 / 规格 / 全局设置 / 首页） | Sanity | 免费版足够中小站点 |
| 订单数据 + 付款截图存储 | Supabase | 500MB 数据库 + 1GB 存储 |
| 前台托管 | Vercel | Hobby 版免费 |

---

## 1. 目录结构

```
shop-3c/
├── src/
│   ├── app/
│   │   ├── page.tsx                首页：Banner / 卖点 / 分类+搜索 / 商品网格+分页 / 评价
│   │   ├── products/[slug]/        商品详情：图集 + 多维规格点选 + 加购
│   │   ├── checkout/               结算：收货信息 + 订单号 + 收款码 + 上传截图
│   │   ├── orders/                 订单查询：手机号后六位（可叠加订单号）
│   │   └── api/orders/             下单 / 查单 / 截图上传（全部服务端）
│   ├── components/                 规格选择器、购物车抽屉、结算表单等
│   └── lib/
│       ├── types.ts                前端统一视图模型
│       ├── data.ts                 数据访问层（Sanity，失败回退演示数据）
│       ├── queries.ts              全部 GROQ 查询
│       ├── pricing.ts              金额、满减、订单号生成
│       ├── order-verify.ts         服务端重算金额（不信任客户端价格）
│       ├── cart-context.tsx        购物车（localStorage 持久化）
│       └── upload.ts               截图上传（经 /api/orders/proof 中转，带真实进度）
├── studio/                         Sanity Studio（独立部署，不进 Vercel 产物）
│   └── schemaTypes/                全局设置 / 首页 / 分类 / 商品 四套 schema
├── supabase/migrations/            订单表 + Storage 策略 SQL
├── scripts/gen-mock-images.mjs     生成演示占位图
└── public/                         Logo 与演示图片
```

---

## 2. 本地跑起来（演示模式）

```bash
npm install
npm run dev        # http://localhost:3000
```

未配置任何环境变量时自动进入**演示模式**：商品、分类、公告、收款码全部来自 `src/lib/mock-data.ts`，
下单走模拟流程（不会真实入库）。用来快速体验「浏览 → 选规格 → 加购 → 结算 → 查单」全链路。

---

## 3. 接入真实服务（三步）

### 第 1 步：Sanity 内容后台

1. 到 <https://www.sanity.io/manage> 创建项目，记下 **Project ID**，Dataset 用 `production`。
2. 初始化并部署 Studio：

```bash
cd studio
cp .env.example .env        # 填入 SANITY_STUDIO_PROJECT_ID
npm install
npm run dev                 # 本地录入内容
npm run deploy              # 部署到 xxx.sanity.studio（免费）
```

3. 在 Studio 里创建内容（见第 4 节），或者用脚本一次性灌入初始内容：

```bash
# 在 .env.local 里额外加一行 SANITY_WRITE_TOKEN
# （sanity.io/manage → API → Tokens，勾选 Editor）
npm run seed:sanity
```

> 部署 Studio（`npm run deploy:studio`）需要 token 额外勾选 **Deploy Studio (Token only)**，
> 只有 Editor 会报 `missing required grant sanity.project.deployStudio`。
> 新版 token 权限是细粒度勾选项，没有 Administrator。

`seed:sanity` 会创建 7 个分类、13 个商品（含规格组）、全局设置和首页模块，脚本可重复执行不会产生重复数据。
**注意**：脚本写入的「企业收款码」是占位图，上线前必须到 Studio 换成真实收款码。

4. 回到主项目，复制 `.env.example` 为 `.env.local`，填入：

```
NEXT_PUBLIC_SANITY_PROJECT_ID=你的项目ID
NEXT_PUBLIC_SANITY_DATASET=production
```

> Sanity 免费版默认数据集是公开可读的，前台直接用 CDN 只读拉取，不需要 token。
> 如果你把数据集设成了私有，需要在 `src/lib/sanity.ts` 里加 `token`（只能加**只读** token）。

### 第 2 步：Supabase 订单与截图

1. 到 <https://supabase.com> 新建项目。
2. Dashboard → **SQL Editor** → 粘贴并执行
   `supabase/migrations/20261209000001_init_orders.sql`
   （会建好 `orders` 表、索引、RLS 策略和 `payment-proofs` 私有存储桶）。
3. Dashboard → **Project Settings → API**，复制：

```
NEXT_PUBLIC_SUPABASE_URL=https://xxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=sb_publishable_...（Publishable key）
SUPABASE_SERVICE_ROLE_KEY=sb_secret_...（Secret key，仅服务端）
```

> ⚠️ `SUPABASE_SERVICE_ROLE_KEY` 绝不能加 `NEXT_PUBLIC_` 前缀、绝不能提交到仓库。
> 它只被 `src/app/api/**` 里的服务端代码使用。

**关于新版密钥**：2025 年起新建的 Supabase 项目默认启用新版 API 密钥
（`sb_publishable_` / `sb_secret_`，不是 JWT）。旧版 `anon` / `service_role`（`eyJ...`）将于 2027 年初退役，
在 **View legacy API keys** 里可以看到。两种格式本项目都支持，变量名不用改。

**新版项目必看的两个坑**（迁移脚本里已经处理，这里解释原因）：

1. **建表不再自动授权**。Postgres 先评估表级 GRANT，再应用 RLS；新版项目不会自动给
   `service_role` 授表权限，缺了会报 `42501 permission denied for table orders`。
   迁移脚本里已显式 `grant select, insert, update, delete on public.orders to service_role;`
2. **不要试图让浏览器直传 Storage**。新版密钥体系下 anon 直传会被 RLS 拒绝
   （`new row violates row-level security policy`），加 `grant insert`、把策略改成 `to public` 都无效。
   所以本项目**截图走服务端中转**：浏览器 → `/api/orders/proof` → 服务端用 secret key 写入 Storage。
   好处是桶可以对匿名完全关闭，前端碰不到存储。

### 第 3 步：Vercel 部署

```bash
git init && git add . && git commit -m "init: 3C 独立站骨架"
# 推到 GitHub 后，在 Vercel 导入仓库
```

Vercel → 项目 → **Settings → Environment Variables**，把上面 6 个变量全部填上（Production + Preview），
然后 **Redeploy**。

```
NEXT_PUBLIC_SANITY_PROJECT_ID
NEXT_PUBLIC_SANITY_DATASET
NEXT_PUBLIC_SANITY_API_VERSION      # 可选，默认 2024-10-01
NEXT_PUBLIC_SUPABASE_URL
NEXT_PUBLIC_SUPABASE_ANON_KEY
SUPABASE_SERVICE_ROLE_KEY
```

> **不要**把 `SANITY_WRITE_TOKEN` 配到 Vercel——它只用于本地跑 seed / 部署 Studio，
> 线上运行时完全不需要，配置上去等于多一个泄露面。
> `NEXT_PUBLIC_` 变量是**构建时注入**的，所以配完必须 Redeploy 才生效。

部署后自检清单：

- [ ] 首页能拉到 Sanity 的真实商品（不是演示数据）
- [ ] 结算页收款码是你在后台传的企业收款码
- [ ] 提交一笔测试订单，Supabase `orders` 表出现记录、Storage `payment-proofs/orders/` 出现截图
- [ ] 用测试订单的手机号后六位能在 `/orders` 查到订单
- [ ] 在 Supabase 把 `status` 改成 `confirmed`，刷新查单页显示「已确认」

---

## 4. 内容录入指南

| 模块 | 在 Studio 的位置 | 说明 |
| --- | --- | --- |
| 网站全局设置 | 侧栏「网站全局设置」 | Logo、标题、公告栏、**企业收款码**、满减规则、运费、配送/退换货政策、版权 |
| 首页模块 | 侧栏「首页模块」 | Banner 轮播图、卖点介绍、买家评价 |
| 商品分类 | 侧栏「商品分类」 | 名称 + URL 标识 + 排序权重 |
| 商品库 | 侧栏「商品库」 | 名称、分类、价格、主图、详情图、促销标签、**规格组** |

### 规格怎么配（关键）

规格是「规格组数组」，不是写死字段，所以三种形态走同一套代码：

| 场景 | 配法 |
| --- | --- |
| 单规格（如只有颜色） | 建 1 个规格组「颜色」 |
| 双规格（如颜色 + 套装） | 建 2 个规格组 |
| 随机款 | 建 1 个规格组，勾选「进页面自动选中第一个选项」，选项写「随机」 |

每个选项可单独设置：**加价**（如 2m 数据线 +¥10）、**色板值**（按钮里显示色点）、**缺货**（置灰不可选）。
以后上新几十个新选项，只需要在后台给对应规格组加词条，**前端不用改代码**。

选项超过 8 个时，前端会自动折叠并显示「展开全部」，避免移动端被按钮挤爆。

### 满减怎么配

在「网站全局设置 → 满减规则」里加档位，例如 `满¥120减¥18`、`满¥299减¥50`。
购物车自动取「已达标且减免最多」的一档，并在抽屉里提示「再买 ¥X 可享 …」。
商品卡片上的红色促销标签（`promoTag`）只是展示文案，不参与计算。

---

## 5. 日常订单处理

1. Supabase → **Table Editor → orders**，按 `created_at` 倒序看新订单。
2. 复制 `payment_proof_path`，到 **Storage → payment-proofs → orders** 打开截图，核对到账。
3. 核对无误后把 `status` 从 `pending_verify` 改成 `confirmed`；发货后改成 `shipped`；
   完结改成 `completed`；取消改成 `cancelled`。
4. 用户在 `/orders` 输入手机号后六位即可看到最新状态。

状态取值：`pending_verify` 待核对 → `confirmed` 已确认 → `shipped` 已发货 → `completed` 已完成 / `cancelled` 已取消。

---

## 6. 安全设计要点

- **订单表对前端完全不可读**：RLS 开启且不给 anon 任何策略，只能通过服务端接口（service_role）读写。
- **金额服务端重算**：客户端传来的价格一律不信，`order-verify.ts` 按 Sanity 的基础价 + 规格加价重新计算，
  同时校验规格是否真实存在、必选规格是否选齐、商品是否缺货。
- **防重复下单**：订单号在客户端按「购物车内容」生成并缓存，数据库 `order_no` 唯一约束兜底；
  重复提交只会返回已有订单，不会产生第二条记录。上传/提交中按钮禁用并显示进度。
- **截图存储私有且对匿名关闭**：桶 `private`，**没有任何 anon 策略**。截图由
  `/api/orders/proof` 在服务端二次校验（类型 / 2MB 上限 / 订单号格式）后用 secret key 写入，
  并限流 20 次/分钟/IP；读取只由服务端签发 1 小时临时链接。
  浏览器完全碰不到存储桶——publishable key 是公开信息，让它直连存储等于开放写入。
- **查单脱敏**：姓名、手机号、地址全部脱敏后返回，并带简单限流（20 次/分钟/IP）。
- **规格路径校验**：下单接口校验截图路径必须属于当前订单号，防止注入任意外链。

> 限流器是单实例内存实现，只能防手滑和简单脚本。要防正式攻击请在 Cloudflare / Vercel Firewall 上加规则。

---

## 7. 常见问题

**Q：本地 `npm run build` 报 `EPERM: operation not permitted, open '.next/trace'`？**
这是 Windows 环境（杀毒/文件监控）拦截 Next 的构建追踪文件，与代码无关。
重试一次通常即可通过；仍失败可临时在 `next.config.mjs` 里加 `distDir: '.next-verify'` 构建。
Vercel 在 Linux 上构建，不受影响。

**Q：页面还是演示数据？**
检查 `NEXT_PUBLIC_SANITY_PROJECT_ID` 是否配置、Studio 里是否已发布（Publish）内容。

**Q：结算页提示「演示模式」？**
说明 `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_ANON_KEY` 没配好。

**Q：上传截图失败？**
确认迁移 SQL 已执行（桶要存在）、`SUPABASE_SERVICE_ROLE_KEY` 配的是 Secret key 而不是 Publishable key。
截图走服务端中转，**不依赖** anon 的存储权限——如果有人给了你「给 anon 加 insert 策略」的教程，
那是旧版密钥体系的做法，本项目不需要。

---

## 8. 后续可以做的优化

- **收款合规升级**：把「收款码 + 截图」换成微信支付 / 支付宝 / Stripe 官方接口，订单状态由支付回调驱动，省掉人工核对。
- **库存管理**：在 Sanity 商品上维护库存，下单时服务端扣减。
- **订单通知**：下单成功后用邮件/企业微信机器人推给运营。
- **管理后台**：如果不想开 Supabase Table Editor，可以基于 service_role 做一个带鉴权的 `/admin` 页面。
