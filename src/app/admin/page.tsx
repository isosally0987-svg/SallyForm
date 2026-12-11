import { redirect } from 'next/navigation'
import { isAdminAuthenticated, isAdminConfigured } from '@/lib/admin-auth'
import { AdminOrdersClient } from '@/components/AdminOrdersClient'

export const dynamic = 'force-dynamic'

/**
 * 商家后台入口。
 * 未配置 ADMIN_PASSWORD 时直接给出提示而不是跳登录页——
 * 否则会让人以为口令输错了，实际是服务端根本没设密码。
 */
export default async function AdminPage() {
  if (!isAdminConfigured()) {
    return (
      <div className="mx-auto max-w-lg px-4 py-20 text-center">
        <h1 className="text-lg font-bold">后台尚未启用</h1>
        <p className="mt-2 text-sm text-gray-600">
          服务端没有配置 <code className="rounded bg-gray-100 px-1">ADMIN_PASSWORD</code> 环境变量。
        </p>
        <p className="mt-1 text-sm text-gray-600">
          在本地 <code className="rounded bg-gray-100 px-1">.env.local</code> 和 Netlify
          环境变量里各加一条，重新部署后即可访问。
        </p>
      </div>
    )
  }

  if (!(await isAdminAuthenticated())) {
    redirect('/admin/login')
  }

  return <AdminOrdersClient />
}
