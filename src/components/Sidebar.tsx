import {
  Images,Heart,FolderHeart,Sparkles,Clock3,Settings,Cloud,LogOut,Users,Trash2,
  BarChart3,FolderTree,MapPinned,Orbit,CalendarDays,WandSparkles,ShieldCheck,
  DatabaseBackup,ScanLine
} from 'lucide-react'

export type View =
  'all'|'favorites'|'albums'|'ai'|'timeline'|'people'|'trash'|'storage'|
  'folders'|'map'|'galaxy'|'calendar'|'cleanup'|'stories'|'backup'|'devices'|'settings'

type Props={view:View;onView:(v:View)=>void;onLogout:()=>void;demo:boolean}

export default function Sidebar({view,onView,onLogout,demo}:Props){
 const items:any[]=[
  ['all',Images,'Tất cả'],
  ['folders',FolderTree,'Folder'],
  ['people',Users,'People'],
  ['albums',FolderHeart,'Album'],
  ['ai',Sparkles,'AI Search'],
  ['calendar',CalendarDays,'Calendar'],
  ['map',MapPinned,'Map'],
  ['timeline',Clock3,'Timeline'],
  ['galaxy',Orbit,'Galaxy'],
  ['stories',WandSparkles,'AI Stories'],
  ['cleanup',ScanLine,'Smart Cleanup'],
  ['favorites',Heart,'Yêu thích'],
  ['trash',Trash2,'Trash'],
  ['storage',BarChart3,'Storage'],
  ['backup',DatabaseBackup,'Backup'],
  ['devices',ShieldCheck,'Security'],
  ['settings',Settings,'Cài đặt'],
 ]
 return <aside className="sidebar">
   <div className="brand"><div className="brand-icon"><Sparkles size={20}/></div><div><strong>MemoryVault</strong><span>AI</span></div></div>
   <nav className="nav-scroll">{items.map(([id,I,label])=><button key={id} className={view===id?'nav-item active':'nav-item'} onClick={()=>onView(id)}><I size={18}/><span>{label}</span></button>)}</nav>
   <div className="storage-card glass-soft"><div className="storage-head"><Cloud size={17}/><strong>{demo?'Demo storage':'Private storage'}</strong></div><div className="meter"><span style={{width:demo?'34%':'8%'}}/></div><small>PWA + Cloud Sync</small></div>
   <div className="sidebar-bottom"><button className="nav-item danger" onClick={onLogout}><LogOut size={18}/><span>Đăng xuất</span></button></div>
 </aside>
}
