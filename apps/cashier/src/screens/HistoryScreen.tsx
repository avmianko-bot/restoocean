import { SalesScreen, numberCooks, useI18n, type useCatalog } from '@ro/core';
import { useState } from 'react';
type Cat = ReturnType<typeof useCatalog>;
/** Ce s-a vândut într-o perioadă: total (toți bucătarii) sau doar un bucătar; ce au gătit bucătarii șterși se vede separat. */
export function HistoryScreen({ c }: { c: Cat }) {
  const { t } = useI18n(); const [who, setWho] = useState('all'); const cooks = numberCooks(c.cat.stations);
  const known = new Set(cooks.map(k => k.id));
  return <SalesScreen c={c} only={who === 'all' ? undefined : r => (who === 'gone' ? !r.station_id || !known.has(r.station_id) : r.station_id === who)}
    filter={rows => { const gone = rows.some(r => !r.station_id || !known.has(r.station_id)); return cooks.length < 2 && !gone ? null
      : <div className="flex flex-wrap gap-1.5">{[{ id: 'all', n: null, name: t('hist.total') }, ...cooks, ...(gone ? [{ id: 'gone', n: null, name: t('stn.gone') }] : [])].map(k => <button key={k.id} className={`cook-chip ${k.n == null ? '!pl-3' : ''} ${who === k.id ? 'cook-chip-on' : ''}`} aria-pressed={who === k.id} onClick={() => setWho(k.id)}>{k.n != null && <span className="cook-no">{k.n}</span>}<span className="min-w-0 truncate">{k.name}</span></button>)}</div>; }} />;
}
