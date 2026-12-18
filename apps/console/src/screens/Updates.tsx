import JSZip from 'jszip';
import { useRef, useState } from 'react';
import { Icon, api, Card, Segmented, Spinner, parseManifest, sha256Hex, uploadRelease, useI18n, useLive, useToast, type Release, type UpdateManifest, type useCatalog } from '@ro/core';
type Cat = ReturnType<typeof useCatalog>;
interface Parsed { manifest: UpdateManifest; apk: Blob; fileName: string; sha: string; size: number }

/** Actualizări prin ZIP: manifest.json + .apk. Se verifică, se urcă în Supabase și se publică pentru tabletele alese. */
export function Updates({ c }: { c: Cat }) {
  const { t } = useI18n(); const toast = useToast(); const input = useRef<HTMLInputElement>(null);
  const [parsed, setParsed] = useState<Parsed | null>(null); const [busy, setBusy] = useState(false); const [notes, setNotes] = useState('');
  const [target, setTarget] = useState<'all' | 'some'>('all'); const [picked, setPicked] = useState<string[]>([]); const [mode, setMode] = useState<Release['install_mode']>('device_setting');
  const live = useLive(['ro_releases', 'ro_update_status', 'ro_device_settings'], async () => ({ rels: await api.releases(), st: await api.updateStatus(), ds: await api.allDeviceSettings() }));

  async function load(file: File) {
    setBusy(true);
    try {
      const zip = await JSZip.loadAsync(file); const mf = zip.file('manifest.json'); if (!mf) throw new Error('Lipsește manifest.json în ZIP');
      const manifest = parseManifest(JSON.parse(await mf.async('string')));
      const name = (manifest.apk ?? manifest.file)!; const f = zip.file(name); if (!f) throw new Error(`Lipsește ${name} în ZIP`);
      const buf = await f.async('arraybuffer'); if (!buf.byteLength) throw new Error('Fișier gol');
      setParsed({ manifest, apk: new Blob([buf], { type: 'application/vnd.android.package-archive' }), fileName: name.split('/').pop()!, sha: await sha256Hex(buf), size: buf.byteLength });
      setNotes(manifest.notes ?? ''); setPicked([]);
    } catch (e: any) { toast(e.message, 'warn'); setParsed(null); } finally { setBusy(false); }
  }
  async function publish() {
    if (!parsed) return; setBusy(true);
    try {
      const m = parsed.manifest; const rid = c.cat.restaurant!.id;
      const path = await uploadRelease(rid, m.app, m.version, parsed.apk, parsed.fileName);
      await api.publishRelease({ restaurant_id: rid, target_app: m.app, version: m.version, notes, storage_path: path, sha256: parsed.sha, size_bytes: parsed.size, install_mode: mode, scheduled_at: null }, target === 'all' ? [] : picked);
      toast(`v${m.version}`, 'ok'); setParsed(null);
    } catch (e: any) { toast(/duplicate|unique/i.test(e.message) ? 'Versiunea există deja' : e.message, 'warn'); } finally { setBusy(false); }
  }
  const app = parsed?.manifest.app; const devs = c.cat.devices.filter(d => d.role === app);
  return <div className="space-y-4"><div className="h1">{t('nav.updates')}</div>
    <Card className="p-6">
      <div onDragOver={e => e.preventDefault()} onDrop={e => { e.preventDefault(); const f = e.dataTransfer.files[0]; if (f) load(f); }} onClick={() => input.current?.click()}
        className="flex h-40 cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-ocean-500/50 text-ocean-ink2 hover:bg-white/50"><div className="text-4xl"><Icon n="box" /></div><div className="font-semibold">{t('upd.drop')}</div><div className="text-sm">manifest.json + .apk</div></div>
      <input ref={input} type="file" accept=".zip" hidden onChange={e => { const f = e.target.files?.[0]; if (f) load(f); e.target.value = ''; }} />
      {busy && <Spinner />}
      {parsed && <div className="mt-4 space-y-3"><div className="h2">{t('upd.verify')} <Icon n="check" /></div>
        <div className="flex flex-wrap gap-2"><span className="chip chip-ok">{parsed.manifest.app}</span><span className="chip">v{parsed.manifest.version}</span><span className="chip">{(parsed.size / 1048576).toFixed(1)} MB</span><span className="chip font-mono">{parsed.sha.slice(0, 12)}…</span></div>
        <textarea className="input" rows={3} value={notes} onChange={e => setNotes(e.target.value)} placeholder="Notițe" />
        <div className="label">{t('upd.target')}</div><Segmented value={target} onChange={setTarget} options={[{ id: 'all', label: t('upd.allDevices') }, { id: 'some', label: '…' }]} />
        {target === 'some' && <div className="flex flex-wrap gap-2">{devs.map(d => <button key={d.id} onClick={() => setPicked(picked.includes(d.id) ? picked.filter(x => x !== d.id) : [...picked, d.id])} className={`rounded-full border px-3 py-1.5 font-semibold ${picked.includes(d.id) ? 'border-teal-300 bg-teal-100' : 'border-ocean-200 bg-white/70'}`}>{d.name ?? d.id.slice(0, 6)} · v{d.app_version}</button>)}</div>}
        <div className="label">{t('upd.mode')}</div><Segmented value={mode} onChange={setMode} options={[{ id: 'device_setting', label: t('upd.useDevice') }, { id: 'force', label: t('upd.force') }]} />
        <button className="btn-primary !min-h-[52px]" disabled={busy || (target === 'some' && !picked.length)} onClick={publish}><Icon n="rocket" /> {t('upd.publish')}</button></div>}
    </Card>
    <Card className="space-y-2 p-4"><div className="h2">{t('upd.history')}</div>
      {[...(live.data?.rels ?? [])].reverse().map(r => { const sts = (live.data?.st ?? []).filter(s => s.release_id === r.id);
        return <div key={r.id} className="rounded-xl p-3" style={{ background: 'rgba(255,255,255,.55)' }}><div className="flex items-center justify-between"><b>{r.target_app} v{r.version}</b><span className="flex items-center gap-2 text-sm">{new Date(r.created_at).toLocaleString()}{r.published && <button className="btn-ghost !min-h-[32px] !py-0" onClick={() => api.unpublishRelease(r.id).catch(e => toast(e.message, 'warn'))}>⏸</button>}</span></div>
          {r.notes && <div className="text-sm text-ocean-ink2">{r.notes}</div>}
          <div className="mt-1 flex flex-wrap gap-1">{sts.map(s => <span key={s.device_id} className={`chip ${s.state === 'installed' ? 'chip-ok' : s.state === 'failed' ? 'chip-warn' : ''}`}>{c.cat.devices.find(d => d.id === s.device_id)?.name ?? s.device_id.slice(0, 5)}: {s.state}</span>)}</div></div>; })}</Card>
    <Card className="space-y-2 p-4"><div className="h2">{t('upd.devices')}</div>{c.cat.devices.filter(d => d.role !== 'admin').map(d => { const ds = live.data?.ds.find(x => x.device_id === d.id); return <div key={d.id} className="flex justify-between rounded-xl p-2" style={{ background: 'rgba(255,255,255,.55)' }}><span><b>{d.name ?? d.id.slice(0, 6)}</b> · {d.role}</span><span className="chip">v{d.app_version ?? '?'} · {ds?.update_mode ?? 'manual'}</span></div>; })}</Card>
  </div>;
}
