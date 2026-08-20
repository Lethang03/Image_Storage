const CACHE='memoryvault-user-media-v1'
export async function cacheMedia(url?: string) {
  if (!url || !('caches' in window)) return
  try { const c=await caches.open(CACHE); await c.add(url) } catch {}
}
export async function clearMediaCache() {
  if ('caches' in window) await caches.delete(CACHE)
}
