import { Capacitor } from '@capacitor/core';
import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics';
import { settings } from './settings';

const on = () => Capacitor.isNativePlatform() && settings.get().haptics;
/** Vibrație scurtă la apăsări importante (doar pe telefon/tabletă, dacă e activată în Setări). */
export const haptic = {
  tap: () => { if (on()) Haptics.impact({ style: ImpactStyle.Light }).catch(() => {}); },
  press: () => { if (on()) Haptics.impact({ style: ImpactStyle.Medium }).catch(() => {}); },
  success: () => { if (on()) Haptics.notification({ type: NotificationType.Success }).catch(() => {}); },
  warn: () => { if (on()) Haptics.notification({ type: NotificationType.Warning }).catch(() => {}); },
};
