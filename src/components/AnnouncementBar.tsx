'use client'

import { useEffect, useState } from 'react'
import { X } from 'lucide-react'

interface AnnouncementBarProps {
  messages: string[]
  intervalMs: number
}

/** 顶部公告条：多条文案自动轮播，可手动关闭 */
export function AnnouncementBar({ messages, intervalMs }: AnnouncementBarProps) {
  const [index, setIndex] = useState(0)
  const [dismissed, setDismissed] = useState(false)

  useEffect(() => {
    if (messages.length <= 1) return
    const timer = window.setInterval(
      () => setIndex((prev) => (prev + 1) % messages.length),
      Math.max(2000, intervalMs),
    )
    return () => window.clearInterval(timer)
  }, [messages.length, intervalMs])

  if (dismissed || messages.length === 0) return null

  return (
    <div className="bg-brand-gradient text-white">
      <div className="mx-auto flex max-w-6xl items-center gap-2 px-4 py-2">
        <p
          aria-live="polite"
          className="flex-1 truncate text-center text-xs font-medium sm:text-sm"
        >
          {messages[index % messages.length]}
        </p>
        <button
          type="button"
          onClick={() => setDismissed(true)}
          aria-label="关闭公告"
          className="rounded p-1 transition hover:bg-white/20"
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>
    </div>
  )
}
