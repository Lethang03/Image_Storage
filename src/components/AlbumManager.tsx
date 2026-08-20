import { useEffect, useMemo, useState } from 'react'
import {
  Check, ChevronLeft, ImagePlus, LockKeyhole, Plus, Save, Trash2,
  UnlockKeyhole, X
} from 'lucide-react'
import { supabase } from '../lib/supabase'
import type { Album, MemoryItem } from '../types'
import Gallery from './Gallery'

type AlbumRow = Album & {
  userId?: string
  photoIds: string[]
  createdAt?: string
}

type Props = {
  items: MemoryItem[]
  demo: boolean
  userId?: string
  onOpenPhoto: (item: MemoryItem) => void
  onFavorite: (item: MemoryItem) => void
}

function bytesToHex(bytes: Uint8Array) {
  return Array.from(bytes).map(b => b.toString(16).padStart(2, '0')).join('')
}

function hexToBytes(hex: string) {
  const out = new Uint8Array(hex.length / 2)
  for (let i = 0; i < out.length; i++) out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16)
  return out
}

async function makePin(pin: string, saltHex?: string) {
  const enc = new TextEncoder()
  const salt = saltHex ? hexToBytes(saltHex) : crypto.getRandomValues(new Uint8Array(16))
  const key = await crypto.subtle.importKey('raw', enc.encode(pin), 'PBKDF2', false, ['deriveBits'])
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt, iterations: 120000, hash: 'SHA-256' },
    key,
    256,
  )
  return {
    hash: bytesToHex(new Uint8Array(bits)),
    salt: bytesToHex(salt),
  }
}

