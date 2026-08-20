import exifr from 'exifr'

async function digestParts(parts: Blob[]) {
  const buffers = await Promise.all(parts.map(p => p.arrayBuffer()))
  const total = buffers.reduce((n,b)=>n+b.byteLength,0)
  const merged = new Uint8Array(total)
  let offset=0
  for (const b of buffers) { merged.set(new Uint8Array(b), offset); offset += b.byteLength }
  const hash = await crypto.subtle.digest('SHA-256', merged)
  return Array.from(new Uint8Array(hash)).map(b=>b.toString(16).padStart(2,'0')).join('')
}

export async function fileSignature(file: File) {
  const chunk = 512 * 1024
  const head = file.slice(0, Math.min(chunk, file.size))
  const tail = file.size > chunk ? file.slice(Math.max(0, file.size - chunk)) : new Blob([])
  return digestParts([new Blob([String(file.size), String(file.lastModified), file.type]), head, tail])
}

export async function readExif(file: File) {
  if (!file.type.startsWith('image/')) return {}
  try {
    const data = await exifr.parse(file, ['latitude','longitude','DateTimeOriginal','CreateDate'])
    return {
      latitude: typeof data?.latitude === 'number' ? data.latitude : undefined,
      longitude: typeof data?.longitude === 'number' ? data.longitude : undefined,
      capturedAt: data?.DateTimeOriginal || data?.CreateDate ? new Date(data.DateTimeOriginal || data.CreateDate).toISOString() : undefined,
    }
  } catch { return {} }
}

export async function makeVideoThumbnail(file: File): Promise<Blob | null> {
  if (!file.type.startsWith('video/')) return null
  return new Promise(resolve => {
    const video=document.createElement('video')
    const url=URL.createObjectURL(file)
    video.muted=true; video.playsInline=true; video.preload='metadata'
    const cleanup=()=>URL.revokeObjectURL(url)
    video.onloadedmetadata=()=>{ video.currentTime=Math.min(1, Math.max(0, video.duration * .05)) }
    video.onseeked=()=>{
      try {
        const maxW=720, scale=Math.min(1,maxW/video.videoWidth)
        const c=document.createElement('canvas'); c.width=Math.max(1,video.videoWidth*scale); c.height=Math.max(1,video.videoHeight*scale)
        c.getContext('2d')?.drawImage(video,0,0,c.width,c.height)
        c.toBlob(b=>{ cleanup(); resolve(b) },'image/jpeg',.76)
      } catch { cleanup(); resolve(null) }
    }
    video.onerror=()=>{cleanup();resolve(null)}
    video.src=url
  })
}
