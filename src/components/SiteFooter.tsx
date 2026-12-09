import Link from 'next/link'
import { MessageCircle, PackageSearch } from 'lucide-react'
import type { SiteSettingsVM } from '@/lib/types'

interface SiteFooterProps {
  settings: SiteSettingsVM
}

/** 页脚：配送政策 / 退换货政策 / 版权声明 */
export function SiteFooter({ settings }: SiteFooterProps) {
  return (
    <footer className="mt-12 border-t border-gray-100 bg-gray-50">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:grid-cols-2 lg:grid-cols-3">
        <section>
          <h2 className="text-sm font-semibold text-ink">配送说明</h2>
          <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-gray-600">
            {settings.shippingPolicy}
          </p>
        </section>

        <section>
          <h2 className="text-sm font-semibold text-ink">退换货政策</h2>
          <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-gray-600">
            {settings.returnPolicy}
          </p>
        </section>

        <section>
          <h2 className="text-sm font-semibold text-ink">客户服务</h2>
          <p className="mt-3 text-sm text-gray-600">服务时间：{settings.customerServiceHours}</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <a
              href={settings.customerServiceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full border border-gray-200 bg-white px-3 py-1.5 text-sm text-gray-700 transition hover:border-brand-200 hover:text-brand-600"
            >
              <MessageCircle className="h-4 w-4" aria-hidden="true" />
              {settings.customerServiceText}
            </a>
            <Link
              href="/orders"
              className="inline-flex items-center gap-1.5 rounded-full border border-gray-200 bg-white px-3 py-1.5 text-sm text-gray-700 transition hover:border-brand-200 hover:text-brand-600"
            >
              <PackageSearch className="h-4 w-4" aria-hidden="true" />
              订单查询
            </Link>
          </div>
        </section>
      </div>

      <div className="border-t border-gray-100">
        <div className="mx-auto flex max-w-6xl flex-col gap-1 px-4 py-4 text-xs text-gray-500 sm:flex-row sm:items-center sm:justify-between">
          <p>{settings.copyright}</p>
          {settings.icp ? <p>{settings.icp}</p> : null}
        </div>
      </div>
    </footer>
  )
}
