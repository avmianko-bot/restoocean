import { useEffect, useState } from 'react';

// `device-*` înseamnă ecranul întreg, nu fereastra: tastatura care se deschide peste aplicație nu schimbă așezarea ecranului
const PHONE = '(max-width: 767px), (max-device-height: 500px)', PORTRAIT = '(max-device-aspect-ratio: 1/1)';
function useMedia(q: string): boolean {
  const [m, setM] = useState(() => typeof window !== 'undefined' && window.matchMedia(q).matches);
  useEffect(() => { const mq = window.matchMedia(q); const f = () => setM(mq.matches); f(); mq.addEventListener('change', f); return () => mq.removeEventListener('change', f); }, [q]);
  return m;
}
/** Telefon (ecran îngust sau telefon în peisaj) față de tabletă/PC; se actualizează la rotire sau redimensionare. */
export const useIsPhone = () => useMedia(PHONE);
/** Ecranul stă pe vertical (tableta întoarsă). */
export const usePortrait = () => useMedia(PORTRAIT);
