import { DEFAULT_CONFIG, GameConfig, MediaItem, MediaKind } from '../types/game';

const DB_NAME = 'painter-birthday-media-db';
const DB_VERSION = 1;
const STORE_NAME = 'config-store';
const CONFIG_KEY = 'game-config-v1';
const META_LS_KEY = 'painter-birthday-meta-v1';

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

const COLLECTION_KEY = 'collected-easter-eggs-v1';

export async function loadGameConfig(): Promise<GameConfig> {
  try {
    const db = await openDB();
    const result = await new Promise<GameConfig | null>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(CONFIG_KEY);
      req.onsuccess = () => resolve((req.result as GameConfig) || null);
      req.onerror = () => reject(req.error);
    });
    if (result) {
      return {
        ...DEFAULT_CONFIG,
        ...result,
        birthdayBoyName: result.birthdayBoyName?.trim() || DEFAULT_CONFIG.birthdayBoyName,
        birthdayPhotos: Array.isArray(result.birthdayPhotos) ? result.birthdayPhotos : [],
        hiddenPhotoCountPerLevel: {
          ...DEFAULT_CONFIG.hiddenPhotoCountPerLevel,
          ...(result.hiddenPhotoCountPerLevel || {}),
        },
      };
    }
  } catch {
    // Fallback to localStorage metadata if IndexedDB is blocked
  }

  try {
    const raw = localStorage.getItem(META_LS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<GameConfig>;
      return {
        ...DEFAULT_CONFIG,
        ...parsed,
        hiddenPhotoCountPerLevel: {
          ...DEFAULT_CONFIG.hiddenPhotoCountPerLevel,
          ...(parsed.hiddenPhotoCountPerLevel || {}),
        },
      };
    }
  } catch {
    // Ignore storage parse error
  }

  return { ...DEFAULT_CONFIG };
}

export async function loadCollectedIdsFromDB(): Promise<string[] | null> {
  try {
    const db = await openDB();
    return await new Promise<string[] | null>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(COLLECTION_KEY);
      req.onsuccess = () => resolve(Array.isArray(req.result) ? (req.result as string[]) : null);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return null;
  }
}

export async function saveCollectedIdsToDB(ids: string[]): Promise<void> {
  try {
    const db = await openDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.put(ids, COLLECTION_KEY);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch {
    // Fallback handled by localStorage progressStorage
  }
}

export async function saveGameConfig(config: GameConfig): Promise<void> {
  try {
    const db = await openDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.put(config, CONFIG_KEY);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch {
    // Fallback to localStorage for smaller settings
    try {
      localStorage.setItem(
        META_LS_KEY,
        JSON.stringify({ birthdayBoyName: config.birthdayBoyName })
      );
    } catch {
      // Ignore quota errors
    }
  }
}

export async function resetGameConfig(): Promise<GameConfig> {
  const fresh = { ...DEFAULT_CONFIG };
  await saveGameConfig(fresh);
  try {
    localStorage.removeItem(META_LS_KEY);
  } catch {
    // Ignore
  }
  return fresh;
}

export function detectMediaKind(mimeType: string, fileName: string): MediaKind {
  const lower = fileName.toLowerCase();
  if (mimeType.startsWith('video/') || /\.(mp4|webm|mov|m4v)$/.test(lower)) {
    return 'video';
  }
  if (mimeType.startsWith('audio/') || /\.(mp3|wav|ogg|m4a|aac)$/.test(lower)) {
    return 'audio';
  }
  return 'image';
}

export function fileToMediaItem(file: File, caption = ''): Promise<MediaItem> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      resolve({
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        name: file.name,
        kind: detectMediaKind(file.type, file.name),
        mimeType: file.type || 'application/octet-stream',
        dataUrl,
        caption,
      });
    };
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}
