import { supabase } from './client';

const MEDIA = 'ro-media', RELEASES = 'ro-releases';

/** Micșorează poza (max 1024px, JPEG 0.8) înainte de încărcare. */
export async function shrinkImage(blob: Blob, max = 1024, quality = 0.8): Promise<Blob> {
  const bmp = await createImageBitmap(blob);
  const k = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas'); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
  c.getContext('2d')!.drawImage(bmp, 0, 0, c.width, c.height);
  return await new Promise<Blob>((res, rej) => c.toBlob(b => (b ? res(b) : rej(new Error('image'))), 'image/jpeg', quality));
}
export async function uploadMenuPhoto(restaurantId: string, itemId: string, blob: Blob): Promise<string> {
  const small = await shrinkImage(blob);
  const path = `${restaurantId}/menu/${itemId}-${Date.now()}.jpg`;
  const r = await supabase.storage.from(MEDIA).upload(path, small, { contentType: 'image/jpeg', upsert: true });
  if (r.error) throw new Error(r.error.message);
  return path;
}

// ---- cache local al pozelor (IndexedDB): se văd și fără internet, iar lipsa unei poze nu dă eroare ----
const DB = 'ro-photos';
function idb(): Promise<IDBDatabase> { return new Promise((res, rej) => { const r = indexedDB.open(DB, 1); r.onupgradeneeded = () => r.result.createObjectStore('p'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }); }
async function idbGet(k: string): Promise<Blob | undefined> { const d = await idb(); return new Promise(res => { const q = d.transaction('p').objectStore('p').get(k); q.onsuccess = () => res(q.result); q.onerror = () => res(undefined); }); }
async function idbPut(k: string, v: Blob) { const d = await idb(); return new Promise<void>(res => { const t = d.transaction('p', 'readwrite'); t.objectStore('p').put(v, k); t.oncomplete = () => res(); t.onerror = () => res(); }); }
const urlMem = new Map<string, string>();
/** Returnează un URL local pentru poză sau null (UI-ul arată pictogramă neutră). Nu aruncă niciodată. */
export async function photoUrl(path: string | null | undefined): Promise<string | null> {
  if (!path) return null;
  if (urlMem.has(path)) return urlMem.get(path)!;
  try {
    let blob = await idbGet(path);
    if (!blob) {
      const s = await supabase.storage.from(MEDIA).createSignedUrl(path, 3600);
      if (s.error || !s.data) return null;
      const resp = await fetch(s.data.signedUrl); if (!resp.ok) return null;
      blob = await resp.blob(); await idbPut(path, blob);
    }
    const u = URL.createObjectURL(blob); urlMem.set(path, u); return u;
  } catch { return null; }
}
export async function prefetchPhotos(paths: (string | null)[]) { for (const p of paths) if (p) await photoUrl(p); }

// ---- pachete de actualizare ----
export async function uploadRelease(restaurantId: string, app: string, version: string, file: Blob, fileName: string): Promise<string> {
  const path = `${restaurantId}/${app}/${version}/${fileName}`;
  const r = await supabase.storage.from(RELEASES).upload(path, file, { upsert: true, contentType: 'application/vnd.android.package-archive' });
  if (r.error) throw new Error(r.error.message);
  return path;
}
export async function releaseDownloadUrl(path: string): Promise<string> {
  const s = await supabase.storage.from(RELEASES).createSignedUrl(path, 3600);
  if (s.error || !s.data) throw new Error(s.error?.message ?? 'url');
  return s.data.signedUrl;
}
export async function sha256Hex(buf: ArrayBuffer): Promise<string> {
  const h = await crypto.subtle.digest('SHA-256', buf);
  return [...new Uint8Array(h)].map(b => b.toString(16).padStart(2, '0')).join('');
}
