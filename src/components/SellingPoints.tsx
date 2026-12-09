import { Headset, RefreshCw, ShieldCheck, Truck } from 'lucide-react'
import type { SellingPointVM } from '@/lib/types'

const ICON_MAP = {
  shield: ShieldCheck,
  truck: Truck,
  refresh: RefreshCw,
  headset: Headset,
} as const

type IconKey = keyof typeof ICON_MAP

interface SellingPointsProps {
  points: SellingPointVM[]
}

/** 首页卖点条：图标由 Sanity 里的 icon 字段决定 */
export function SellingPoints({ points }: SellingPointsProps) {
  if (points.length === 0) return null

  return (
    <section className="mx-auto max-w-6xl px-4 pt-6">
      <ul className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {points.map((point, index) => {
          const Icon = ICON_MAP[point.icon as IconKey] ?? ShieldCheck
          return (
            <li
              key={`${point.title}-${index}`}
              className="flex items-start gap-3 rounded-xl border border-gray-100 bg-white p-3 shadow-card"
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand-600">
                <Icon className="h-4 w-4" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <h2 className="text-sm font-semibold">{point.title}</h2>
                <p className="mt-0.5 text-xs leading-relaxed text-gray-500">{point.desc}</p>
              </div>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
