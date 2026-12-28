import { supabase } from './client';

const RELEASES = 'ro-releases';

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
