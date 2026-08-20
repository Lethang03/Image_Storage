import { X, Heart, Download, Sparkles, CalendarDays, Folder, Trash2 } from 'lucide-react'
import type { MemoryItem } from '../types'

type Props = { item: MemoryItem; onClose: () => void; onFavorite: (i: MemoryItem) => void }

export default function MemoryViewer({ item, onClose, onFavorite }: Props) {
  return (
    <div className="viewer">
      <button className="viewer-close icon-btn" onClick={onClose}><X size={22}/></button>
      <div className="viewer-media">
        {item.type === 'video' ? <video src={item.url} controls autoPlay/> : <img src={item.url} alt={item.name}/>}
      </div>
      <aside className="viewer-info">
        <div className="viewer-actions">
          <button className="icon-btn" onClick={() => onFavorite(item)}><Heart size={19} fill={item.favorite ? 'currentColor' : 'none'}/></button>
          <a className="icon-btn" href={item.url} download={item.name}><Download size={19}/></a>
          <button className="icon-btn danger"><Trash2 size={19}/></button>
        </div>
        <h2>{item.name}</h2>
        <div className="meta-row"><CalendarDays size={17}/><span>{new Date(item.createdAt).toLocaleString('vi-VN')}</span></div>
        <div className="meta-row"><Folder size={17}/><span>{item.album || 'Chưa có album'}</span></div>

        <div className="ai-panel">
          <div className="ai-title"><Sparkles size={17}/><strong>AI hiểu bức ảnh này</strong></div>
          <p>{item.aiDescription || 'Chưa có mô tả AI cho file này.'}</p>
          <div className="tags">{item.aiTags.map(t => <span key={t}>#{t}</span>)}</div>
        </div>
      </aside>
    </div>
  )
}
