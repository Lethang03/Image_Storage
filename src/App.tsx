import {useEffect,useMemo,useState,startTransition} from 'react'
import {Plus,Sparkles,CalendarDays,Images,ArrowRight} from 'lucide-react'
import type {Session} from '@supabase/supabase-js'
import {supabase,isSupabaseConfigured} from './lib/supabase'
import {demoAlbums,demoItems} from './lib/demo'
import type {Album,AppPreferences,MemoryItem,UserProfile} from './types'
import {loadPreferences,savePreferences} from './lib/preferences'
import Auth from './components/Auth'
import Sidebar,{type View} from './components/Sidebar'
import Header from './components/Header'
import Gallery from './components/Gallery'
import UploadModal from './components/UploadModal'
import MemoryViewer from './components/MemoryViewer'
import AIView from './components/AIView'
import {FolderView,TrashView,StorageView,MapView,PeopleView,GalaxyView,MemoriesView,PrivateAlbums} from './components/FeatureViews'
import {BackupCenter,CalendarView,CleanupView,DeviceCenter,SettingsView,StoryStudio} from './components/AdvancedViews'

export default function App(){
 const[session,setSession]=useState<Session|null>(null)
 const[demo,setDemo]=useState(!isSupabaseConfigured)
 const[loading,setLoading]=useState(isSupabaseConfigured)
 const[recovery,setRecovery]=useState(false)
 const[view,setViewRaw]=useState<View>('all')
 const[query,setQuery]=useState('')
 const[items,setItems]=useState<MemoryItem[]>(demoItems)
 const[albums]=useState<Album[]>(demoAlbums)
 const[uploadOpen,setUploadOpen]=useState(false)
 const[selected,setSelected]=useState<MemoryItem|null>(null)
 const[preferences,setPreferences]=useState<AppPreferences>(()=>loadPreferences())

 function setView(v:View){ startTransition(()=>setViewRaw(v)) }
 function updatePreferences(p:AppPreferences){ setPreferences(p); savePreferences(p); document.documentElement.dataset.compact=p.compactMode?'1':'0'; document.documentElement.dataset.motion=p.reducedMotion?'reduced':'full' }

 const profile:UserProfile={
   id:session?.user.id||'demo',
   email:session?.user.email||'demo@memoryvault.local',
   displayName:String(session?.user.user_metadata?.display_name||session?.user.email?.split('@')[0]||'Demo User'),
   createdAt:session?.user.created_at,
 }

 useEffect(()=>{updatePreferences(loadPreferences())},[])

 useEffect(()=>{
   if(!supabase){setLoading(false);return}
   supabase.auth.getSession().then(({data})=>{
     setSession(data.session);setLoading(false)
     if(data.session){setDemo(false);loadPhotos()}
   })
   const{data:l}=supabase.auth.onAuthStateChange((event,s)=>{
     setSession(s)
     if(event==='PASSWORD_RECOVERY') setRecovery(true)
     if(s){setDemo(false);loadPhotos()}
   })
   return()=>l.subscription.unsubscribe()
 },[])

 async function loadPhotos(){
   if(!supabase)return
   const r=await supabase.from('photos').select('*').order('created_at',{ascending:false})
   if(r.error)return
   const mapped=await Promise.all(r.data.map(async row=>{
     const s=await supabase!.storage.from('memories').createSignedUrl(row.storage_path,86400)
     const t=row.thumbnail_path?await supabase!.storage.from('memories').createSignedUrl(row.thumbnail_path,86400):null
     return{
       id:row.id,name:row.name,storagePath:row.storage_path,thumbnailPath:row.thumbnail_path,
       url:s.data?.signedUrl||'',thumbnailUrl:t?.data?.signedUrl||s.data?.signedUrl||'',
       type:row.media_type,createdAt:row.created_at,capturedAt:row.captured_at,favorite:row.favorite,
       aiTags:row.ai_tags||[],aiDescription:row.ai_description||'',ocrText:row.ocr_text||'',
       size:row.size_bytes,relativePath:row.relative_path,folderPath:row.folder_path,
       latitude:row.latitude,longitude:row.longitude,deletedAt:row.deleted_at,signature:row.signature,
       people:row.people||[],width:row.width,height:row.height,duration:row.duration_seconds,
     } as MemoryItem
   }))
   setItems(mapped)
 }

 async function patch(id:string,data:Record<string,unknown>){if(!demo&&supabase)await supabase.from('photos').update(data).eq('id',id)}
 async function fav(i:MemoryItem){setItems(x=>x.map(v=>v.id===i.id?{...v,favorite:!v.favorite}:v));setSelected(x=>x?.id===i.id?{...x,favorite:!x.favorite}:x);await patch(i.id,{favorite:!i.favorite})}
 async function trash(i:MemoryItem){const d=new Date().toISOString();setItems(x=>x.map(v=>v.id===i.id?{...v,deletedAt:d}:v));await patch(i.id,{deleted_at:d})}
 async function restore(i:MemoryItem){setItems(x=>x.map(v=>v.id===i.id?{...v,deletedAt:undefined}:v));await patch(i.id,{deleted_at:null})}
 async function purge(i:MemoryItem){if(!confirm('Xóa vĩnh viễn file này?'))return;if(!demo&&supabase){if(i.storagePath)await supabase.storage.from('memories').remove([i.storagePath,...(i.thumbnailPath?[i.thumbnailPath]:[])]);await supabase.from('photos').delete().eq('id',i.id)}setItems(x=>x.filter(v=>v.id!==i.id))}
 async function assign(i:MemoryItem,name:string){const people=[...new Set([...(i.people||[]),name])];setItems(x=>x.map(v=>v.id===i.id?{...v,people}:v));await patch(i.id,{people})}

 const filtered=useMemo(()=>{
   let r=items.filter(i=>!i.deletedAt)
   if(view==='favorites')r=r.filter(i=>i.favorite)
   if(query.trim()){
     const q=query.toLowerCase()
     r=r.filter(i=>[i.name,i.album,i.folderPath,i.aiDescription,i.ocrText,...i.aiTags,...(i.people||[])].filter(Boolean).join(' ').toLowerCase().includes(q))
   }
   return r
 },[items,view,query])

 const grouped=useMemo(()=>{
   const m=new Map<string,MemoryItem[]>()
   filtered.forEach(i=>{const label=new Date(i.capturedAt||i.createdAt).toLocaleDateString('vi-VN',{month:'long',year:'numeric'});m.set(label,[...(m.get(label)||[]),i])})
   return[...m.entries()]
 },[filtered])

 if(loading)return <div className="loading-screen"><Sparkles className="spin"/>Đang mở kho...</div>
 if(recovery)return <Auth forceRecovery onDemo={()=>{}}/>
 if(!demo&&!session)return <Auth onDemo={()=>{setDemo(true);setItems(demoItems)}}/>

 async function logout(){if(!demo&&supabase)await supabase.auth.signOut();setSession(null);setDemo(isSupabaseConfigured?false:true);setItems(demoItems)}

 let content:React.ReactNode
 if(view==='ai') content=<AIView items={filtered} onOpen={setSelected} onFavorite={fav}/>
 else if(view==='folders') content=<FolderView items={items} onOpen={setSelected} onFavorite={fav}/>
 else if(view==='people') content=<PeopleView items={items} onOpen={setSelected} onFavorite={fav} onAssign={assign}/>
 else if(view==='trash') content=<TrashView items={items} onOpen={setSelected} onFavorite={fav} onRestore={restore} onPurge={purge}/>
 else if(view==='storage') content=<StorageView items={items}/>
 else if(view==='map') content=<MapView items={items} onOpen={setSelected} onFavorite={fav}/>
 else if(view==='galaxy') content=<GalaxyView items={items} onOpen={setSelected} onFavorite={fav}/>
 else if(view==='calendar') content=<CalendarView items={items} onOpen={setSelected} onFavorite={fav}/>
 else if(view==='cleanup') content=<CleanupView items={items} onOpen={setSelected}/>
 else if(view==='stories') content=<StoryStudio items={items} onOpen={setSelected}/>
 else if(view==='backup') content=<BackupCenter/>
 else if(view==='devices') content=<DeviceCenter profile={profile}/>
 else if(view==='settings') content=<SettingsView preferences={preferences} onChange={updatePreferences} profile={profile}/>
 else if(view==='albums') content=<><div className="page-heading"><div><span className="eyebrow">PRIVATE COLLECTIONS</span><h1>Album của bạn</h1><p>Album thường hoặc khóa thêm bằng PIN.</p></div><button className="secondary-btn"><Plus/> Album mới</button></div><PrivateAlbums albums={albums} onOpen={()=>{}}/></>
 else if(view==='timeline') content=<><div className="page-heading"><div><span className="eyebrow">YOUR STORY</span><h1>Dòng thời gian</h1></div></div>{grouped.map(([m,g])=><section className="timeline" key={m}><div className="timeline-label"><CalendarDays/><h2>{m}</h2><span>{g.length}</span></div><Gallery items={g} onOpen={setSelected} onFavorite={fav} onTrash={trash}/></section>)}</>
 else content=<>
   <section className="memory-hero glass-soft"><div><span className="eyebrow"><Sparkles/> MEMORY OS V3</span><h1>Toàn bộ ký ức.<br/>Một nơi duy nhất.</h1><p>Ảnh, video, AI, backup và bảo mật theo tài khoản.</p><button className="hero-link" onClick={()=>setView('ai')}>Hỏi Memory AI <ArrowRight/></button></div><div className="hero-stack">{filtered.slice(0,3).map((i,idx)=><img key={i.id} src={i.thumbnailUrl||i.url} style={{'--r':`${(idx-1)*7}deg`,'--x':`${(idx-1)*50}px`} as React.CSSProperties}/>)}</div></section>
   <MemoriesView items={filtered} onOpen={setSelected}/>
   <div className="section-block"><div className="section-title"><div><h2>{view==='favorites'?'Ảnh yêu thích':'Tất cả ký ức'}</h2><p>{filtered.length} mục</p></div><div className="tiny-stat"><Images/>{filtered.length}</div></div><Gallery items={filtered} onOpen={setSelected} onFavorite={fav} onTrash={trash}/></div>
 </>

 return <div className="app-shell">
   <Sidebar view={view} onView={setView} onLogout={logout} demo={demo}/>
   <main className="main"><Header query={query} onQuery={setQuery} onUpload={()=>setUploadOpen(true)} demo={demo}/><div className="content">{content}</div></main>
   {uploadOpen&&<UploadModal demo={demo} userId={session?.user.id} onClose={()=>setUploadOpen(false)} onAdded={n=>setItems(p=>[...n,...p])}/>}
   {selected&&<MemoryViewer item={selected} onClose={()=>setSelected(null)} onFavorite={fav}/>}
 </div>
}
