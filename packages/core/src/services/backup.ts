import { api } from './supabase/api';
import { settings } from './settings';
import type { Device } from '../domain/types';

const KEY = 'restoocean-backup-local';
export interface LocalBackup { createdAt: string; deviceId: string; stationId: string | null; settings: unknown; orders: unknown; stock: unknown; sentAt?: string }

export async function createLocalBackup(device: Device, extra: { orders?: unknown; stock?: unknown }): Promise<LocalBackup> {
  const b: LocalBackup = { createdAt: new Date().toISOString(), deviceId: device.id, stationId: device.station_id, settings: { ...settings.get(), pinHash: null }, orders: extra.orders ?? [], stock: extra.stock ?? [] };
  localStorage.setItem(KEY, JSON.stringify(b)); return b;
}
export function lastLocalBackup(): LocalBackup | null { try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch { return null; } }
export async function sendLocalBackup(device: Device): Promise<void> {
  const b = lastLocalBackup(); if (!b) throw new Error('no backup');
  await api.sendBackup(device, b); b.sentAt = new Date().toISOString(); localStorage.setItem(KEY, JSON.stringify(b));
}
/** Restaurarea setărilor dintr-un backup primit (rulat pe tableta care restaurează). */
export function restoreSettingsFrom(payload: any) { if (payload?.settings) settings.set({ ...payload.settings, pinHash: settings.get().pinHash }); }
