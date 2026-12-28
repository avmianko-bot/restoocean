import { useEffect, useRef, useState } from 'react';
import { ChefHat, Package, Settings, TrendingUp } from 'lucide-react';
import { I18nProvider, PairingScreen, ReconnectBox, SessionProvider, Shell, Splash, SkeletonCards, ThemeApplier, ToastProvider, ErrorBox, useSession, useSettings, useI18n, useCatalog, useOrders, useStockAlerts, useToast, SettingsScreen, navIcon, sound, notifyOrder, useBackgroundService, type Conn, type NavItem } from '@ro/core';
import { OrdersScreen } from './screens/OrdersScreen';
import { StockScreen } from './screens/StockScreen';
import { HistoryScreen } from './screens/HistoryScreen';
import { version as APP_VERSION } from '../package.json';   // o singură sursă: aceeași versiune pe ecran și în APK


export default function App() {
  const s = useSettings();
  return <I18nProvider lang={s.lang}><ThemeApplier /><ToastProvider corner="bottom" portraitBar><SessionProvider appVersion={APP_VERSION}><Gate /></SessionProvider></ToastProvider></I18nProvider>;
}
function Gate() {
  const { loading, error, device, reload } = useSession(); const { t } = useI18n();
  if (loading) return <Splash />;
  if (error && error !== 'config') return <ErrorBox message={error} onRetry={reload} />;
  if (!device) return <PairingScreen role="kitchen" onDone={reload} />;
  if (device.role !== 'kitchen') return <ReconnectBox message={t('pair.wrongKitchen')} onDone={reload} />;
  if (!device.station_id) return <PairingScreen role="kitchen" note={t('pair.removed')} onDone={reload} />;   // bucătarul a fost șters sau tableta scoasă din Casier: se scanează alt cod
  return <Main />;
}
function Main() {
  const { device, reload } = useSession(); const { t, lang } = useI18n(); const toast = useToast();
  const [tab, setTab] = useState('orders');
  const c = useCatalog(); const o = useOrders();
  const conn: Conn = c.conn === 'online' && o.conn === 'online' ? 'online' : 'offline';
  const station = c.cat.stations.find(x => x.id === device!.station_id);
  const myMenu = c.cat.menu.filter(m => m.active && m.station_id === device!.station_id);
  useBackgroundService(station?.name ?? t('app.kitchen'), t('notif.running'));
  const mine = c.cat.devices.find(d => d.id === device!.id); const moved = !!mine && (mine.station_id !== device!.station_id || mine.role !== device!.role);
  useEffect(() => { if (moved) reload(); }, [moved]); // eslint-disable-line -- Casierul a mutat sau a scos tableta: ecranul se schimbă singur, fără repornire
  const seenNew = useRef<Set<string> | null>(null);
  useEffect(() => {
    if (!o.data) return;
    const ids = new Set(o.data.items.filter(i => i.station_id === device!.station_id && i.status === 'pending').map(i => i.order_id));
    if (seenNew.current) for (const id of ids) if (!seenNew.current.has(id) && document.visibilityState !== 'visible') { const ord = o.data.orders.find(z => z.id === id); notifyOrder(t('notif.new'), ord ? `#${ord.number}${ord.table_label ? ' · ' + ord.table_label : ''}` : ''); }
    seenNew.current = ids;
  }, [o.data]); // eslint-disable-line
  useStockAlerts(c.cat.stock.filter(x => myMenu.some(m => m.id === x.menu_item_id)), c.cat.menu, lang, toast, t, tab === 'stock');
  const newLabels = c.data && o.data?.items.flatMap(i => [...i.removed_ingredient_ids, ...i.extra_ids]).filter(id => !c.labelById.has(id)).join();
  useEffect(() => { if (newLabels) c.refetch(); }, [newLabels]); // eslint-disable-line -- comanda are o etichetă pe care tableta încă nu o știe: fără reîncărcare, bucătarul nu ar vedea „FĂRĂ CEAPĂ”
  if ((c.loading || o.loading) && !c.data) return <Splash />;
  const pending = o.data ? new Set(o.data.items.filter(i => i.station_id === device!.station_id && i.status === 'pending').map(i => i.order_id)).size : 0;
  const nav: NavItem[] = [{ id: 'orders', pin: true, icon: <ChefHat {...navIcon} />, label: t('nav.orders'), badge: pending }, { id: 'stock', pin: true, icon: <Package {...navIcon} />, label: t('nav.stock') }, { id: 'history', pin: true, icon: <TrendingUp {...navIcon} />, label: t('nav.history') }, { id: 'settings', pin: true, icon: <Settings {...navIcon} />, label: t('nav.settings') }];
  return <Shell title={station?.name ?? t('app.kitchen')} active={tab} onNav={setTab} conn={conn}
    nav={nav} portraitBar>
    {tab === 'orders' && !o.data && <SkeletonCards n={3} />}
    {tab === 'orders' && o.data && <OrdersScreen device={device!} station={station} c={c} data={o.data} />}
    {tab === 'stock' && <StockScreen stationId={device!.station_id!} c={c} />}
    {tab === 'history' && <HistoryScreen stationId={device!.station_id!} c={c} />}
    {tab.startsWith('settings') && <SettingsScreen kind="kitchen" barItems={nav} device={device!} appVersion={APP_VERSION} conn={conn} onRePair={reload}
      backupData={() => ({ orders: o.data?.orders ?? [], stock: c.cat.stock })} />}
  </Shell>;
}
void sound;
