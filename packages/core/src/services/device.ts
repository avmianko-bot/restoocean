import { useEffect, useState } from 'react';

const Q = '(max-width: 767px), (max-height: 500px)';
/** Telefon (ecran îngust sau telefon în peisaj) față de tabletă/PC; se actualizează la rotire sau redimensionare. */
export function useIsPhone(): boolean {
  const [m, setM] = useState(() => typeof window !== 'undefined' && window.matchMedia(Q).matches);
  useEffect(() => { const mq = window.matchMedia(Q); const f = () => setM(mq.matches); f(); mq.addEventListener('change', f); return () => mq.removeEventListener('change', f); }, []);
  return m;
}
