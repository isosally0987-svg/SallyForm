'use client'

import { useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import { AlertCircle, Loader2, Lock } from 'lucide-react'
import clsx from 'clsx'

export default function AdminLoginPage() {
  const router = useRouter()
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    if (loading) return
    if (!password) {
      setError('请输入管理口令')
      return
    }
    setError(null)
    setLoading(true)
    try {
      const response = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      })
      const data = (await response.json().catch(() => ({}))) as { error?: string }
      if (!response.ok) {
        throw new Error(data.error ?? '登录失败，请重试')
      }
      // 登录成功后整页跳转，确保服务端重新读取 cookie
      router.replace('/admin')
      router.refresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : '登录失败，请重试')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex min-h-[100dvh] items-center justify-center px-4">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-sm rounded-2xl border border-gray-100 bg-white p-6 shadow-card"
      >
        <div className="flex items-center gap-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-50 text-brand-600">
            <Lock className="h-4 w-4" aria-hidden="true" />
          </span>
          <div>
            <h1 className="text-base font-bold">订单管理后台</h1>
            <p className="text-xs text-gray-500">请输入管理口令</p>
          </div>
        </div>

        <label htmlFor="password" className="mt-5 block text-sm font-medium text-gray-700">
          管理口令
        </label>
        <input
          id="password"
          type="password"
          autoComplete="current-password"
          autoFocus
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="ADMIN_PASSWORD 的值"
          className="mt-1.5 w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm outline-none transition focus:border-brand-500"
        />

        {error ? (
          <p role="alert" className="mt-3 flex items-start gap-1.5 text-sm text-red-600">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </p>
        ) : null}

        <button
          type="submit"
          disabled={loading}
          className={clsx(
            'mt-5 flex w-full items-center justify-center gap-2 rounded-full py-3 text-sm font-semibold text-white transition',
            loading ? 'cursor-not-allowed bg-brand-500/60' : 'bg-brand-600 hover:bg-brand-700',
          )}
        >
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              登录中…
            </>
          ) : (
            '登录'
          )}
        </button>

        <p className="mt-4 text-center text-xs text-gray-400">
          后台地址不要对外分享，建议加书签保存
        </p>
      </form>
    </div>
  )
}
