import type { Metadata } from 'next'
import { getSiteSettings } from '@/lib/data'
import { CheckoutForm } from '@/components/CheckoutForm'

export const metadata: Metadata = {
  title: '确认订单',
  robots: { index: false, follow: false },
}

export default async function CheckoutPage() {
  const settings = await getSiteSettings()
  return <CheckoutForm settings={settings} />
}
