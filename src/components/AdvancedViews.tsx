import { useMemo, useState } from 'react'
import {
  ArchiveRestore, CalendarDays, Camera, Check, Cloud, Copy, DatabaseBackup,
  FileImage, Film, HardDrive, KeyRound, Laptop, LockKeyhole, MonitorSmartphone,
  RefreshCw, ScanText, ShieldCheck, Smartphone, Sparkles, Trash2, WandSparkles,
  Wifi, Zap
} from 'lucide-react'
import type { AppPreferences, MemoryItem, UserProfile } from '../types'
import { createMemoryStory } from '../lib/api'
import { requestPersistentStorage } from '../lib/preferences'
import Gallery from './Gallery'

type Common = { items: MemoryItem[]; onOpen: (i: MemoryItem) => void; onFavorite: (i: MemoryItem) => void }

export function CalendarView(p: Common) {
  const [selectedDate, setSelectedDate] = useState<string | null>(null)
  const groups = useMemo(() => {
    const map = new Map<string, MemoryItem[]>()
    p.items.filter(i => !i.deletedAt).forEach(i => {
      const d = new Date(i.capturedAt || i.createdAt)
      const key = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`
      map.set(key, [...(map.get(key) || []), i])
    })
    return [...map.entries()].sort((a,b) => b[0].localeCompare(a[0]))
  }, [p.items])
  const selected = groups.find(([k]) => k === selectedDate)?.[1] || []
  return <>
    <div className="page-heading"><div><span className="eyebrow">CALENDAR</span><h1>Lịch ký ức</h1><p>Xem nhanh ngày nào bạn đã chụp ảnh hoặc quay video.</p></div></div>
    <div className="calendar-grid-v3">
      {groups.slice(0,90).map(([date, items]) => <button key={date} className={selectedDate===date?'calendar-day active':'calendar-day'} onClick={() => setSelectedDate(date)}>
        <span>{new Date(date+'T12:00:00').toLocaleDateString('vi-VN',{day:'2-digit',month:'short'})}</span>
        <img src={items[0].thumbnailUrl || items[0].url}/>
        <b>{items.length}</b>
      </button>)}
    </div>
    {selectedDate && <div className="section-block"><div className="section-title"><div><h2>{new Date(selectedDate+'T12:00:00').toLocaleDateString('vi-VN',{dateStyle:'full'})}</h2><p>{selected.length} ký ức</p></div></div><Gallery items={selected} onOpen={p.onOpen} onFavorite={p.onFavorite}/></div>}
  </>
}

export function CleanupView({ items, onOpen }: { items: MemoryItem[]; onOpen: (i: MemoryItem) => void }) {
  const active = items.filter(i => !i.deletedAt)
  const duplicateGroups = useMemo(() => {
    const map = new Map<string, MemoryItem[]>()
    active.filter(i => i.signature).forEach(i => map.set(i.signature!, [...(map.get(i.signature!) || []), i]))
    return [...map.values()].filter(g => g.length > 1)
  }, [items])
  const large = [...active].filter(i => (i.size || 0) > 100 * 1024 * 1024).sort((a,b)=>(b.size||0)-(a.size||0))
  const screenshots = active.filter(i => /screenshot|screen shot|ảnh chụp màn hình/i.test([i.name,...i.aiTags].join(' ')))
  const withoutAI = active.filter(i => !i.aiDescription && !i.aiTags.length)
  const reclaim = duplicateGroups.reduce((sum,g)=>sum+g.slice(1).reduce((n,i)=>n+(i.size||0),0),0)
  const fmt=(n:number)=>n>1073741824?`${(n/1073741824).toFixed(2)} GB`:`${(n/1048576).toFixed(1)} MB`
  const cards = [
    { icon:<ArchiveRestore/>, title:'Bản trùng', value:`${duplicateGroups.reduce((n,g)=>n+g.length-1,0)} file`, sub:`Có thể thu hồi ~${fmt(reclaim)}`, items:duplicateGroups.flatMap(g=>g.slice(1)) },
    { icon:<Film/>, title:'Video lớn', value:`${large.length} file`, sub:'Trên 100 MB', items:large },
    { icon:<FileImage/>, title:'Screenshots', value:`${screenshots.length} ảnh`, sub:'Dọn ảnh chụp màn hình cũ', items:screenshots },
    { icon:<Sparkles/>, title:'Chưa phân tích AI', value:`${withoutAI.length} file`, sub:'Có thể bổ sung tag/OCR', items:withoutAI },
  ]
  return <>
    <div className="page-heading"><div><span className="eyebrow">SMART CLEANUP</span><h1>Dọn kho thông minh</h1><p>Tìm nơi đang tốn dung lượng mà không phải lục thủ công.</p></div></div>
    <div className="cleanup-grid">{cards.map((c,idx)=><section className="cleanup-card glass-soft" key={c.title}><div className="cleanup-icon">{c.icon}</div><div><span>{c.title}</span><strong>{c.value}</strong><small>{c.sub}</small></div><div className="cleanup-preview">{c.items.slice(0,4).map(i=><button key={i.id} onClick={()=>onOpen(i)}><img src={i.thumbnailUrl||i.url}/></button>)}</div><button className="secondary-btn cleanup-action" disabled={!c.items.length}>Xem {c.items.length ? c.items.length : ''}</button></section>)}</div>
  </>
}

export function StoryStudio({ items, onOpen }: { items: MemoryItem[]; onOpen: (i: MemoryItem) => void }) {
  const candidates = items.filter(i => !i.deletedAt).slice(0,24)
  const [selected,setSelected] = useState<string[]>(candidates.slice(0,8).map(i=>i.id))
  const [story,setStory] = useState<{title:string;story:string;highlights:string[]}|null>(null)
  const [busy,setBusy] = useState(false)
  async function generate(){
    setBusy(true)
    try {
      const chosen = candidates.filter(i=>selected.includes(i.id))
      const result = await createMemoryStory(chosen.map(i=>({date:i.capturedAt||i.createdAt,description:i.aiDescription,tags:i.aiTags,people:i.people,folder:i.folderPath})))
      setStory(result)
    } catch {
      setStory({title:'Một chương ký ức',story:'Bật backend AI để MemoryVault viết recap tự động dựa trên ảnh bạn chọn.',highlights:['Timeline','Khoảnh khắc','Những người xuất hiện']})
    } finally { setBusy(false) }
  }
  return <>
    <div className="page-heading"><div><span className="eyebrow">AI STORY STUDIO</span><h1>Kể lại một câu chuyện.</h1><p>Chọn vài khoảnh khắc, Memory AI sẽ biến chúng thành một recap ngắn.</p></div><button className="primary-btn" onClick={generate} disabled={busy||!selected.length}><WandSparkles size={17}/>{busy?'Đang tạo...':'Tạo story'}</button></div>
    <div className="story-picker">{candidates.map(i=><button key={i.id} className={selected.includes(i.id)?'selected':''} onClick={()=>setSelected(x=>x.includes(i.id)?x.filter(id=>id!==i.id):[...x,i.id])}><img src={i.thumbnailUrl||i.url}/>{selected.includes(i.id)&&<span><Check/></span>}</button>)}</div>
    {story&&<article className="story-result glass-soft"><span className="eyebrow"><Sparkles size={14}/> GENERATED MEMORY</span><h2>{story.title}</h2><p>{story.story}</p><div className="story-tags">{story.highlights.map(h=><span key={h}>{h}</span>)}</div></article>}
  </>
}

export function BackupCenter() {
  const [persisted,setPersisted]=useState<boolean|null>(null)
  async function persist(){ setPersisted(await requestPersistentStorage()) }
  return <>
    <div className="page-heading"><div><span className="eyebrow">BACKUP CENTER</span><h1>Backup & Sync</h1><p>Một nơi kiểm soát PWA cache, desktop sync và kế hoạch backup.</p></div></div>
    <div className="backup-grid">
      <section className="backup-card glass-soft"><Smartphone/><div><strong>Điện thoại / PWA</strong><span>Thumbnail đã xem có thể cache offline.</span></div><button className="secondary-btn" onClick={persist}>{persisted===true?'Đã ưu tiên lưu trữ':persisted===false?'Trình duyệt từ chối':'Ưu tiên offline storage'}</button></section>
      <section className="backup-card glass-soft"><Laptop/><div><strong>Desktop Sync</strong><span>Companion script theo dõi folder trên máy tính.</span></div><code>npm run sync</code></section>
      <section className="backup-card glass-soft"><Cloud/><div><strong>Cloud Backup</strong><span>Supabase Storage private + RLS theo tài khoản.</span></div><span className="status-good">● Đã sẵn sàng</span></section>
      <section className="backup-card glass-soft"><DatabaseBackup/><div><strong>Multi-cloud / NAS</strong><span>Kiến trúc sẵn sàng mở rộng sang S3/R2/NAS.</span></div><span className="status-muted">Adapter tiếp theo</span></section>
    </div>
  </>
}

export function DeviceCenter({ profile }: { profile: UserProfile }) {
  const ua = navigator.userAgent
  const mobile = /Android|iPhone|iPad/i.test(ua)
  return <>
    <div className="page-heading"><div><span className="eyebrow">SECURITY</span><h1>Thiết bị & bảo mật</h1><p>Kiểm tra phiên hiện tại và các lớp bảo vệ của tài khoản.</p></div></div>
    <div className="security-panel glass-soft">
      <div className="device-current"><div className="device-icon">{mobile?<Smartphone/>:<MonitorSmartphone/>}</div><div><strong>{mobile?'Thiết bị di động':'Máy tính hiện tại'}</strong><span>{profile.email}</span><small>{navigator.platform || 'Browser'} • Đang hoạt động</small></div><i>Thiết bị này</i></div>
      <div className="security-list">
        <div><ShieldCheck/><span><strong>Row Level Security</strong><small>Dữ liệu bị giới hạn theo user_id.</small></span><b>ON</b></div>
        <div><KeyRound/><span><strong>Khôi phục mật khẩu</strong><small>Flow email recovery từ Supabase Auth.</small></span><b>ON</b></div>
        <div><LockKeyhole/><span><strong>Private Album PIN</strong><small>Lớp khóa bổ sung cho album nhạy cảm.</small></span><b>ON</b></div>
      </div>
    </div>
  </>
}

export function SettingsView({ preferences, onChange, profile }: {
  preferences: AppPreferences
  onChange: (p: AppPreferences) => void
  profile: UserProfile
}) {
  function toggle(key: keyof AppPreferences) {
    const val = preferences[key]
    if (typeof val === 'boolean') onChange({ ...preferences, [key]: !val })
  }
  const rows: {key:keyof AppPreferences;icon:React.ReactNode;title:string;sub:string}[] = [
    {key:'autoBackup',icon:<Cloud/>,title:'Auto Backup',sub:'Tự chuẩn bị đồng bộ media mới khi app hỗ trợ background task.'},
    {key:'wifiOnly',icon:<Wifi/>,title:'Chỉ backup qua Wi‑Fi',sub:'Hạn chế sử dụng dữ liệu di động.'},
    {key:'cacheThumbnails',icon:<Zap/>,title:'Offline thumbnail cache',sub:'Giữ thumbnail đã xem để mở lại nhanh hơn.'},
    {key:'aiAutoTag',icon:<Sparkles/>,title:'AI Auto Tagging',sub:'Phân tích mô tả và tag khi upload ảnh.'},
    {key:'aiOcr',icon:<ScanText/>,title:'OCR Search',sub:'Đọc chữ trong ảnh để có thể tìm kiếm.'},
    {key:'compactMode',icon:<HardDrive/>,title:'Compact Gallery',sub:'Hiển thị nhiều ảnh hơn trên cùng màn hình.'},
    {key:'reducedMotion',icon:<RefreshCw/>,title:'Giảm animation',sub:'Giúp máy cấu hình thấp dùng mượt hơn.'},
  ]
  return <>
    <div className="page-heading"><div><span className="eyebrow">SETTINGS</span><h1>Cài đặt MemoryVault</h1><p>{profile.displayName || profile.email}</p></div></div>
    <div className="settings-layout">
      <section className="settings-card glass-soft"><h3>Trải nghiệm & AI</h3>{rows.map(r=><button className="setting-row" key={String(r.key)} onClick={()=>toggle(r.key)}><span className="setting-icon">{r.icon}</span><span><strong>{r.title}</strong><small>{r.sub}</small></span><i className={preferences[r.key]?'switch on':'switch'}><em/></i></button>)}</section>
      <section className="settings-card glass-soft"><h3>Tài khoản</h3><div className="account-summary"><div className="account-avatar">{(profile.displayName||profile.email||'M')[0].toUpperCase()}</div><div><strong>{profile.displayName||'MemoryVault User'}</strong><span>{profile.email}</span></div></div><p className="settings-note">Profile, ảnh, album và metadata được tách theo tài khoản. Khi đăng xuất, session hiện tại sẽ bị đóng.</p></section>
    </div>
  </>
}
