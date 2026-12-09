'use client'

import { useState } from 'react'
import { Check, ChevronDown, ChevronUp } from 'lucide-react'
import clsx from 'clsx'
import type { SpecGroupVM } from '@/lib/types'

/** 选项超过这个数量时默认折叠，避免移动端被一屏按钮挤爆 */
const COLLAPSE_THRESHOLD = 8

interface SpecSelectorProps {
  groups: SpecGroupVM[]
  selected: Record<string, string>
  onSelect: (groupName: string, label: string) => void
  /** 用户点击「加入购物车」但未选齐时置为 true，用于高亮缺失的规格组 */
  highlightMissing: boolean
}

/**
 * 多维规格点选器。
 * 规格组完全由 Sanity 数据驱动：单规格（只有颜色）、双规格（颜色 + 套装）、
 * 随机款（autoSelect）都走同一套渲染逻辑，新增规格不需要改代码。
 */
export function SpecSelector({
  groups,
  selected,
  onSelect,
  highlightMissing,
}: SpecSelectorProps) {
  return (
    <div className="space-y-5">
      {groups.map((group) => (
        <SpecGroup
          key={group.name}
          group={group}
          value={selected[group.name]}
          onSelect={onSelect}
          highlightMissing={highlightMissing}
        />
      ))}
    </div>
  )
}

interface SpecGroupProps {
  group: SpecGroupVM
  value: string | undefined
  onSelect: (groupName: string, label: string) => void
  highlightMissing: boolean
}

function SpecGroup({ group, value, onSelect, highlightMissing }: SpecGroupProps) {
  const [expanded, setExpanded] = useState(false)
  const isMissing = group.required && !value
  const showToggle = group.options.length > COLLAPSE_THRESHOLD
  const visibleOptions =
    showToggle && !expanded ? group.options.slice(0, COLLAPSE_THRESHOLD) : group.options

  return (
    <div
      className={clsx(
        'rounded-xl border p-3 transition',
        isMissing && highlightMissing
          ? 'border-red-300 bg-red-50/40'
          : 'border-gray-100 bg-gray-50/60',
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-semibold">
          {group.name}
          {group.required ? (
            <span className="ml-1 text-red-500" aria-hidden="true">
              *
            </span>
          ) : (
            <span className="ml-1 text-xs font-normal text-gray-400">（可选）</span>
          )}
        </h3>
        <span
          className={clsx(
            'text-xs',
            isMissing && highlightMissing ? 'font-medium text-red-600' : 'text-gray-500',
          )}
        >
          {value ? `已选：${value}` : isMissing && highlightMissing ? '请选择' : '未选择'}
        </span>
      </div>

      <div className="mt-2.5 flex flex-wrap gap-2" role="group" aria-label={group.name}>
        {visibleOptions.map((option) => {
          const isSelected = value === option.label
          const disabled = option.inStock === false
          return (
            <button
              key={option.label}
              type="button"
              disabled={disabled}
              aria-pressed={isSelected}
              onClick={() => onSelect(group.name, option.label)}
              className={clsx(
                'inline-flex min-h-[38px] items-center gap-1.5 whitespace-nowrap rounded-full border px-3.5 py-1.5 text-sm transition',
                isSelected
                  ? 'border-brand-600 bg-brand-600 font-medium text-white shadow-sm'
                  : 'border-gray-200 bg-white text-gray-700 hover:border-brand-300',
                disabled && 'cursor-not-allowed opacity-40 line-through',
              )}
            >
              {option.colorHex ? (
                <span
                  className="h-3.5 w-3.5 shrink-0 rounded-full border border-black/10"
                  style={{ backgroundColor: option.colorHex }}
                  aria-hidden="true"
                />
              ) : null}
              <span>{option.label}</span>
              {option.priceDelta ? (
                <span className={clsx('text-xs', isSelected ? 'text-white/80' : 'text-gray-400')}>
                  {option.priceDelta > 0
                    ? `+¥${option.priceDelta}`
                    : `-¥${Math.abs(option.priceDelta)}`}
                </span>
              ) : null}
              {isSelected ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : null}
            </button>
          )
        })}

        {showToggle ? (
          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            className="inline-flex min-h-[38px] items-center gap-1 rounded-full border border-dashed border-gray-300 px-3 py-1.5 text-sm text-gray-500 transition hover:border-brand-300 hover:text-brand-600"
          >
            {expanded ? (
              <>
                收起 <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
              </>
            ) : (
              <>
                展开全部 {group.options.length} 项
                <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
              </>
            )}
          </button>
        ) : null}
      </div>
    </div>
  )
}
