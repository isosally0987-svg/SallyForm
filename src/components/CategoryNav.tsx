import Link from 'next/link'
import { Search } from 'lucide-react'
import type { CategoryVM } from '@/lib/types'

interface CategoryNavProps {
  categories: CategoryVM[]
  activeCategory: string
  q: string
}

/** 分类标签 + 搜索框。全部通过 URL 参数驱动，天然可分享、可回退 */
export function CategoryNav({ categories, activeCategory, q }: CategoryNavProps) {
  const buildHref = (category: string) => {
    const params = new URLSearchParams()
    if (category) params.set('category', category)
    if (q) params.set('q', q)
    const query = params.toString()
    return query ? `/?${query}` : '/'
  }

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <nav aria-label="商品分类" className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:px-0">
        <Link
          href={buildHref('')}
          aria-current={activeCategory === '' ? 'page' : undefined}
          className={`shrink-0 whitespace-nowrap rounded-full border px-3.5 py-1.5 text-sm transition ${
            activeCategory === ''
              ? 'border-brand-600 bg-brand-600 text-white'
              : 'border-gray-200 bg-white text-gray-700 hover:border-brand-300'
          }`}
        >
          全部
        </Link>
        {categories.map((category) => {
          const active = activeCategory === category.slug
          return (
            <Link
              key={category.id}
              href={buildHref(category.slug)}
              aria-current={active ? 'page' : undefined}
              className={`shrink-0 whitespace-nowrap rounded-full border px-3.5 py-1.5 text-sm transition ${
                active
                  ? 'border-brand-600 bg-brand-600 text-white'
                  : 'border-gray-200 bg-white text-gray-700 hover:border-brand-300'
              }`}
            >
              {category.title}
            </Link>
          )
        })}
      </nav>

      <form action="/" method="get" className="relative w-full sm:w-64">
        {activeCategory ? <input type="hidden" name="category" value={activeCategory} /> : null}
        <label htmlFor="product-search" className="sr-only">
          搜索商品
        </label>
        <input
          id="product-search"
          type="search"
          name="q"
          defaultValue={q}
          placeholder="搜索商品名称…"
          className="w-full rounded-full border border-gray-200 bg-gray-50 py-2 pl-4 pr-10 text-sm outline-none transition focus:border-brand-500 focus:bg-white"
        />
        <button
          type="submit"
          aria-label="搜索"
          className="absolute right-1 top-1/2 -translate-y-1/2 rounded-full p-1.5 text-gray-500 transition hover:text-brand-600"
        >
          <Search className="h-4 w-4" aria-hidden="true" />
        </button>
      </form>
    </div>
  )
}
