/** 无依赖的共享常量，客户端与服务端都可安全引用 */
export const STORAGE_BUCKET = 'payment-proofs'
export const MAX_PROOF_BYTES = 2 * 1024 * 1024 // 2MB
export const ALLOWED_PROOF_TYPES = ['image/jpeg', 'image/png', 'image/webp']
