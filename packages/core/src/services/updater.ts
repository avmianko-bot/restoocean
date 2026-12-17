import { Capacitor } from '@capacitor/core';
import { Filesystem, Directory } from '@capacitor/filesystem';
import { FileOpener } from '@capawesome-team/capacitor-file-opener';
import { api } from './supabase/api';
import { releaseDownloadUrl } from './supabase/storage';
import { isNewer } from '../domain/rules';
import type { Device, Release } from '../domain/types';

/** Cea mai nouă versiune publicată pentru această tabletă (țintă: toate sau lista din ro_release_targets). */
export async function findUpdate(device: Device, app: Release['target_app'], current: string): Promise<Release | null> {
  const rels = (await api.releases()).filter(r => r.target_app === app && r.published && isNewer(r.version, current));
  rels.sort((a, b) => (isNewer(a.version, b.version) ? -1 : 1));
  for (const r of rels) {
    const t = await api.releaseTargets(r.id);
    if (t.length === 0 || t.some(x => x.device_id === device.id)) return r;
  }
  return null;
}

/** Descarcă APK-ul și raportează progresul în Supabase. Returnează calea fișierului local. */
export async function downloadUpdate(device: Device, r: Release, onProgress?: (p: number) => void): Promise<string> {
  if (!Capacitor.isNativePlatform()) throw new Error('Instalarea APK este disponibilă doar pe Android');
  await api.reportUpdate(r.id, device.id, 'downloading', 0);
  const url = await releaseDownloadUrl(r.storage_path);
  const listener = await Filesystem.addListener('progress', e => { const p = Math.round((e.bytes / Math.max(1, e.contentLength)) * 100); onProgress?.(p); });
  try {
    const res = await Filesystem.downloadFile({ url, path: `updates/${r.target_app}-${r.version}.apk`, directory: Directory.Cache, progress: true, recursive: true });
    await api.reportUpdate(r.id, device.id, 'ready', 100);
    return res.path!;
  } catch (e) { await api.reportUpdate(r.id, device.id, 'failed', 0); throw e; }
  finally { listener.remove(); }
}
/** Deschide instalatorul Android (o confirmare de sistem este obligatorie, cu excepția modului kiosk/device owner). */
export async function installUpdate(device: Device, r: Release, path: string) {
  await FileOpener.openFile({ path, mimeType: 'application/vnd.android.package-archive' });
  await api.reportUpdate(r.id, device.id, 'installed', 100);
}
