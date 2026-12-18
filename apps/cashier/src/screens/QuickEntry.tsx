import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { Icon, digitsOnly, haptic, matchCode, pick, useI18n, type MenuItem } from '@ro/core';

type Msg = { tone: 'bad' | 'ok'; text: string } | null;
export interface QuickEntryProps {
  menu: MenuItem[];                                  // tot meniul (cu coduri)
  max: number; used: number[];                       // numerele de comandă 1..max și cele ocupate
  auto: number | null;                               // următorul număr liber (dacă nu tastezi nimic)
  number: number | null;                             // numărul efectiv: tastat valid sau automat
  onNumber: (n: number | null, bad: boolean) => void; // null = automat; bad = numărul tastat nu poate fi folosit
  onAdd: (m: MenuItem, qty: number) => void;
  onSend: () => void; lineCount: number;
  level: (m: MenuItem) => 'ok' | 'low' | 'out';
  stationName: (m: MenuItem) => string | undefined;
  autoFocus: boolean;
}

/**
 * Introducere rapidă de la tastatură: nr. comandă (1–30) → cod produs → cantitate → Enter adaugă în listă.
 * Trece singur la pasul următor când cifrele nu mai pot continua (ex. cod 5 când nu există 50–59); altfel Enter / Spațiu.
 * Enter pe cod gol (cu lista făcută) → apăsat de două ori, trimite comanda în bucătărie.
 */
