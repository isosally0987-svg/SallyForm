-- ============================================================
-- 3C 独立站：订单表 + 付款截图存储
-- 在 Supabase Dashboard → SQL Editor 里整段执行即可
-- ============================================================

create extension if not exists pgcrypto;

-- ---------- 订单表 ----------
create table if not exists public.orders (
  id                  uuid primary key default gen_random_uuid(),
  order_no            text not null unique,               -- 订单号，同时作为防重复下单的幂等键
  items               jsonb not null default '[]'::jsonb, -- 商品清单（含已选规格）
  subtotal            numeric(10, 2) not null default 0,
  discount            numeric(10, 2) not null default 0,
  shipping            numeric(10, 2) not null default 0,
  total               numeric(10, 2) not null,
  customer_name       text not null,
  phone               text not null,
  phone_last6         text generated always as (right(phone, 6)) stored, -- 查单用
  address             text not null,
  note                text,
  payment_proof_path  text not null,                      -- Storage 内路径（非公开链接）
  status              text not null default 'pending_verify',
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now(),
  constraint orders_status_check check (
    status in ('pending_verify', 'confirmed', 'shipped', 'completed', 'cancelled')
  )
);

comment on table public.orders is '订单表：状态取值 pending_verify 待核对 / confirmed 已确认 / shipped 已发货 / completed 已完成 / cancelled 已取消';

create index if not exists orders_phone_last6_idx on public.orders (phone_last6);
create index if not exists orders_created_at_idx on public.orders (created_at desc);

-- updated_at 自动维护（后台改状态时自动记录时间）
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists orders_set_updated_at on public.orders;
create trigger orders_set_updated_at
before update on public.orders
for each row execute function public.set_updated_at();

-- ---------- 行级安全 ----------
-- 不给 anon / authenticated 任何策略：前端无法直接读写订单，
-- 只能通过 Next.js 的服务端接口（service_role 绕过 RLS）下单与查单。
alter table public.orders enable row level security;

-- 表级授权：RLS 只管「行」，表级 GRANT 管「能不能碰这张表」。
-- 新版 Supabase 建表不再自动给 service_role 授权，必须显式声明，
-- 否则服务端接口会报 42501 permission denied for table orders。
-- anon / authenticated 不授权，保持零权限（前端无法直连订单表）。
grant select, insert, update, delete on public.orders to service_role;
revoke all on public.orders from anon, authenticated;

-- ---------- 付款截图存储桶 ----------
-- 私有桶：截图由 Next.js 服务端接口（/api/orders/proof）用 secret key 写入，
-- 桶对匿名完全关闭，读取也只由服务端签发 1 小时临时链接。
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'payment-proofs',
  'payment-proofs',
  false,
  2097152,                                                    -- 单张上限 2MB
  array['image/jpeg', 'image/png', 'image/webp']               -- 仅图片格式
)
on conflict (id) do update
set public            = excluded.public,
    file_size_limit   = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

-- 不给 storage.objects 上的 anon 任何策略：浏览器无法直传，也无法读取。
-- 上传走 /api/orders/proof（服务端校验 + secret key 写入），
-- 读取走服务端签发的 1 小时临时链接。
drop policy if exists "anon can upload payment proofs" on storage.objects;
revoke insert on storage.objects from anon;
