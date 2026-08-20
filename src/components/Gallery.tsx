import { memo, useEffect, useRef, useState } from 'react'
import { Heart, MoreHorizontal, Play, Trash2 } from 'lucide-react'
import type { MemoryItem } from '../types'

type Props = {
  items: MemoryItem[]
  onOpen: (item: MemoryItem) => void
  onFavorite: (item: MemoryItem) => void
  onTrash?: (item: MemoryItem) => void
}

const Card = memo(function Card({ item, index, onOpen, onFavorite, onTrash }: {
  item: MemoryItem; index: number; onOpen:(i:MemoryItem)=>void; onFavorite:(i:MemoryItem)=>void; onTrash?: (i:MemoryItem)=>void
}) {
  return <article className={`memory-card card-${index % 5}`} onClick={() => onOpen(item)}>
    {item.type === 'video'
      ? <video src={item.thumbnailUrl ? undefined : item.url} poster={item.thumbnailUrl} muted preload="none"/>
      : <img src={item.thumbnailUrl || item.url} alt={item.aiDescription || item.name} loading="lazy" decoding="async"/>
    }
    <div className="card-shade"/>
    {item.type === 'video' && <span className="play-badge"><Play size={15} fill="currentColor"/></span>}
    <div className="card-top">
      <button className={item.favorite ? 'heart active' : 'heart'} onClick={e => { e.stopPropagation(); onFavorite(item) }}>
        <Heart size={18} fill={item.favorite ? 'currentColor' : 'none'}/>
      </button>
      <div className="card-top-right">
        {onTrash && <button className="heart" onClick={e=>{e.stopPropagation();onTrash(item)}}><Trash2 size={16}/></button>}
        <button className="heart"><MoreHorizontal size={18}/></button>
      </div>
    </div>
    <div className="card-bottom">
      <strong>{item.album || item.folderPath?.split('/').pop() || 'Ký ức'}</strong>
      <span>{new Date(item.capturedAt || item.createdAt).toLocaleDateString('vi-VN', { day:'2-digit', month:'short', year:'numeric' })}</span>
    </div>
  </article>
})

export default function Gallery({ items, onOpen, onFavorite, onTrash }: Props) {
  const [limit,setLimit]=useState(60)
  const sentinel=useRef<HTMLDivElement>(null)
  useEffect(()=>setLimit(60),[items])
  useEffect(()=>{
    const el=sentinel.current
    if(!el || limit>=items.length) return
    const observer=new IntersectionObserver(entries=>{
      if(entries.some(e=>e.isIntersecting)) setLimit(v=>Math.min(items.length,v+40))
    },{rootMargin:'700px'})
    observer.observe(el)
    return()=>observer.disconnect()
  },[limit,items.length])

  if (!items.length) return <div className="empty-state"><div>🌙</div><h3>Chưa có ký ức phù hợp</h3><p>Thử tìm từ khóa khác hoặc tải ảnh mới lên.</p></div>

  return <>
    <div className="masonry">{items.slice(0,limit).map((item,index)=><Card key={item.id} item={item} index={index} onOpen={onOpen} onFavorite={onFavorite} onTrash={onTrash}/>)}</div>
    {limit<items.length&&<div ref={sentinel} className="gallery-sentinel"><span className="mini-loader"/> Đang nạp thêm…</div>}
  </>
}
