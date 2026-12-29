/**
 * Blue Team Sentinel — dynamic content library (IndexedDB).
 * SPDX-License-Identifier: MIT
 * Drag-and-drop uploads of books, docs, comics, videos, slides, guides and
 * stories with MIME/size validation, persistence, manifest export/import,
 * and safe removal. Works in jsdom via a pluggable factory (fake-indexeddb).
 */

export type LibraryKind = 'book' | 'doc' | 'comic' | 'video' | 'slides' | 'guide' | 'story' | 'other';

export interface LibraryEntryMeta {
  id: string;
  name: string;
  mime: string;
  size: number;      // bytes
  kind: LibraryKind;
  addedAt: string;   // ISO timestamp
}

export interface LibraryEntry extends LibraryEntryMeta {
  /** Raw bytes (persisted as ArrayBuffer — survives structuredClone everywhere). */
  data: ArrayBuffer;
}

/** Reconstruct a download-ready Blob from a stored entry. */
export function entryBlob(entry: LibraryEntry): Blob {
  return new Blob([entry.data], { type: entry.mime });
}

export const MAX_UPLOAD_BYTES = 50 * 1024 * 1024; // 50 MB

export const ALLOWED_MIME_PREFIXES = ['text/', 'application/pdf', 'application/json', 'application/epub+zip', 'image/', 'audio/', 'video/'];
export const ALLOWED_MIME_EXACT = new Set([
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-powerpoint',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'application/octet-stream'
]);

export class UploadValidationError extends Error {
  constructor(field: 'mime' | 'size' | 'name', message: string) {
    super(message);
    this.name = 'UploadValidationError';
    this.field = field;
  }
  field: 'mime' | 'size' | 'name';
}

/** Validate a candidate upload; throws UploadValidationError with a friendly reason. */
export function validateUpload(name: string, mime: string, size: number): void {
  if (!name || name.trim().length === 0) {
    throw new UploadValidationError('name', 'File has no name.');
  }
  if (size > MAX_UPLOAD_BYTES) {
    throw new UploadValidationError('size', `"${name}" is ${(size / 1024 / 1024).toFixed(1)} MB — the limit is 50 MB.`);
  }
  if (size === 0) {
    throw new UploadValidationError('size', `"${name}" is empty (0 bytes).`);
  }
  const normalized = (mime || 'application/octet-stream').toLowerCase();
  const ok = ALLOWED_MIME_EXACT.has(normalized) || ALLOWED_MIME_PREFIXES.some((p) => normalized.startsWith(p));
  if (!ok) {
    throw new UploadValidationError('mime', `"${name}" has unsupported type "${mime}". Allowed: documents, PDF, text, images, audio, video.`);
  }
}

export function kindFromMimeAndName(mime: string, name: string): LibraryKind {
  const m = mime.toLowerCase();
  const n = name.toLowerCase();
  if (m.startsWith('video/')) return 'video';
  if (m.startsWith('audio/')) return 'other';
  if (m === 'application/vnd.ms-powerpoint' || m === 'application/vnd.openxmlformats-officedocument.presentationml.presentation' || n.endsWith('.pptx') || n.endsWith('.ppt')) return 'slides';
  if (m === 'application/pdf' || n.endsWith('.pdf')) return 'book';
  if (/\.(md|txt|markdown)$/.test(n) || m.startsWith('text/')) return /story|tale/.test(n) ? 'story' : 'doc';
  if (/comic|strip/.test(n)) return 'comic';
  if (/guide|manual/.test(n)) return 'guide';
  if (n.endsWith('.docx') || n.endsWith('.doc') || n.endsWith('.epub')) return 'book';
  return 'other';
}

export interface LibraryDeps {
  idbFactory?: IDBFactory;
}

const DB_NAME = 'bts-library';
const STORE = 'items';

function openDb(factory: IDBFactory): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = factory.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE, { keyPath: 'id' });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('IndexedDB open failed'));
  });
}

function tx<T>(db: IDBDatabase, mode: IDBTransactionMode, fn: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    const t = db.transaction(STORE, mode);
    const req = fn(t.objectStore(STORE));
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('IndexedDB request failed'));
  });
}

export class LibraryStore {
  private factory: IDBFactory;

  constructor(deps: LibraryDeps = {}) {
    this.factory = deps.idbFactory ?? globalThis.indexedDB;
    if (!this.factory) throw new Error('IndexedDB unavailable in this environment');
  }

  async add(file: File): Promise<LibraryEntryMeta> {
    validateUpload(file.name, file.type, file.size);
    const data = await file.arrayBuffer();
    const entry: LibraryEntry = {
      id: `lib-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
      name: file.name,
      mime: file.type || 'application/octet-stream',
      size: file.size,
      kind: kindFromMimeAndName(file.type, file.name),
      addedAt: new Date().toISOString(),
      data
    };
    const db = await openDb(this.factory);
    try {
      await tx(db, 'readwrite', (s) => s.put(entry) as IDBRequest);
    } finally {
      db.close();
    }
    const { data: _data, ...meta } = entry;
    return meta;
  }

  async list(): Promise<LibraryEntryMeta[]> {
    const db = await openDb(this.factory);
    try {
      const all = await tx(db, 'readonly', (s) => s.getAll() as IDBRequest<LibraryEntry[]>);
      return all
        .map(({ data: _data, ...meta }) => meta)
        .sort((a, b) => a.addedAt.localeCompare(b.addedAt));
    } finally {
      db.close();
    }
  }

  async get(id: string): Promise<LibraryEntry | undefined> {
    const db = await openDb(this.factory);
    try {
      return await tx(db, 'readonly', (s) => s.get(id) as IDBRequest<LibraryEntry | undefined>);
    } finally {
      db.close();
    }
  }

  async remove(id: string): Promise<void> {
    const db = await openDb(this.factory);
    try {
      await tx(db, 'readwrite', (s) => s.delete(id) as IDBRequest);
    } finally {
      db.close();
    }
  }

  /** Export a portable manifest (metadata only — blobs stay local by design). */
  async exportManifest(): Promise<string> {
    const items = await this.list();
    return JSON.stringify({ version: 1, exportedAt: new Date().toISOString(), items }, null, 2);
  }

  /** Import a manifest: merges metadata-only entries (marked external=true) after validation. */
  async importManifest(json: string): Promise<number> {
    let parsed: unknown;
    try {
      parsed = JSON.parse(json);
    } catch {
      throw new Error('Manifest is not valid JSON');
    }
    const p = parsed as { version?: number; items?: LibraryEntryMeta[] };
    if (!p || typeof p !== 'object' || p.version !== 1 || !Array.isArray(p.items)) {
      throw new Error('Manifest must be {version:1, items:[...]}');
    }
    const db = await openDb(this.factory);
    let merged = 0;
    try {
      for (const item of p.items) {
        if (!item || typeof item.id !== 'string' || typeof item.name !== 'string') continue;
        try {
          validateUpload(item.name, item.mime, item.size);
        } catch {
          continue; // skip invalid rows rather than aborting the import
        }
        const existing = await tx(db, 'readonly', (s) => s.get(item.id) as IDBRequest<LibraryEntry | undefined>);
        if (existing) continue;
        await tx(db, 'readwrite', (s) => s.put({ ...item, external: true }) as IDBRequest);
        merged += 1;
      }
    } finally {
      db.close();
    }
    return merged;
  }
}
