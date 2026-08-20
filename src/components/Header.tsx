import { Search, Upload, Bell, Sparkles } from 'lucide-react'

type Props = {
  query: string
  onQuery: (v: string) => void
  onUpload: () => void
  demo: boolean
}

export default function Header({ query, onQuery, onUpload, demo }: Props) {
  return (
    <header className="topbar">
      <div className="searchbox">
        <Search size={18}/>
        <input value={query} onChange={e => onQuery(e.target.value)} placeholder="Tìm biển, hoàng hôn, chuyến đi..." />
        <kbd>⌘ K</kbd>
      </div>
      <div className="top-actions">
        {demo && <span className="demo-pill"><Sparkles size={14}/> DEMO</span>}
        <button className="icon-btn"><Bell size={18}/></button>
        <button className="primary-btn" onClick={onUpload}><Upload size={17}/> Tải lên</button>
      </div>
    </header>
  )
}
