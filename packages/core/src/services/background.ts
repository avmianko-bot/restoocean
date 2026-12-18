import { useEffect } from 'react';
import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';
import { ForegroundService, Importance } from '@capawesome-team/capacitor-android-foreground-service';
import { settings, useSettings } from './settings';

const CH_ORDERS = 'ro_orders', CH_SERVICE = 'ro_service', SMALL = 'ic_stat_ro';
const native = () => Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android';
let started = false;

/** Pornește serviciul activ (notificare permanentă mică) care ține aplicația conectată cât ecranul e stins. */
export async function startBackground(title: string, body: string): Promise<void> {
  if (!native() || started) return;
  try {
    await LocalNotifications.requestPermissions();
    await LocalNotifications.createChannel({ id: CH_ORDERS, name: 'Comenzi noi', description: 'Sună și aprinde ecranul la comandă nouă', importance: 5, visibility: 1, vibration: true, lights: true });
    await ForegroundService.requestPermissions();
    await ForegroundService.createNotificationChannel({ id: CH_SERVICE, name: 'Aplicația rulează', description: 'Ține conexiunea activă cât ecranul e stins', importance: Importance.Low });
    await ForegroundService.startForegroundService({ id: 1, title, body, smallIcon: SMALL, notificationChannelId: CH_SERVICE, silent: true });
    started = true;
  } catch (e) { console.warn('serviciu fundal indisponibil', e); }
}
export async function stopBackground(): Promise<void> {
  if (!native() || !started) return;
  try { await ForegroundService.stopForegroundService(); } catch { /* deja oprit */ }
  started = false;
}
let nid = 1000;
/** Notificare de sistem (sunet + ecran aprins) — folosită la comandă nouă. */
export async function notifyOrder(title: string, body: string): Promise<void> {
  if (!native() || !settings.get().bgNotify) return;
  try { await LocalNotifications.schedule({ notifications: [{ id: ++nid % 2000000000, title, body, channelId: CH_ORDERS, smallIcon: SMALL }] }); } catch { /* fără permisiune */ }
}
/** Pornește/oprește serviciul în funcție de setarea „Notificări cu ecranul stins". */
export function useBackgroundService(title: string, body: string) {
  const s = useSettings();
  useEffect(() => { if (s.bgNotify) startBackground(title, body); else stopBackground(); }, [s.bgNotify, title, body]);
}
