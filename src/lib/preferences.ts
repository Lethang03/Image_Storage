import type { AppPreferences } from '../types'

export const defaultPreferences: AppPreferences = {
  autoBackup: false,
  wifiOnly: true,
  cacheThumbnails: true,
  aiAutoTag: true,
  aiOcr: false,
  compactMode: false,
  reducedMotion: false,
  trashDays: 30,
}

const KEY = 'memoryvault.preferences.v3'

export function loadPreferences(): AppPreferences {
  try {
    return { ...defaultPreferences, ...JSON.parse(localStorage.getItem(KEY) || '{}') }
  } catch {
    return defaultPreferences
  }
}

export function savePreferences(value: AppPreferences) {
  localStorage.setItem(KEY, JSON.stringify(value))
}

export async function requestPersistentStorage() {
  if (!navigator.storage?.persist) return false
  return navigator.storage.persist()
}
