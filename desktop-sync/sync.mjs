import 'dotenv/config'
import chokidar from 'chokidar'
import fs from 'node:fs/promises'
import path from 'node:path'
import {createClient} from '@supabase/supabase-js'
const url=process.env.VITE_SUPABASE_URL,key=process.env.VITE_SUPABASE_PUBLISHABLE_KEY,folder=process.env.SYNC_FOLDER,email=process.env.SYNC_EMAIL,password=process.env.SYNC_PASSWORD
if(!url||!key||!folder||!email||!password){console.error('Thiếu VITE_SUPABASE_URL, VITE_SUPABASE_PUBLISHABLE_KEY, SYNC_FOLDER, SYNC_EMAIL, SYNC_PASSWORD');process.exit(1)}
const sb=createClient(url,key);const {data,error}=await sb.auth.signInWithPassword({email,password});if(error)throw error;const uid=data.user.id
const ok=new Set(['.jpg','.jpeg','.png','.webp','.gif','.heic','.mp4','.mov','.m4v','.webm'])
async function upload(fp){const ext=path.extname(fp).toLowerCase();if(!ok.has(ext))return;const rel=path.relative(folder,fp).replaceAll('\\','/');const bytes=await fs.readFile(fp);const obj=`${uid}/desktop-sync/${rel}`;const {error}=await sb.storage.from('memories').upload(obj,bytes,{upsert:true});if(error)return console.error('Upload lỗi',rel,error.message);await sb.from('photos').upsert({user_id:uid,name:path.basename(fp),storage_path:obj,relative_path:rel,folder_path:path.dirname(rel).replaceAll('\\','/'),media_type:['.mp4','.mov','.m4v','.webm'].includes(ext)?'video':'image',size_bytes:bytes.byteLength},{onConflict:'storage_path'});console.log('✓',rel)}
console.log('MemoryVault Desktop Sync:',folder);chokidar.watch(folder,{ignoreInitial:false,awaitWriteFinish:{stabilityThreshold:1800,pollInterval:200}}).on('add',upload).on('change',upload)
