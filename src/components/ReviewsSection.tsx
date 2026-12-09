import { Star } from 'lucide-react'
import type { ReviewVM } from '@/lib/types'

interface ReviewsSectionProps {
  reviews: ReviewVM[]
}

/** 首页买家评价 */
export function ReviewsSection({ reviews }: ReviewsSectionProps) {
  if (reviews.length === 0) return null

  return (
    <section className="mx-auto max-w-6xl px-4 pt-10">
      <h2 className="text-lg font-bold">真实买家评价</h2>
      <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {reviews.map((review, index) => (
          <li
            key={`${review.author}-${index}`}
            className="flex flex-col rounded-2xl border border-gray-100 bg-white p-4 shadow-card"
          >
            <div
              className="flex items-center gap-0.5"
              aria-label={`评分 ${review.rating} 星`}
            >
              {Array.from({ length: 5 }, (_, i) => (
                <Star
                  key={i}
                  className={`h-3.5 w-3.5 ${
                    i < review.rating ? 'fill-amber-400 text-amber-400' : 'text-gray-200'
                  }`}
                  aria-hidden="true"
                />
              ))}
            </div>
            <p className="mt-2 flex-1 text-sm leading-relaxed text-gray-700">{review.content}</p>
            <div className="mt-3 flex items-center justify-between text-xs text-gray-500">
              <span className="font-medium text-ink">{review.author}</span>
              {review.productName ? <span className="truncate">{review.productName}</span> : null}
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}
