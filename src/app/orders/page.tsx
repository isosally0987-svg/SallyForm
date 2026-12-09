import type { Metadata } from 'next'
import { OrderLookupClient } from '@/components/OrderLookupClient'

export const metadata: Metadata = {
  title: '订单查询',
  description: '输入手机号后六位查询订单进度',
}

interface OrdersPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

export default async function OrdersPage({ searchParams }: OrdersPageProps) {
  const params = await searchParams
  const phone6 = typeof params.phone6 === 'string' ? params.phone6 : ''
  return <OrderLookupClient initialPhone6={phone6} />
}
