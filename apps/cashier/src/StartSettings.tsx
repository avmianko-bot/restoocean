import { Toggle, useI18n, useToast } from '@ro/core';
import { useEffect, useState } from 'react';
interface StartState { startup: boolean; tray: boolean }
interface WindowsStart { get(): Promise<StartState>; set(p: Partial<StartState> & { texts?: Record<string, string> }): Promise<StartState>; show(): Promise<void> }
/** Ce știe programul Windows despre pornire; lipsește când Casierul e deschis în browser. */
export const windowsStart = () => (window as { casier?: { start?: WindowsStart } }).casier?.start;

/** Meniul iconiței de lângă ceas vorbește limba aleasă în aplicație. */
export function useTrayTexts() {
  const { t } = useI18n(); const texts = { open: t('start.open'), quit: t('start.quit'), tip: t('app.cashier'), still: t('start.still') }; const key = JSON.stringify(texts);
  useEffect(() => { windowsStart()?.set({ texts: JSON.parse(key) }).catch(() => {}); }, [key]);
}
/** Setări › Pornire: pornește odată cu Windows și rămâne lângă ceas când îl închizi. */
export function StartSettings() {
  const { t } = useI18n(); const toast = useToast(); const [s, setS] = useState<StartState | null>(null);
  useEffect(() => { windowsStart()?.get().then(setS).catch(() => {}); }, []);
  const set = (p: Partial<StartState>) => windowsStart()?.set(p).then(setS).catch(e => toast(e.message, 'warn'));
  return s && <><Toggle checked={s.startup} onChange={startup => set({ startup })} label={t('start.startup')} hint={t(s.tray ? 'start.startupHidden' : 'start.startupHint')} />
    <Toggle checked={s.tray} onChange={tray => set({ tray })} label={t('start.tray')} hint={t('start.trayHint')} /></>;
}