export function QuickEntry(p: QuickEntryProps) {
  const { t, lang } = useI18n();
  const [numText, setNumText] = useState(''); const [code, setCode] = useState(''); const [qty, setQty] = useState('');
  const [msg, setMsg] = useState<Msg>(null); const [armed, setArmed] = useState(false);
  const numRef = useRef<HTMLInputElement>(null); const codeRef = useRef<HTMLInputElement>(null); const qtyRef = useRef<HTMLInputElement>(null);
  const maxLen = String(p.max).length;
  const coded = p.menu.filter(m => m.active && m.code != null);
  const mt = matchCode(code, coded);
  const typedNum = numText ? +numText : null; const numBad = typedNum != null && p.used.includes(typedNum);
  const effective = numBad ? null : (typedNum ?? p.auto);
  useEffect(() => { if (p.autoFocus) numRef.current?.focus(); }, []); // eslint-disable-line
  useEffect(() => { if (!armed) return; const id = setTimeout(() => setArmed(false), 6000); return () => clearTimeout(id); }, [armed]);

  const bad = (text: string) => { setMsg({ tone: 'bad', text }); haptic.warn(); };
  const unknown = (d: string) => { const off = p.menu.find(m => !m.active && m.code != null && String(m.code) === d); bad(off ? t('order.fast.off', { name: pick(off.names, lang) }) : t('order.fast.unknown', { code: d })); };

  function onNumChange(raw: string) {
    const sep = /\D/.test(raw); const d = digitsOnly(raw, maxLen);
    if (d && +d > p.max) { bad(t('order.fast.range', { max: p.max })); return; }   // cifra nu se acceptă
    setNumText(d); setArmed(false);
    if (!d) { p.onNumber(null, false); setMsg(null); return; }
    const n = +d;
    if (p.used.includes(n)) { p.onNumber(null, true); bad(t('order.fast.busy', { n })); return; }
    p.onNumber(n, false); setMsg(null);
    if (sep || n * 10 > p.max || d.length >= maxLen) codeRef.current?.focus();   // nu mai poate continua cu alte cifre → trece la cod
  }
  function onNumKey(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key !== 'Enter') return; e.preventDefault();
    if (!numText && p.auto == null) return bad(t('order.allBusy'));
    if (!numBad) codeRef.current?.focus();
  }
  function onCodeChange(raw: string) {
    const sep = /\D/.test(raw); const d = digitsOnly(raw, 4); setCode(d); setArmed(false);
    if (!d) { setMsg(null); return; }
    const m = matchCode(d, coded);
    if (!m.prefix) { unknown(d); return; }
    setMsg(null);
    if (m.item && (!m.longer || sep)) qtyRef.current?.focus();                        // cod sigur → cantitate
  }
  function onCodeKey(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Enter') {
      e.preventDefault();
      if (!code) {                                                                     // Enter pe cod gol = trimite (a doua apăsare confirmă)
        if (!p.lineCount) return bad(t('order.empty'));
        if (effective == null) { numRef.current?.focus(); return bad(t('order.allBusy')); }
        if (!armed) { setArmed(true); setMsg({ tone: 'ok', text: t('order.fast.sendHint', { n: effective }) }); return; }
        setArmed(false); p.onSend(); return;
      }
      if (mt.item) qtyRef.current?.focus(); else unknown(code);
    } else if (e.key === 'Backspace' && !code) { e.preventDefault(); numRef.current?.focus(); numRef.current?.select(); }
    else if (e.key === 'Escape') { setCode(''); setQty(''); setMsg(null); setArmed(false); }
  }
  function add() {
    if (effective == null) { numRef.current?.focus(); return bad(numBad ? t('order.fast.busy', { n: typedNum! }) : t('order.allBusy')); }
    if (!mt.item) { codeRef.current?.focus(); return code ? unknown(code) : bad(t('order.fast.flow')); }
    p.onAdd(mt.item, Math.min(99, Math.max(1, +qty || 1)));
    haptic.tap(); setCode(''); setQty(''); setMsg(null); setArmed(false); codeRef.current?.focus();
  }
  function onQtyKey(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Enter') { e.preventDefault(); add(); }
    else if (e.key === 'Backspace' && !qty) { e.preventDefault(); codeRef.current?.focus(); }
    else if (e.key === 'Escape') { setQty(''); codeRef.current?.focus(); }
  }
  const lvl = mt.item ? p.level(mt.item) : 'ok';
  const box = '!min-h-[54px] text-center !text-2xl font-bold tabular-nums';
  const lab = (text: string) => <span className="label !mb-0.5 flex min-h-[2rem] items-end justify-center text-center !text-[11px] leading-tight">{text}</span>;
  return <div className="shrink-0 space-y-1.5 rounded-2xl p-2.5 surface">
    <div className="flex items-center gap-1.5 text-sm font-bold" style={{ color: 'var(--ink)' }}><Icon n="enter" size={15} /> {t('order.fast.title')}</div>
    <div className="flex items-end gap-1.5">
      <label className="block w-16 shrink-0 sm:w-[5.25rem]">{lab(t('order.fast.num'))}
        <input ref={numRef} className={`input ${box} ${numBad ? '!border-pink-400' : ''}`} inputMode="numeric" enterKeyHint="next" autoComplete="off" placeholder={p.auto != null ? String(p.auto) : '—'} value={numText} onChange={e => onNumChange(e.target.value)} onKeyDown={onNumKey} aria-label={t('order.fast.num')} /></label>
      <span className="hidden pb-3.5 text-ocean-ink2 sm:inline">→</span>
      <label className="block min-w-0 flex-1">{lab(t('order.fast.code'))}
        <input ref={codeRef} className={`input ${box}`} inputMode="numeric" enterKeyHint="next" autoComplete="off" value={code} onChange={e => onCodeChange(e.target.value)} onKeyDown={onCodeKey} aria-label={t('order.fast.code')} /></label>
      <span className="hidden pb-3.5 text-ocean-ink2 sm:inline">→</span>
      <label className="block w-14 shrink-0 sm:w-[4.5rem]">{lab(t('order.fast.qty'))}
        <input ref={qtyRef} className={`input ${box}`} inputMode="numeric" enterKeyHint="done" autoComplete="off" placeholder="1" value={qty} onChange={e => setQty(digitsOnly(e.target.value, 2))} onKeyDown={onQtyKey} aria-label={t('order.fast.qty')} /></label>
      <button type="button" className="btn-primary !min-h-[54px] !px-3" title={t('order.fast.add')} aria-label={t('order.fast.add')} onClick={add}><Icon n="enter" size={22} /></button>
    </div>
    <div className="flex min-h-[38px] items-center">
      {msg ? <div className="w-full rounded-xl px-3 py-2 text-sm font-semibold" style={msg.tone === 'bad' ? { background: 'var(--bad-bg)', color: 'var(--bad-fg)' } : { background: 'var(--ok-bg)', color: 'var(--ok-fg)' }} role="status">{msg.text}</div>
        : mt.item ? <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-2 gap-y-0.5"><span className="chip !font-bold">#{mt.item.code}</span><b className="min-w-0 truncate text-lg leading-tight">{pick(mt.item.names, lang)}</b>
          <span className="text-sm font-semibold text-ocean-700">→ {p.stationName(mt.item) ?? t('order.noStation')}</span>{lvl !== 'ok' && <span className="chip chip-warn">{lvl === 'out' ? t('stock.out') : t('stock.low')}</span>}</div>
        : <div className="text-sm text-ocean-ink2">{coded.length ? t('order.fast.enterHint') : t('order.fast.noCodes')}</div>}
    </div>
    {p.used.length > 0 && <div className="text-xs text-ocean-ink2">{t('order.fast.busyList')}: {[...p.used].sort((a, b) => a - b).join(' · ')}</div>}
  </div>;
}
