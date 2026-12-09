'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import type { HeroBannerVM } from '@/lib/types'

interface HeroCarouselProps {
  banners: HeroBannerVM[]
}

/** 首页 Banner 轮播：自动播放 + 手动切换 */
export function HeroCarousel({ banners }: HeroCarouselProps) {
  const [index, setIndex] = useState(0)
  const total = banners.length

  useEffect(() => {
    if (total <= 1) return
    const timer = window.setInterval(() => setIndex((prev) => (prev + 1) % total), 5000)
    return () => window.clearInterval(timer)
  }, [total])

  if (total === 0) return null

  const current = banners[index % total]

  return (
    <section className="mx-auto max-w-6xl px-4 pt-4">
      <div className="relative overflow-hidden rounded-2xl bg-gray-100">
        <div className="relative aspect-[16/9] sm:aspect-[21/8]">
          <img
            src={current.imageUrl}
            alt={current.title || '首页横幅'}
            width={1400}
            height={600}
            className="h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-black/55 via-black/25 to-transparent" />
          <div className="absolute inset-0 flex flex-col justify-center gap-2 p-5 sm:p-10">
            {current.title ? (
              <h1 className="max-w-md text-xl font-bold text-white sm:text-3xl">
                {current.title}
              </h1>
            ) : null}
            {current.subtitle ? (
              <p className="max-w-md text-xs text-white/90 sm:text-base">{current.subtitle}</p>
            ) : null}
            {current.ctaText ? (
              <Link
                href={current.ctaLink || '/'}
                className="mt-2 inline-flex w-fit rounded-full bg-white px-4 py-2 text-xs font-semibold text-ink transition hover:bg-brand-50 sm:text-sm"
              >
                {current.ctaText}
              </Link>
            ) : null}
          </div>
        </div>

        {total > 1 ? (
          <>
            <button
              type="button"
              onClick={() => setIndex((prev) => (prev - 1 + total) % total)}
              aria-label="上一张"
              className="absolute left-2 top-1/2 -translate-y-1/2 rounded-full bg-white/80 p-1.5 text-ink transition hover:bg-white"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => setIndex((prev) => (prev + 1) % total)}
              aria-label="下一张"
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full bg-white/80 p-1.5 text-ink transition hover:bg-white"
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
            <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 gap-1.5">
              {banners.map((banner, i) => (
                <button
                  key={`${banner.imageUrl}-${i}`}
                  type="button"
                  onClick={() => setIndex(i)}
                  aria-label={`切换到第 ${i + 1} 张`}
                  aria-current={i === index % total}
                  className={`h-1.5 rounded-full transition-all ${
                    i === index % total ? 'w-6 bg-white' : 'w-1.5 bg-white/60'
                  }`}
                />
              ))}
            </div>
          </>
        ) : null}
      </div>
    </section>
  )
}
