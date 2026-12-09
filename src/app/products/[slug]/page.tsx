import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { getProductBySlug } from '@/lib/data'
import { ProductDetailClient } from '@/components/ProductDetailClient'

interface ProductPageProps {
  params: Promise<{ slug: string }>
}

export async function generateMetadata({ params }: ProductPageProps): Promise<Metadata> {
  const { slug } = await params
  const product = await getProductBySlug(slug)
  if (!product) return { title: '商品不存在' }
  return {
    title: product.name,
    description: product.description ?? `${product.name} - ${product.categoryTitle}`,
    openGraph: {
      title: product.name,
      description: product.description,
      images: product.mainImageUrl ? [product.mainImageUrl] : undefined,
    },
  }
}

export default async function ProductPage({ params }: ProductPageProps) {
  const { slug } = await params
  const product = await getProductBySlug(slug)
  if (!product) notFound()

  // 商品结构化数据，帮助搜索引擎理解价格与库存
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    description: product.description,
    image: product.galleryUrls,
    category: product.categoryTitle,
    offers: {
      '@type': 'Offer',
      priceCurrency: 'CNY',
      price: product.price,
      availability: product.inStock
        ? 'https://schema.org/InStock'
        : 'https://schema.org/OutOfStock',
    },
  }

  return (
    <>
      <nav
        aria-label="面包屑"
        className="mx-auto max-w-6xl px-4 pt-4 text-xs text-gray-500"
      >
        <Link href="/" className="hover:text-brand-600">
          首页
        </Link>
        <span className="mx-1.5">/</span>
        <Link
          href={`/?category=${encodeURIComponent(product.categorySlug)}`}
          className="hover:text-brand-600"
        >
          {product.categoryTitle}
        </Link>
        <span className="mx-1.5">/</span>
        <span className="text-ink">{product.name}</span>
      </nav>

      <ProductDetailClient product={product} />

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
    </>
  )
}
