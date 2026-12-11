import type { Metadata } from 'next'
import type { ReactNode } from 'react'

/**
 * 商家后台不需要被搜索引擎收录。
 * 这里统一声明 noindex，避免订单管理页出现在搜索结果里。
 */
export const metadata: Metadata = {
  title: '订单管理',
  robots: { index: false, follow: false, nocache: true },
}

export default function AdminLayout({ children }: { children: ReactNode }) {
  return <div className="min-h-[100dvh] bg-gray-50">{children}</div>
}
