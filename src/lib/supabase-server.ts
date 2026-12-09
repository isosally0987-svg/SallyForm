import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { STORAGE_BUCKET } from './constants'

export { STORAGE_BUCKET }

/**
 * 仅在服务端（Route Handler）使用的 admin 客户端。
 * service_role key 会绕过 RLS，绝不能出现在客户端代码或 NEXT_PUBLIC_ 变量里。
 */
export function getSupabaseAdmin(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !serviceKey) return null
  return createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  })
}
