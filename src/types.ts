export type MemoryItem = {
  id: string
  name: string
  url: string
  thumbnailUrl?: string
  storagePath?: string
  thumbnailPath?: string
  relativePath?: string
  folderPath?: string
  type: 'image' | 'video'
  createdAt: string
  capturedAt?: string
  favorite: boolean
  album?: string
  aiTags: string[]
  aiDescription?: string
  ocrText?: string
  size?: number
  latitude?: number
  longitude?: number
  deletedAt?: string
  duplicateOf?: string
  signature?: string
  people?: string[]
  width?: number
  height?: number
  duration?: number
}

export type Album = {
  id: string
  name: string
  emoji: string
  cover?: string
  count: number
  locked?: boolean
  pinHash?: string
  pinSalt?: string
}

export type PersonCluster = {
  id: string
  name: string
  cover?: string
  count: number
  photoIds: string[]
}

export type UserProfile = {
  id: string
  email?: string
  displayName?: string
  avatarUrl?: string
  createdAt?: string
}

export type AppPreferences = {
  autoBackup: boolean
  wifiOnly: boolean
  cacheThumbnails: boolean
  aiAutoTag: boolean
  aiOcr: boolean
  compactMode: boolean
  reducedMotion: boolean
  trashDays: number
}

export type UploadControl = {
  pause(): void
  resume(): void
  cancel(): void
  isPaused(): boolean
}