export default function AlbumManager({
  items,
  demo,
  userId,
  onOpenPhoto,
  onFavorite,
}: Props) {
  const activeItems = useMemo(() => items.filter(i => !i.deletedAt), [items])
  const [albums, setAlbums] = useState<AlbumRow[]>([])
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [createOpen, setCreateOpen] = useState(false)
  const [manageOpen, setManageOpen] = useState(false)
  const [unlockId, setUnlockId] = useState<string | null>(null)
  const [unlocked, setUnlocked] = useState<Set<string>>(new Set())
  const [name, setName] = useState('')
  const [emoji, setEmoji] = useState('✨')
  const [locked, setLocked] = useState(false)
  const [pin, setPin] = useState('')
  const [unlockPin, setUnlockPin] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    void load()
  }, [demo, userId])

  async function load() {
    setError('')

    if (demo || !supabase || !userId) {
      setAlbums([
        { id: 'demo-trip', name: 'Chuyến đi', emoji: '✈️', count: 0, photoIds: activeItems.slice(0, 3).map(i => i.id) },
        { id: 'demo-calm', name: 'Bình yên', emoji: '🌿', count: 0, locked: true, pinHash: '', pinSalt: '', photoIds: activeItems.slice(3, 6).map(i => i.id) },
        { id: 'demo-moment', name: 'Khoảnh khắc', emoji: '✨', count: 0, photoIds: activeItems.slice(6, 8).map(i => i.id) },
      ].map(a => ({ ...a, count: a.photoIds.length })))
      return
    }

    const { data: albumRows, error: albumError } = await supabase
      .from('albums')
      .select('id,name,emoji,locked,pin_hash,pin_salt,created_at')
      .order('created_at', { ascending: false })

    if (albumError) {
      setError(albumError.message)
      return
    }

    const { data: links, error: linksError } = await supabase
      .from('album_photos')
      .select('album_id,photo_id')

    if (linksError) {
      setError(linksError.message)
      return
    }

    setAlbums((albumRows || []).map((a: any) => {
      const photoIds = (links || []).filter((l: any) => l.album_id === a.id).map((l: any) => l.photo_id)
      return {
        id: a.id,
        name: a.name,
        emoji: a.emoji || '✨',
        locked: Boolean(a.locked),
        pinHash: a.pin_hash || '',
        pinSalt: a.pin_salt || '',
        createdAt: a.created_at,
        count: photoIds.length,
        photoIds,
      }
    }))
  }

  function coverFor(album: AlbumRow) {
    const first = activeItems.find(i => album.photoIds.includes(i.id))
    return first?.thumbnailUrl || first?.url
  }

  async function createAlbum() {
    const clean = name.trim()
    if (!clean) {
      setError('Hãy nhập tên album.')
      return
    }
    if (locked && pin.length < 4) {
      setError('PIN cần ít nhất 4 số/ký tự.')
      return
    }

    setBusy(true)
    setError('')
    try {
      let pinHash = ''
      let pinSalt = ''
      if (locked) {
        const encoded = await makePin(pin)
        pinHash = encoded.hash
        pinSalt = encoded.salt
      }

      if (demo || !supabase || !userId) {
        const next: AlbumRow = {
          id: crypto.randomUUID(),
          name: clean,
          emoji,
          locked,
          pinHash,
          pinSalt,
          count: 0,
          photoIds: [],
          createdAt: new Date().toISOString(),
        }
        setAlbums(v => [next, ...v])
        setCreateOpen(false)
        resetCreate()
        return
      }

      const { data, error: insertError } = await supabase
        .from('albums')
        .insert({
          user_id: userId,
          name: clean,
          emoji,
          locked,
          pin_hash: pinHash || null,
          pin_salt: pinSalt || null,
        })
        .select('id,name,emoji,locked,pin_hash,pin_salt,created_at')
        .single()

      if (insertError) throw insertError

      setAlbums(v => [{
        id: data.id,
        name: data.name,
        emoji: data.emoji || '✨',
        locked: Boolean(data.locked),
        pinHash: data.pin_hash || '',
        pinSalt: data.pin_salt || '',
        count: 0,
        photoIds: [],
        createdAt: data.created_at,
      }, ...v])

      setCreateOpen(false)
      resetCreate()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Không thể tạo album.')
    } finally {
      setBusy(false)
    }
  }

  function resetCreate() {
    setName('')
    setEmoji('✨')
    setLocked(false)
    setPin('')
  }

  async function tryOpen(album: AlbumRow) {
    if (album.locked && !unlocked.has(album.id)) {
      setUnlockId(album.id)
      setUnlockPin('')
      setError('')
      return
    }
    setSelectedId(album.id)
  }

  async function unlockAlbum() {
    const album = albums.find(a => a.id === unlockId)
    if (!album) return

    if (demo && album.id === 'demo-calm' && !album.pinHash) {
      if (unlockPin !== '1234') {
        setError('PIN không đúng. Demo PIN là 1234.')
        return
      }
    } else {
      if (!album.pinHash || !album.pinSalt) {
        setError('Album chưa có PIN hợp lệ.')
        return
      }
      const attempt = await makePin(unlockPin, album.pinSalt)
      if (attempt.hash !== album.pinHash) {
        setError('PIN không đúng.')
        return
      }
    }

    setUnlocked(prev => new Set(prev).add(album.id))
    setUnlockId(null)
    setSelectedId(album.id)
    setUnlockPin('')
    setError('')
  }

  async function togglePhoto(album: AlbumRow, photo: MemoryItem) {
    const has = album.photoIds.includes(photo.id)

    setAlbums(prev => prev.map(a => {
      if (a.id !== album.id) return a
      const photoIds = has ? a.photoIds.filter(id => id !== photo.id) : [...a.photoIds, photo.id]
      return { ...a, photoIds, count: photoIds.length }
    }))

    if (demo || !supabase) return

    if (has) {
      const { error: delError } = await supabase
        .from('album_photos')
        .delete()
        .eq('album_id', album.id)
        .eq('photo_id', photo.id)
      if (delError) setError(delError.message)
    } else {
      const { error: addError } = await supabase
        .from('album_photos')
        .insert({ album_id: album.id, photo_id: photo.id })
      if (addError) setError(addError.message)
    }
  }

  async function deleteAlbum(album: AlbumRow) {
    if (!confirm(`Xóa album "${album.name}"? Ảnh gốc sẽ không bị xóa.`)) return

    if (!demo && supabase) {
      const { error: deleteError } = await supabase.from('albums').delete().eq('id', album.id)
      if (deleteError) {
        setError(deleteError.message)
        return
      }
    }

    setAlbums(v => v.filter(a => a.id !== album.id))
    setSelectedId(null)
  }

  const selected = albums.find(a => a.id === selectedId)
  const selectedPhotos = selected
    ? activeItems.filter(i => selected.photoIds.includes(i.id))
    : []

  if (selected) {
    return (
      <section>
        <div className="page-heading">
          <div>
            <button className="album-back" onClick={() => setSelectedId(null)}>
              <ChevronLeft size={17}/> Tất cả album
            </button>
            <span className="eyebrow">ALBUM</span>
            <h1>{selected.emoji} {selected.name}</h1>
            <p>{selectedPhotos.length} ảnh/video trong album.</p>
          </div>

          <div className="album-page-actions">
            <button className="secondary-btn" onClick={() => setManageOpen(true)}>
              <ImagePlus size={17}/> Thêm ảnh
            </button>
            <button className="secondary-btn album-delete" onClick={() => deleteAlbum(selected)}>
              <Trash2 size={17}/> Xóa album
            </button>
          </div>
        </div>

        <Gallery
          items={selectedPhotos}
          onOpen={onOpenPhoto}
          onFavorite={onFavorite}
        />

        {manageOpen && (
          <div className="modal-backdrop">
            <section className="modal glass album-photo-picker">
              <div className="modal-head">
                <div>
                  <h2>Chọn ảnh cho album</h2>
                  <p>Nhấn vào ảnh để thêm hoặc bỏ khỏi “{selected.name}”.</p>
                </div>
                <button className="icon-btn" onClick={() => setManageOpen(false)}><X/></button>
              </div>

              <div className="album-picker-grid">
                {activeItems.map(photo => {
                  const chosen = selected.photoIds.includes(photo.id)
                  return (
                    <button
                      key={photo.id}
                      className={chosen ? 'album-picker-item selected' : 'album-picker-item'}
                      onClick={() => togglePhoto(selected, photo)}
                    >
                      {photo.type === 'video'
                        ? <video src={photo.url} poster={photo.thumbnailUrl} muted preload="none"/>
                        : <img src={photo.thumbnailUrl || photo.url} loading="lazy"/>
                      }
                      {chosen && <span><Check size={16}/></span>}
                    </button>
                  )
                })}
              </div>

              <div className="modal-actions">
                <button className="primary-btn" onClick={() => setManageOpen(false)}>
                  <Save size={17}/> Xong
                </button>
              </div>
            </section>
          </div>
        )}
      </section>
    )
  }

  return (
    <section>
      <div className="page-heading">
        <div>
          <span className="eyebrow">PRIVATE COLLECTIONS</span>
          <h1>Album của bạn</h1>
          <p>Tạo album, thêm ảnh/video và khóa riêng bằng PIN.</p>
        </div>
        <button className="secondary-btn" onClick={() => setCreateOpen(true)}>
          <Plus size={17}/> Album mới
        </button>
      </div>

      {error && <div className="album-error">{error}</div>}

      <div className="album-grid">
        {albums.map(album => {
          const cover = coverFor(album)
          return (
            <button className="album-card album-card-button" key={album.id} onClick={() => tryOpen(album)}>
              {cover
                ? <img src={cover} alt={album.name}/>
                : <div className="empty-album-cover"><ImagePlus size={34}/></div>
              }
              <div className="album-overlay"/>
              <div className="album-content">
                <span>{album.locked ? <LockKeyhole size={22}/> : album.emoji}</span>
                <h3>{album.name}</h3>
                <p>{album.photoIds.length} mục {album.locked ? '• Đã khóa' : ''}</p>
              </div>
            </button>
          )
        })}

        <button className="new-album" onClick={() => setCreateOpen(true)}>
          <Plus size={27}/>
          <strong>Tạo album mới</strong>
          <span>Gom những khoảnh khắc cùng câu chuyện</span>
        </button>
      </div>

      {createOpen && (
        <div className="modal-backdrop">
          <section className="modal glass">
            <div className="modal-head">
              <div><h2>Album mới</h2><p>Tạo album rồi chọn ảnh/video sau.</p></div>
              <button className="icon-btn" onClick={() => setCreateOpen(false)}><X/></button>
            </div>

            <label className="album-field">
              <span>Tên album</span>
              <input value={name} onChange={e => setName(e.target.value)} placeholder="Ví dụ: Đà Nẵng 2026" autoFocus/>
            </label>

            <label className="album-field">
              <span>Emoji</span>
              <input value={emoji} onChange={e => setEmoji(e.target.value)} maxLength={4}/>
            </label>

            <label className="album-lock-toggle">
              <span><LockKeyhole size={18}/><b>Khóa album bằng PIN</b></span>
              <input type="checkbox" checked={locked} onChange={e => setLocked(e.target.checked)}/>
            </label>

            {locked && (
              <label className="album-field">
                <span>PIN</span>
                <input value={pin} onChange={e => setPin(e.target.value)} type="password" placeholder="Ít nhất 4 ký tự"/>
              </label>
            )}

            {error && <div className="album-error">{error}</div>}

            <div className="modal-actions">
              <button className="secondary-btn" onClick={() => setCreateOpen(false)}>Hủy</button>
              <button className="primary-btn" onClick={createAlbum} disabled={busy}>
                <Plus size={17}/>{busy ? 'Đang tạo...' : 'Tạo album'}
              </button>
            </div>
          </section>
        </div>
      )}

      {unlockId && (
        <div className="modal-backdrop">
          <section className="modal glass album-unlock">
            <div className="modal-head">
              <div><h2>Mở album</h2><p>Nhập PIN để tiếp tục.</p></div>
              <button className="icon-btn" onClick={() => setUnlockId(null)}><X/></button>
            </div>

            <div className="unlock-icon"><UnlockKeyhole/></div>
            <label className="album-field">
              <span>PIN album</span>
              <input
                value={unlockPin}
                onChange={e => setUnlockPin(e.target.value)}
                type="password"
                onKeyDown={e => e.key === 'Enter' && void unlockAlbum()}
                autoFocus
              />
            </label>
            {error && <div className="album-error">{error}</div>}
            <button className="primary-btn full" onClick={unlockAlbum}>Mở album</button>
          </section>
        </div>
      )}
    </section>
  )
}
