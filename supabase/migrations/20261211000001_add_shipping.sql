-- ============================================================
-- 订单发货信息 + 商家内部备注
-- 在 Supabase Dashboard → SQL Editor 里整段执行即可，可重复执行
-- ============================================================

alter table public.orders
  add column if not exists shipping_carrier text,   -- 物流公司，例如「顺丰速运」
  add column if not exists tracking_no      text,   -- 运单号
  add column if not exists shipped_at       timestamptz, -- 发货时间
  add column if not exists admin_note       text;   -- 商家内部备注，买家不可见

comment on column public.orders.shipping_carrier is '物流公司名称';
comment on column public.orders.tracking_no      is '运单号';
comment on column public.orders.shipped_at       is '发货时间';
comment on column public.orders.admin_note       is '商家内部备注，买家查单时不会看到';

-- 发货相关查询用得上
create index if not exists orders_shipped_at_idx on public.orders (shipped_at desc nulls last);

-- 新增列不影响既有授权：service_role 已有表级 SELECT/INSERT/UPDATE/DELETE，
-- anon / authenticated 依旧零权限（revoke all 在初始迁移里已执行过）。
