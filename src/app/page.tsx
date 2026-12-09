import { getCategories, getHomepage, getProducts } from '@/lib/data'
import { HeroCarousel } from '@/components/HeroCarousel'
import { SellingPoints } from '@/components/SellingPoints'
import { CategoryNav } from '@/components/CategoryNav'
import { ProductCard } from '@/components/ProductCard'
import { Pagination } from '@/components/Pagination'
import { ReviewsSection } from '@/components/ReviewsSection'

const PAGE_SIZE = 9

interface HomePageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

export default async function HomePage({ searchParams }: HomePageProps) {
  const params = await searchParams
  const category = typeof params.category === 'string' ? params.category : ''
  const q = typeof params.q === 'string' ? params.q.trim() : ''
  const rawPage = typeof params.page === 'string' ? Number(params.page) : 1
  const page = Number.isFinite(rawPage) && rawPage >= 1 ? Math.floor(rawPage) : 1

  const [home, categories, { items, total }] = await Promise.all([
    getHomepage(),
    getCategories(),
    getProducts({ category, q, page, pageSize: PAGE_SIZE }),
  ])

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE))

  const buildPageHref = (target: number) => {
    const search = new URLSearchParams()
    if (category) search.set('category', category)
    if (q) search.set('q', q)
    search.set('page', String(target))
    return `/?${search.toString()}`
  }

  return (
    <>
      <HeroCarousel banners={home.heroBanners} />
      <SellingPoints points={home.sellingPoints} />

      <section className="mx-auto max-w-6xl px-4 pt-8">
        <div className="flex items-end justify-between gap-3">
          <h2 className="text-lg font-bold">全部商品</h2>
          <p className="text-xs text-gray-500">
            共 {total} 件
            {totalPages > 1 ? ` · 第 ${Math.min(page, totalPages)} / ${totalPages} 页` : ''}
          </p>
        </div>

        <div className="mt-4">
          <CategoryNav categories={categories} activeCategory={category} q={q} />
        </div>

        {items.length === 0 ? (
          <div className="mt-6 rounded-2xl border border-dashed border-gray-200 py-16 text-center">
            <p className="text-sm text-gray-500">
              {q ? `没有找到与「${q}」相关的商品` : '该分类下暂无商品'}
            </p>
          </div>
        ) : (
          <ul className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-3">
            {items.map((product) => (
              <li key={product.id}>
                <ProductCard product={product} />
              </li>
            ))}
          </ul>
        )}

        <Pagination page={Math.min(page, totalPages)} totalPages={totalPages} buildHref={buildPageHref} />
      </section>

      <ReviewsSection reviews={home.reviews} />
    </>
  )
}
