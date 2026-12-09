import {
  ALLOWED_PROOF_TYPES,
  MAX_PROOF_BYTES,
} from './constants'

export { ALLOWED_PROOF_TYPES, MAX_PROOF_BYTES }

export interface ProofValidationResult {
  ok: boolean
  error?: string
}

/** 前端上传前校验：类型 + 大小。服务端桶策略里也配了同样的限制做二次兜底 */
export function validateProofFile(file: File): ProofValidationResult {
  if (!ALLOWED_PROOF_TYPES.includes(file.type)) {
    return { ok: false, error: '仅支持 JPG / PNG / WEBP 格式的图片' }
  }
  if (file.size > MAX_PROOF_BYTES) {
    const mb = (file.size / 1024 / 1024).toFixed(2)
    return { ok: false, error: `图片大小 ${mb}MB 超出限制，单张请控制在 2MB 以内` }
  }
  return { ok: true }
}

export const isSupabaseConfigured = Boolean(
  process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
)

/**
 * 上传付款截图到本站接口，再由服务端写入 Supabase Storage（私有桶）。
 *
 * 为什么不直传 Storage：publishable key 会打进前端包，属于公开信息，
 * 让浏览器直连存储桶意味着任何人都能拿 key 往桶里塞文件。
 * 走「前端 → /api/orders/proof → Storage」后，桶对匿名完全关闭，
 * 只有服务端（secret key）能写入。
 * 用 XHR 而不是 fetch，是为了拿到真实的上传进度。
 */
export function uploadPaymentProof(
  file: File,
  orderNo: string,
  onProgress: (percent: number) => void,
): Promise<string> {
  return new Promise<string>((resolve, reject) => {
    const form = new FormData()
    form.append('file', file)
    form.append('orderNo', orderNo)

    const xhr = new XMLHttpRequest()
    xhr.open('POST', '/api/orders/proof')

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) {
        onProgress(Math.round((event.loaded / event.total) * 100))
      }
    }
    xhr.onload = () => {
      let payload: { path?: string; error?: string } = {}
      try {
        payload = JSON.parse(xhr.responseText || '{}')
      } catch {
        // 保留默认空对象，走下面的统一报错
      }
      if (xhr.status >= 200 && xhr.status < 300 && payload.path) {
        onProgress(100)
        resolve(payload.path)
      } else {
        reject(
          new Error(payload.error || `截图上传失败（HTTP ${xhr.status}），请重试`),
        )
      }
    }
    xhr.onerror = () => reject(new Error('网络异常，截图上传失败，请重试'))
    xhr.send(form)
  })
}
