import { useSyncExternalStore } from 'react';
import { Capacitor } from '@capacitor/core';
import { Directory, Filesystem } from '@capacitor/filesystem';
import { FileOpener } from '@capawesome-team/capacitor-file-opener';
import { isNewer } from '../domain/rules';

const REPO = 'avmianko-bot/restoocean', PAGE = `https://github.com/${REPO}/releases/latest`, APK = 'RestoOcean-Bucatarie.apk';
/** Aplicația tabletei din ultima versiune publicată. Linkul rămâne același la orice versiune. */
export const TABLET_FILE = `${PAGE}/download/${APK}`;
const FILES = { cashier: /^RestoOcean-Casier-Setup-[\d.]+\.exe$/, kitchen: /^RestoOcean-Bucatarie\.apk$/ };
const EVERY = 3 * 3600e3, LATER = 'ro-update-later', KEPT = 'ro-update-apk';

export interface NewVersion { version: string; url: string; size: number; sha256: string }
/** Puntea către programul Windows (electron/preload.cjs); pe tabletă și în browser nu există. */
interface WindowsApp { update(file: NewVersion, onProgress: (pct: number) => void): Promise<void> }
const windowsApp = () => (window as { casier?: WindowsApp }).casier;

export interface Updates {
  /** ultima versiune publicată; null = nu știm încă sau nu există niciuna */ latest: string | null;
  /** ce e de instalat aici; null = aplicația e la zi */ file: NewVersion | null;
  /** amânată cu „×”: nu mai apare sus până mâine, dar se poate instala din Setări */ later: boolean;
  step: 'idle' | 'checking' | 'loading' | 'opened'; pct: number;
  /** ce nu a mers ultima dată */ failed: 'check' | 'load' | null; checked: boolean;
}
let state: Updates = { latest: null, file: null, later: false, step: 'idle', pct: 0, failed: null, checked: false };
let me: { kind: keyof typeof FILES; version: string } | null = null;
const subs = new Set<() => void>();
const set = (p: Partial<Updates>) => { state = { ...state, ...p }; subs.forEach(f => f()); };
const postponed = (v: string) => { const [ver, at] = (localStorage.getItem(LATER) ?? '').split('|'); return ver === v && Date.now() - +at < 20 * 3600e3; };

/** Versiunile noi vin de pe GitHub, unde e publicat proiectul. Aplicația se uită singură, la pornire și din trei în trei ore; de instalat se instalează cu o apăsare. */
export const updater = {
  start(kind: keyof typeof FILES, version: string) {
    if (me) return; me = { kind, version };
    setTimeout(updater.check, 4000); setInterval(updater.check, EVERY); window.addEventListener('online', () => { if (state.failed === 'check') updater.check(); });
  },
  async check() {
    if (!me || state.step === 'checking' || state.step === 'loading') return; const was = state.step; set({ step: 'checking' });
    try {
      const r = await fetch(`https://api.github.com/repos/${REPO}/releases/latest`, { cache: 'no-store', signal: AbortSignal.timeout?.(15000) });
      if (r.status === 404) return set({ step: was, failed: null, checked: true, latest: null, file: null });   // nicio versiune publică
      if (!r.ok) throw new Error(String(r.status));
      const j = await r.json(); const version = /^v?(\d+\.\d+\.\d+)/.exec(j.tag_name)?.[1] ?? null;
      const a = (j.assets as { name: string; browser_download_url: string; size: number; digest?: string | null }[]).find(x => FILES[me!.kind].test(x.name));
      const file = version && a && isNewer(version, me.version) ? { version, url: a.browser_download_url, size: a.size, sha256: (a.digest ?? '').replace(/^sha256:/, '') } : null;
      set({ step: file?.version === state.file?.version ? was : 'idle', failed: null, checked: true, latest: version, file, later: !!file && postponed(file.version) });
    } catch { set({ step: was, failed: 'check' }); }
  },
  later() { if (!state.file) return; try { localStorage.setItem(LATER, `${state.file.version}|${Date.now()}`); } catch { /* stocare plină */ } set({ later: true }); },
  /** Descarcă și instalează. Pe Windows programul se închide și pornește singur, actualizat; pe tabletă Android mai cere o apăsare pe „Actualizează”. */
  async install() {
    const f = state.file; if (!f || state.step === 'loading' || state.step === 'checking') return;
    const win = windowsApp(); if (!win && !Capacitor.isNativePlatform()) { window.open(PAGE); return; }
    set({ step: 'loading', pct: 0, failed: null });
    try { await (win ? win.update(f, pct => set({ pct })) : openApk(f)); set({ step: 'opened' }); }
    catch (e) { console.warn('actualizare', e); set({ step: 'idle', failed: 'load' }); }
  },
};
export function useUpdates(): Updates { return useSyncExternalStore(f => { subs.add(f); return () => { subs.delete(f); }; }, () => state); }

/** Tableta: fișierul descărcat rămâne până la următoarea versiune, ca o instalare întreruptă să nu-l mai descarce o dată. Că e al nostru verifică Android, după semnătură. */
async function openApk(f: NewVersion) {
  const at = { path: APK, directory: Directory.Cache }; const size = async () => (await Filesystem.stat(at).catch(() => null))?.size;
  if (localStorage.getItem(KEPT) !== f.version || (await size()) !== f.size) {
    const on = await Filesystem.addListener('progress', e => set({ pct: Math.min(100, Math.round((e.bytes / f.size) * 100)) }));
    try { await Filesystem.downloadFile({ ...at, url: f.url, progress: true, connectTimeout: 15000, readTimeout: 30000 }); } finally { on.remove(); }
    if ((await size()) !== f.size) throw new Error('descărcare incompletă');
    localStorage.setItem(KEPT, f.version);
  }
  await FileOpener.openFile({ path: (await Filesystem.getUri(at)).uri, mimeType: 'application/vnd.android.package-archive' });
}
