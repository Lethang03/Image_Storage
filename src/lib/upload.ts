import * as tus from 'tus-js-client'
import { supabase } from './supabase'
import type { UploadControl } from '../types'
const SIX_MB=6*1024*1024
function projectIdFromUrl(url:string){ try{return new URL(url).hostname.split('.')[0]}catch{return ''} }
export function sanitizePath(input:string){return input.split('/').filter(Boolean).map(part=>part.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^A-Za-z0-9_\-.,'!*&$@=;:+?()\s]/g,'_').replace(/\s+/g,'_')).join('/')}

export async function uploadMemoryFile(file:File, objectPath:string, onProgress?:(p:number)=>void, onControl?:(c:UploadControl)=>void){
  if(!supabase) throw new Error('Supabase chưa được cấu hình')
  if(file.size<=SIX_MB){
    let cancelled=false
    onControl?.({pause(){},resume(){},cancel(){cancelled=true},isPaused(){return false}})
    if(cancelled) throw new Error('Upload cancelled')
    const {error}=await supabase.storage.from('memories').upload(objectPath,file,{cacheControl:'3600',contentType:file.type||'application/octet-stream',upsert:false})
    if(error) throw error; onProgress?.(100); return
  }
  const {data:{session}}=await supabase.auth.getSession(); if(!session?.access_token) throw new Error('Phiên đăng nhập đã hết hạn')
  const projectId=projectIdFromUrl(import.meta.env.VITE_SUPABASE_URL||''); if(!projectId) throw new Error('VITE_SUPABASE_URL không hợp lệ')
  await new Promise<void>(async(resolve,reject)=>{
    let paused=false, cancelled=false
    const upload=new tus.Upload(file,{
      endpoint:`https://${projectId}.storage.supabase.co/storage/v1/upload/resumable`, retryDelays:[0,3000,5000,10000,20000],
      headers:{authorization:`Bearer ${session.access_token}`,'x-upsert':'false'}, uploadDataDuringCreation:true, removeFingerprintOnSuccess:true,
      metadata:{bucketName:'memories',objectName:objectPath,contentType:file.type||'application/octet-stream',cacheControl:'3600'}, chunkSize:SIX_MB,
      onError:e=>{ if(!paused&&!cancelled) reject(e) }, onProgress:(a,b)=>onProgress?.(b?(a/b)*100:0), onSuccess:()=>resolve(),
    })
    onControl?.({
      pause(){ if(!paused){paused=true; upload.abort(false).catch(()=>{})} },
      resume(){ if(paused&&!cancelled){paused=false; upload.start()} },
      cancel(){ cancelled=true; upload.abort(true).finally(()=>reject(new Error('Upload cancelled'))) },
      isPaused(){return paused}
    })
    try{const prev=await upload.findPreviousUploads(); if(prev.length) upload.resumeFromPreviousUpload(prev[0]); upload.start()}catch(e){reject(e)}
  })
}
