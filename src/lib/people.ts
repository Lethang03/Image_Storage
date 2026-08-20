import type { MemoryItem, PersonCluster } from '../types'

// Privacy-first helper: detects whether faces exist using the browser FaceDetector API
// when available. Cross-photo identity naming remains user-controlled.
export async function detectFaceCount(url: string): Promise<number | null> {
  const FaceDetectorCtor = (window as any).FaceDetector
  if (!FaceDetectorCtor) return null
  try {
    const img = new Image(); img.crossOrigin='anonymous'; img.src=url; await img.decode()
    const detector = new FaceDetectorCtor({ fastMode: true, maxDetectedFaces: 20 })
    return (await detector.detect(img)).length
  } catch { return null }
}

export function buildPeople(items: MemoryItem[]): PersonCluster[] {
  const map=new Map<string,string[]>()
  items.forEach(i => (i.people || []).forEach(p => map.set(p,[...(map.get(p)||[]),i.id])))
  return [...map.entries()].map(([name,photoIds],idx)=>({
    id:`person-${idx}-${name}`, name, photoIds, count:photoIds.length,
    cover: items.find(i=>photoIds.includes(i.id))?.thumbnailUrl || items.find(i=>photoIds.includes(i.id))?.url,
  }))
}
