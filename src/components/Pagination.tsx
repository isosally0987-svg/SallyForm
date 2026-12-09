import Link from 'next/link'
import { ChevronLeft, ChevronRight } from 'lucide-react'

interface PaginationProps {
  page: number
  totalPages: number
  buildHref: (page: number) => string
}

/** 生成带省略号的页码序列：1 … 4 5 [6] 7 8 … 20 */
function buildPageList(page: number, totalPages: number): (number | 'ellipsis')[] {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, i) => i + 1)
  }
  const pages = new Set<number>([1, totalPages, page, page - 1, page + 1])
  const sorted = [...pages].filter((p) => p >= 1 && p <= totalPages).sort((a, b) => a - b)
  const result: (number | 'ellipsis')[] = []
  let previous = 0
  for (const current of sorted) {
    if (previous && current - previous > 1) result.push('ellipsis')
    result.push(current)
    previous = current
  }
  return result
}

export function Pagination({ page, totalPages, buildHref }: PaginationProps) {
  if (totalPages <= 1) return null

  const pages = buildPageList(page, totalPages)
  const itemClass =
    'flex h-9 min-w-[2.25rem] items-center justify-center rounded-full border px-3 text-sm transition'
  const activeClass = 'border-brand-600 bg-brand-600 text-white'
  const idleClass = 'border-gray-200 bg-white text-gray-700 hover:border-brand-300'

  return (
    <nav aria-label="分页" className="mt-8 flex justify-center">
      <ul className="flex flex-wrap items-center gap-1.5">
        <li>
          {page > 1 ? (
            <Link
              href={buildHref(page - 1)}
              aria-label="上一页"
              className={`${itemClass} ${idleClass}`}
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </Link>
          ) : (
            <span className={`${itemClass} cursor-not-allowed border-gray-100 text-gray-300`}>
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </span>
          )}
        </li>

        {pages.map((entry, index) =>
          entry === 'ellipsis' ? (
            <li key={`ellipsis-${index}`} className="px-1 text-sm text-gray-400">
              …
            </li>
          ) : (
            <li key={entry}>
              <Link
                href={buildHref(entry)}
                aria-current={entry === page ? 'page' : undefined}
                className={`${itemClass} ${entry === page ? activeClass : idleClass}`}
              >
                {entry}
              </Link>
            </li>
          ),
        )}

        <li>
          {page < totalPages ? (
            <Link
              href={buildHref(page + 1)}
              aria-label="下一页"
              className={`${itemClass} ${idleClass}`}
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          ) : (
            <span className={`${itemClass} cursor-not-allowed border-gray-100 text-gray-300`}>
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </span>
          )}
        </li>
      </ul>
    </nav>
  )
}
