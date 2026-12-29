import { useEffect } from 'react';
import { Capacitor } from '@capacitor/core';
import { BarcodeScanner } from '@capacitor-mlkit/barcode-scanning';
import { LocalNotifications } from '@capacitor/local-notifications';
import { ForegroundService, Importance } from '@capawesome-team/capacitor-android-foreground-service';
import { settings, useSettings } from './settings';
import { TONES } from './tones';

const chOrders = (id: string) => `ro_orders_${id}`, CH_SERVICE = 'ro_service', SMALL = 'ic_stat_ro';
const native = () => Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android';
let started = false, asked: Promise<void> | null = null;

/** Cere o singură dată (la pornire) permisiunile: notificări și cameră (pentru codul QR). Dacă sunt deja acordate, nu apare nimic. */
export function requestAllPermissions(): Promise<void> {
  if (!Capacitor.isNativePlatform()) return Promise.resolve();
  return asked ??= (async () => {
    for (const f of [() => LocalNotifications.requestPermissions(), () => BarcodeScanner.requestPermissions()]) { try { await f(); } catch { /* refuzat sau indisponibil */ } }
  })();
}

/** Pornește serviciul activ (notificare permanentă mică) care ține aplicația conectată cât ecranul e stins. */
export async function startBackground(title: string, body: string): Promise<void> {
  if (!native() || started) return;
  try {
    await requestAllPermissions();
    for (const x of TONES) await LocalNotifications.createChannel({ id: chOrders(x.id), name: `Comenzi noi (${x.id})`, description: 'Sună și aprinde ecranul la comandă nouă', importance: 5, visibility: 1, sound: `order_${x.id}.wav`, vibration: true, lights: true });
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
/** Notificare de sistem (sunet + ecran aprins) — folosită la comandă nouă. Cu același `id` o înlocuiește pe cea veche și sună din nou. `onPress` = apăsată, pe calculator. */
export async function notifyOrder(title: string, body: string, id?: number, onPress?: () => void): Promise<void> {
  if (!native()) { // pe calculator (Windows): notificare de sistem când fereastra e minimizată; sunetul îl redă aplicația
    try { if (typeof Notification !== 'undefined' && Notification.permission === 'granted') new Notification(title, { body, silent: true }).onclick = () => { onPress?.(); (window as { casier?: { start?: { show(): void } } }).casier?.start?.show(); }; } catch { /* indisponibil */ }
    return;
  }
  if (!settings.get().bgNotify) return;
  try { await LocalNotifications.schedule({ notifications: [{ id: id ?? ++nid % 2000000000, title, body, channelId: chOrders(settings.get().ringtone), smallIcon: SMALL }] }); } catch { /* fără permisiune */ }
}
/** Pornește/oprește serviciul în funcție de setarea „Notificări cu ecranul stins". */
export function useBackgroundService(title: string, body: string) {
  const s = useSettings();
  useEffect(() => { requestAllPermissions(); if (s.bgNotify) startBackground(title, body); else stopBackground(); }, [s.bgNotify, title, body]);
}
