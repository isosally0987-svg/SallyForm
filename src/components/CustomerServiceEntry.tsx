'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import clsx from 'clsx'
import { Check, Copy, MessageCircle, X } from 'lucide-react'

interface CustomerServiceEntryProps {
  /** 客服入口文案 */
  text: string
  /** 企业微信「微信客服」等可直接跳转的链接，可为空 */
  url: string
  /** 客服微信二维码图片地址，可为空 */
  qrUrl: string
  /** 客服微信号，可为空 */
  wechatId: string
  hours: string
  note: string
  /** header：顶部图标 + 文案；footer：页脚描边按钮；inline：正文里的文字链接 */
  variant: 'header' | 'footer' | 'inline'
}

/**
 * 客服入口。
 *
 * 微信个人号没有任何官方协议能从外部网页跳转到个人主页或直接发起会话
 * （weixin://dl/chat 自 6.3.25 起被屏蔽，Android 6.6.7 已移除相关私有协议），
 * 所以个人号只能走「弹二维码 + 复制微信号」。
 *
 * 优先级：配置了二维码或微信号 → 弹面板；否则有客服链接 → 直接跳转（企业微信
 * 微信客服的 kfid 链接就是为这种场景设计的，用户点击直达会话）。
 */
export function CustomerServiceEntry({
  text,
  url,
  qrUrl,
  wechatId,
  hours,
  note,
  variant,
}: CustomerServiceEntryProps) {
  const [open, setOpen] = useState(false)
  const [copied, setCopied] = useState(false)
  const [mounted, setMounted] = useState(false)
  const closeRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    setMounted(true)
  }, [])

  const hasWechat = Boolean(qrUrl || wechatId)
  // 企业微信官网首页不是客服链接：只有形如 /kfid/xxx 的才是真正的「微信客服」入口。
  // 后台早期填过这个占位地址，不拦住的话客服按钮会跳到一个什么都做不了的页面。
  const isUsableLink = Boolean(url) && !/^https?:\/\/work\.weixin\.qq\.com\/?$/.test(url)
  const useDialog = hasWechat || !isUsableLink

  useEffect(() => {
    if (!open) return
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', handleKey)
    // 打开后把焦点移进面板，键盘用户按 ESC 才能顺畅退出
    closeRef.current?.focus()
    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', handleKey)
    }
  }, [open])

  const handleCopy = useCallback(async () => {
    if (!wechatId) return
    try {
      await navigator.clipboard.writeText(wechatId)
    } catch {
      // 非 HTTPS 或旧浏览器下 clipboard API 不可用，退回选中 + execCommand
      const area = document.createElement('textarea')
      area.value = wechatId
      area.setAttribute('readonly', '')
      area.style.position = 'fixed'
      area.style.opacity = '0'
      document.body.appendChild(area)
      area.select()
      document.execCommand('copy')
      document.body.removeChild(area)
    }
    setCopied(true)
    window.setTimeout(() => setCopied(false), 2000)
  }, [wechatId])

  const triggerClass =
    variant === 'header'
      ? 'flex items-center gap-1.5 rounded-full px-2.5 py-2 text-sm text-gray-600 transition hover:bg-gray-100 hover:text-ink'
      : variant === 'footer'
        ? 'inline-flex items-center gap-1.5 rounded-full border border-gray-200 bg-white px-3 py-1.5 text-sm text-gray-700 transition hover:border-brand-200 hover:text-brand-600'
        : 'font-medium text-brand-600 underline underline-offset-2 transition hover:text-brand-700'

  const label =
    variant === 'header' ? (
      <span className="hidden sm:inline">{text}</span>
    ) : (
      <span>{text}</span>
    )

  const trigger = useDialog ? (
    <button type="button" onClick={() => setOpen(true)} className={triggerClass}>
      {variant === 'inline' ? null : (
        <MessageCircle className="h-4 w-4" aria-hidden="true" />
      )}
      {label}
    </button>
  ) : (
    <a href={url} target="_blank" rel="noopener noreferrer" className={triggerClass}>
      {variant === 'inline' ? null : (
        <MessageCircle className="h-4 w-4" aria-hidden="true" />
      )}
      {label}
    </a>
  )

  /**
   * 弹窗必须用 portal 挂到 body 上。
   * 入口渲染在 <header className="... backdrop-blur"> 内部，而 backdrop-filter 会让 header
   * 变成 fixed 元素的包含块：直接写 fixed 会导致遮罩只盖住导航条、面板顶部被裁掉。
   */
  const dialog = open ? (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/40 transition-opacity"
            onClick={() => setOpen(false)}
            aria-hidden="true"
          />

          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="customer-service-title"
            className="relative z-10 max-h-[calc(100dvh-2rem)] w-full max-w-xs overflow-y-auto rounded-2xl bg-white p-5 shadow-xl"
          >
            <button
              ref={closeRef}
              type="button"
              onClick={() => setOpen(false)}
              aria-label="关闭客服面板"
              className="absolute right-3 top-3 rounded-full p-1.5 text-gray-400 transition hover:bg-gray-100 hover:text-gray-600"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>

            <h2 id="customer-service-title" className="pr-7 text-base font-semibold text-ink">
              {text}
            </h2>

            {qrUrl ? (
              <figure className="mt-4">
                <div className="mx-auto w-52 overflow-hidden rounded-xl border border-gray-100 bg-white p-2">
                  <img
                    src={qrUrl}
                    alt="客服微信二维码"
                    width={208}
                    height={208}
                    className="h-52 w-52 object-contain"
                  />
                </div>
                <figcaption className="mt-2 text-center text-xs text-gray-500">
                  手机长按二维码识别，或用微信扫一扫
                </figcaption>
              </figure>
            ) : (
              <p className="mt-4 rounded-xl bg-gray-50 px-3 py-2.5 text-xs leading-relaxed text-gray-600">
                客服二维码还没上传。可以在内容后台「网站全局设置 → 客服微信二维码」里补上。
              </p>
            )}

            {wechatId ? (
              <div className="mt-4">
                <p className="text-xs text-gray-500">微信号</p>
                <div className="mt-1 flex items-center gap-2">
                  <span className="min-w-0 flex-1 select-all truncate rounded-lg bg-gray-50 px-3 py-2 font-mono text-sm text-ink">
                    {wechatId}
                  </span>
                  <button
                    type="button"
                    onClick={handleCopy}
                    className={clsx(
                      'inline-flex shrink-0 items-center gap-1 rounded-lg px-3 py-2 text-sm font-medium transition',
                      copied
                        ? 'bg-green-50 text-green-600'
                        : 'bg-brand-50 text-brand-600 hover:bg-brand-100',
                    )}
                  >
                    {copied ? (
                      <>
                        <Check className="h-4 w-4" aria-hidden="true" />
                        已复制
                      </>
                    ) : (
                      <>
                        <Copy className="h-4 w-4" aria-hidden="true" />
                        复制
                      </>
                    )}
                  </button>
                </div>
              </div>
            ) : null}

            {note ? (
              <p className="mt-4 rounded-xl bg-brand-50 px-3 py-2 text-xs leading-relaxed text-brand-700">
                {note}
              </p>
            ) : null}

            {hours ? (
              <p className="mt-3 text-center text-xs text-gray-500">服务时间：{hours}</p>
            ) : null}
          </div>
        </div>
  ) : null

  return (
    <>
      {trigger}
      {mounted && dialog ? createPortal(dialog, document.body) : null}
    </>
  )
}
