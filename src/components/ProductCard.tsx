import Link from 'next/link'
import { formatPrice } from '@/lib/pricing'
import type { ProductVM } from '@/lib/types'

interface ProductCardProps {
  product: ProductVM
}

/** 商品卡片：主图 + 分类标签 + 促销标签 + 单价 + 规格数量提示 */
export function ProductCard({ product }: ProductCardProps) {
  const specCount = product.specGroups.reduce((sum, group) => sum + group.options.length, 0)

  return (
    <Link
      href={`/products/${product.slug}`}
      className="group flex flex-col overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-card transition hover:-translate-y-0.5 hover:border-brand-200"
    >
      <div className="relative aspect-square overflow-hidden bg-gray-50">
        <img
          src={product.mainImageUrl}
          alt={product.name}
          width={600}
          height={600}
          loading="lazy"
          decoding="async"
          className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
        />
        {!product.inStock ? (
          <span className="absolute left-2 top-2 rounded-full bg-gray-900/80 px-2.5 py-1 text-xs font-medium text-white">
            已售罄
          </span>
        ) : null}
        {product.promoTag ? (
          <span className="absolute right-2 top-2 rounded-full bg-red-500 px-2.5 py-1 text-xs font-medium text-white">
            {product.promoTag}
          </span>
        ) : null}
      </div>

      <div className="flex flex-1 flex-col p-3.5">
        <span className="w-fit rounded-full bg-brand-50 px-2 py-0.5 text-[11px] font-medium text-brand-600">
          {product.categoryTitle}
        </span>

        <h3 className="mt-2 line-clamp-2 text-sm font-medium leading-snug text-ink group-hover:text-brand-600">
          {product.name}
        </h3>

        <div className="mt-auto flex items-end justify-between pt-3">
          <span className="text-lg font-bold text-brand-600">{formatPrice(product.price)}</span>
          <span className="text-xs text-gray-400">
            {specCount > 0 ? `${specCount} 种规格可选` : '现货'}
          </span>
        </div>
      </div>
    </Link>
  )
}
