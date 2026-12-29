/**
 * Content uploader / library tests: validation + IndexedDB round-trips
 * (fake-indexeddb via src/tests/setup.ts).
 * SPDX-License-Identifier: MIT
 */
import { describe, expect, it, beforeEach } from 'vitest';
import {
  ALLOWED_MIME_PREFIXES, LibraryStore, UploadValidationError, validateUpload, kindFromMimeAndName, entryBlob
} from '../lib/library';

function file(name: string, mime: string, size: number): File {
  return new File([new Uint8Array(size)], name, { type: mime });
}

beforeEach(async () => {
  // fresh DB per test
  globalThis.indexedDB = new IDBFactory();
});

describe('upload validation', () => {
  it('accepts documents within the size limit', () => {
    expect(() => validateUpload('notes.md', 'text/markdown', 1024)).not.toThrow();
    expect(() => validateUpload('deck.pptx', 'application/vnd.openxmlformats-officedocument.presentationml.presentation', 1024)).not.toThrow();
    expect(() => validateUpload('clip.mp4', 'video/mp4', 1024)).not.toThrow();
  });

  it('rejects oversized and empty files with friendly errors', () => {
    expect(() => validateUpload('huge.iso', 'application/octet-stream', 60 * 1024 * 1024)).toThrow(UploadValidationError);
    try {
      validateUpload('huge.iso', 'application/octet-stream', 60 * 1024 * 1024);
    } catch (e) {
      expect((e as UploadValidationError).field).toBe('size');
      expect((e as Error).message).toContain('50 MB');
    }
    expect(() => validateUpload('empty.txt', 'text/plain', 0)).toThrow(/empty/);
  });

  it('rejects disallowed mime types', () => {
    expect(() => validateUpload('evil.exe', 'application/x-msdownload', 100)).toThrow(/unsupported type/);
    try {
      validateUpload('evil.exe', 'application/x-msdownload', 100);
    } catch (e) {
      expect((e as UploadValidationError).field).toBe('mime');
    }
  });

  it('maps mime/name to library kinds', () => {
    expect(kindFromMimeAndName('video/mp4', 'lecture.mp4')).toBe('video');
    expect(kindFromMimeAndName('application/vnd.ms-powerpoint', 'day1.ppt')).toBe('slides');
    expect(kindFromMimeAndName('application/pdf', 'book.pdf')).toBe('book');
    expect(kindFromMimeAndName('text/markdown', 'story-tale.md')).toBe('story');
    expect(kindFromMimeAndName('image/png', 'comic-strip-1.png')).toBe('comic');
  });

  it('prefix allowlist is exposed for the audit', () => {
    expect(ALLOWED_MIME_PREFIXES).toContain('text/');
    expect(ALLOWED_MIME_PREFIXES).toContain('application/pdf');
  });
});

describe('library IndexedDB round-trip', () => {
  it('adds, lists, gets, and removes entries', async () => {
    const store = new LibraryStore();
    const meta = await store.add(file('lab-notes.md', 'text/markdown', 2048));
    expect(meta.kind).toBe('doc');
    expect(meta.size).toBe(2048);

    const list = await store.list();
    expect(list.length).toBe(1);
    expect(list[0]?.name).toBe('lab-notes.md');

    const full = await store.get(meta.id);
    // Data persists as ArrayBuffer; reconstruct a download-ready Blob.
    const blob = full ? entryBlob(full) : undefined;
    expect(blob?.size).toBe(2048);
    expect(blob?.type).toBe('text/markdown');

    await store.remove(meta.id);
    expect((await store.list()).length).toBe(0);
  });

  it('exports and imports manifests with validation and dedup', async () => {
    const store = new LibraryStore();
    await store.add(file('a.md', 'text/markdown', 100));
    const manifest = await store.exportManifest();
    const parsed = JSON.parse(manifest) as { version: number; items: unknown[] };
    expect(parsed.version).toBe(1);
    expect(parsed.items.length).toBe(1);

    // A separate factory simulates a second browser profile receiving the manifest.
    const store2 = new LibraryStore({ idbFactory: new IDBFactory() });
    const merged = await store2.importManifest(manifest);
    expect(merged).toBe(1);
    // importing the same manifest again merges nothing (id-keyed dedup)
    expect(await store2.importManifest(manifest)).toBe(0);

    await expect(store2.importManifest('garbage')).rejects.toThrow(/valid JSON/);
    await expect(store2.importManifest('{"version":2,"items":[]}')).rejects.toThrow(/version:1/);
  });

  it('skips invalid manifest rows without aborting the import', async () => {
    const store = new LibraryStore();
    const manifest = JSON.stringify({
      version: 1,
      items: [
        { id: 'x1', name: 'good.md', mime: 'text/markdown', size: 10, kind: 'doc', addedAt: '2026-01-01T00:00:00.000Z' },
        { id: 'x2', name: 'bad.exe', mime: 'application/x-msdownload', size: 10, kind: 'doc', addedAt: '2026-01-01T00:00:00.000Z' }
      ]
    });
    expect(await store.importManifest(manifest)).toBe(1);
  });
});
