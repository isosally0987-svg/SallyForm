import type { Metadata, Viewport } from 'next'
import './globals.css'
import { getSiteSettings } from '@/lib/data'
import { CartProvider } from '@/lib/cart-context'
import { AnnouncementBar } from '@/components/AnnouncementBar'
import { SiteHeader } from '@/components/SiteHeader'
import { SiteFooter } from '@/components/SiteFooter'
import { CartDrawer } from '@/components/CartDrawer'
import { CartToast } from '@/components/CartToast'

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getSiteSettings()
  return {
    title: {
      default: settings.siteTitle,
      template: `%s | ${settings.siteTitle}`,
    },
    description: settings.tagline,
    openGraph: {
      title: settings.siteTitle,
      description: settings.tagline,
      type: 'website',
      locale: 'zh_CN',
    },
  }
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#ffffff',
}

export default async function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const settings = await getSiteSettings()

  return (
    <html lang="zh-CN">
      <body className="flex min-h-[100dvh] flex-col font-sans antialiased">
        <CartProvider
          promoRules={settings.promoRules}
          shippingFee={settings.shippingFee}
          freeShippingThreshold={settings.freeShippingThreshold}
        >
          {/* 公告条随页面滚动离开视口，Header 本身 sticky 置顶 */}
          <AnnouncementBar
            messages={settings.announcement}
            intervalMs={settings.announcementInterval}
          />
          <SiteHeader settings={settings} />
          <main className="flex-1">{children}</main>
          <SiteFooter settings={settings} />
          <CartDrawer />
          <CartToast />
        </CartProvider>
      </body>
    </html>
  )
}
