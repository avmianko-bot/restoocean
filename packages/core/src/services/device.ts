import { useEffect, useState } from 'react';
import { Capacitor, SystemBars } from '@capacitor/core';
import { useSettings } from './settings';

// `device-*` înseamnă ecranul întreg, nu fereastra: tastatura care se deschide peste aplicație nu schimbă așezarea ecranului
const PHONE = '(max-width: 767px), (max-device-height: 500px)', NARROW = '(max-width: 699px)', PORTRAIT = '(max-device-aspect-ratio: 1/1)';
function useMedia(q: string): boolean {
  const [m, setM] = useState(() => typeof window !== 'undefined' && window.matchMedia(q).matches);
  useEffect(() => { const mq = window.matchMedia(q); const f = () => setM(mq.matches); f(); mq.addEventListener('change', f); return () => mq.removeEventListener('change', f); }, [q]);
  return m;
}
/** Telefon (ecran îngust sau telefon în peisaj) față de tabletă/PC; se actualizează la rotire sau redimensionare. */
export const useIsPhone = () => useMedia(PHONE);
/** Butoanele de sus ale tabletei nu mai încap pe un rând: trec jos. */
export const useIsNarrow = () => useMedia(NARROW);
/** Ecranul stă pe vertical (tableta întoarsă). */
export const usePortrait = () => useMedia(PORTRAIT);

/**
 * „Ecran complet” pe tabletă: barele Android de sus și de jos dispar, iar comenzile au mai mult loc. Trase cu degetul de la margine apar câteva secunde peste aplicație (`MainActivity`, scris de `patch-manifest.mjs`).
 * Android le poate pune la loc după o fereastră a lui, după tastatură sau când revii în aplicație, de aceea se ascund din nou de fiecare dată.
 */
export function useFullScreen() {
  const { fullScreen } = useSettings();
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;
    const put = () => { if (document.visibilityState === 'visible') (fullScreen ? SystemBars.hide() : SystemBars.show()).catch(() => {}); };
    put(); if (!fullScreen) return;
    document.addEventListener('visibilitychange', put); window.addEventListener('focus', put); window.addEventListener('resize', put);
    return () => { document.removeEventListener('visibilitychange', put); window.removeEventListener('focus', put); window.removeEventListener('resize', put); };
  }, [fullScreen]);
}

interface Battery extends EventTarget { level: number; charging: boolean }
/** Câte procente mai are bateria, doar cât e sub 20% și nu se încarcă; altfel null. Cu barele Android ascunse, altfel nu s-ar mai vedea. */
export function useLowBattery(): number | null {
  const [left, setLeft] = useState<number | null>(null);
  useEffect(() => {
    let off = () => {}, gone = false;
    (navigator as { getBattery?: () => Promise<Battery> }).getBattery?.().then(b => {
      if (gone) return; const read = () => setLeft(!b.charging && b.level <= .2 ? Math.round(b.level * 100) : null); read();
      b.addEventListener('levelchange', read); b.addEventListener('chargingchange', read); off = () => { b.removeEventListener('levelchange', read); b.removeEventListener('chargingchange', read); };
    }).catch(() => {});
    return () => { gone = true; off(); };
  }, []);
  return left;
}
