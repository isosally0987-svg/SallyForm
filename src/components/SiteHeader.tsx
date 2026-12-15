'use client'

import Link from 'next/link'
import { PackageSearch, ShoppingCart } from 'lucide-react'
import { useCart } from '@/lib/cart-context'
import { CustomerServiceEntry } from '@/components/CustomerServiceEntry'
import type { SiteSettingsVM } from '@/lib/types'

interface SiteHeaderProps {
  settings: SiteSettingsVM
}

/** 置顶头部：Logo + 快捷入口（订单查询 / 在线客服 / 购物车数量） */
export function SiteHeader({ settings }: SiteHeaderProps) {
  const { count, open, hydrated } = useCart()

  const linkClass =
    'flex items-center gap-1.5 rounded-full px-2.5 py-2 text-sm text-gray-600 transition hover:bg-gray-100 hover:text-ink'

  return (
    <header className="sticky top-0 z-40 border-b border-gray-100 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-3">
        <Link href="/" className="flex min-w-0 items-center gap-2">
          {settings.logoUrl ? (
            <img
              src={settings.logoUrl}
              alt={settings.siteTitle}
              width={40}
              height={40}
              className="h-10 w-10 shrink-0 object-contain"
            />
          ) : null}
          <span className="truncate text-sm font-semibold sm:text-base">
            {settings.siteTitle}
          </span>
        </Link>

        <nav aria-label="快捷入口" className="ml-auto flex shrink-0 items-center gap-1">
          <Link href="/orders" className={linkClass}>
            <PackageSearch className="h-4 w-4" aria-hidden="true" />
            <span className="hidden sm:inline">订单查询</span>
          </Link>

          <CustomerServiceEntry
            variant="header"
            text={settings.customerServiceText}
            url={settings.customerServiceUrl}
            qrUrl={settings.wechatQrUrl}
            wechatId={settings.wechatId}
            hours={settings.customerServiceHours}
            note={settings.customerServiceNote}
          />

          <button
            type="button"
            onClick={open}
            aria-label={`打开购物车，当前 ${hydrated ? count : 0} 件商品`}
            className="relative flex items-center gap-1.5 rounded-full bg-brand-50 px-3 py-2 text-sm font-medium text-brand-600 transition hover:bg-brand-100"
          >
            <ShoppingCart className="h-4 w-4" aria-hidden="true" />
            <span className="hidden sm:inline">购物车</span>
            {hydrated && count > 0 ? (
              <span className="min-w-[1.25rem] rounded-full bg-brand-600 px-1 text-center text-xs font-semibold text-white">
                {count > 99 ? '99+' : count}
              </span>
            ) : null}
          </button>
        </nav>
      </div>
    </header>
  )
}
