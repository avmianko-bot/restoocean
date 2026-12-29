import { useEffect, useState } from 'react';
import { BellRing, ChefHat, CircleX, ClipboardList, History, Package, Settings } from 'lucide-react';
import { stopBackground, Confirm, I18nProvider, PairingScreen, ReconnectBox, SessionProvider, Shell, Splash, SkeletonCards, ThemeApplier, ToastProvider, ErrorBox, useSession, useSettings, useI18n, useCatalog, useOrders, useStockAlerts, useToast, SettingsScreen, UpdateBar, WhatsNew, updater, navIcon, useBackgroundService, useFullScreen, type Conn, type NavItem } from '@ro/core';
import { OrdersScreen } from './screens/OrdersScreen';
import { StockScreen } from './screens/StockScreen';
import { HistoryScreen } from './screens/HistoryScreen';
import { useFresh } from './useFresh';
import { useGone } from './useGone';
import { version as APP_VERSION } from '../package.json';   // o singură sursă: aceeași versiune pe ecran și în APK


export default function App() {
  const s = useSettings(); useFullScreen();
  return <I18nProvider lang={s.lang}><ThemeApplier /><ToastProvider corner="strip"><SessionProvider appVersion={APP_VERSION}><Gate /></SessionProvider></ToastProvider></I18nProvider>;
}
function Gate() {
  const { loading, error, device, reload, out, setOut, enter } = useSession(); const { t } = useI18n(); const paired = async () => { await reload(); setOut(false); };
  if (loading) return <Splash icon={<ChefHat size={42} strokeWidth={1.9} />} />;
  if (error && error !== 'config') return <ErrorBox message={error} onRetry={reload} />;
  if (!device) return <PairingScreen role="kitchen" onDone={paired} />;
  if (device.role !== 'kitchen') return <ReconnectBox message={t('pair.wrongKitchen')} onDone={reload} />;
  if (!device.station_id) return <PairingScreen role="kitchen" note={t('pair.removed')} onDone={paired} />;   // bucătarul a fost șters sau tableta scoasă din Casier: se scanează alt cod
  if (out) return <PairingScreen role="kitchen" cook={{ device, onCook: enter }} onDone={paired} />;
  return <Main key={device.station_id} />;   // alt bucătar: ecranul pornește curat, altfel ar suna pentru comenzile pe care le avea deja
}
function Main() {
  const { device, reload, setOut } = useSession(); const [leaving, setLeaving] = useState(false); const { t, lang } = useI18n(); const toast = useToast();
  const [tab, setTab] = useState('orders');
  const c = useCatalog(); const o = useOrders();
  const conn: Conn = c.conn === 'online' && o.conn === 'online' ? 'online' : 'offline';
  const station = c.cat.stations.find(x => x.id === device!.station_id);
  const myMenu = c.cat.menu.filter(m => m.active && m.station_id === device!.station_id);
  useBackgroundService(station?.name ?? t('app.kitchen'), t('notif.running')); useEffect(() => updater.start('kitchen', APP_VERSION), []);
  const mine = c.cat.devices.find(d => d.id === device!.id); const moved = !!mine && (mine.station_id !== device!.station_id || mine.role !== device!.role);
  useEffect(() => { if (moved) reload(); }, [moved]); // eslint-disable-line -- Casierul a mutat sau a scos tableta: ecranul se schimbă singur, fără repornire
  const { fresh, touch } = useFresh(o.data, device!.station_id!, station?.max_visible_orders ?? 9);
  const { gone, fixed, ok } = useGone(o.data, device!.station_id!); const off = gone.filter(x => x.sure);
  useStockAlerts(c.cat.stock.filter(x => myMenu.some(m => m.id === x.menu_item_id)), c.cat.menu, lang, toast, t, tab === 'stock');
  const newLabels = c.data && o.data?.items.flatMap(i => [...i.removed_ingredient_ids, ...i.extra_ids]).filter(id => !c.labelById.has(id)).join();
  useEffect(() => { if (newLabels) c.refetch(); }, [newLabels]); // eslint-disable-line -- comanda are o etichetă pe care tableta încă nu o știe: fără reîncărcare, bucătarul nu ar vedea „FĂRĂ CEAPĂ”
  if ((c.loading || o.loading) && !c.data) return <Splash icon={<ChefHat size={42} strokeWidth={1.9} />} />;
  const pending = o.data ? new Set(o.data.items.filter(i => i.station_id === device!.station_id && i.status === 'pending').map(i => i.order_id)).size : 0;
  const nav: NavItem[] = [{ id: 'orders', pin: true, icon: <ClipboardList {...navIcon} />, label: t('nav.orders'), badge: pending }, { id: 'stock', pin: true, icon: <Package {...navIcon} />, label: t('nav.stock') }, { id: 'history', pin: true, icon: <History {...navIcon} />, label: t('nav.history') }, { id: 'settings', pin: true, icon: <Settings {...navIcon} />, label: t('nav.settings') }];
  return <Shell tabs mark={<ChefHat size={21} strokeWidth={2.1} />} flush={tab === 'orders'} title={station?.name ?? t('app.kitchen')} active={tab} onNav={setTab} conn={conn} offline={t('common.offlineKitchen')} top={<><UpdateBar /><WhatsNew kind="kitchen" version={APP_VERSION} quiet /></>}
    nav={nav} version={APP_VERSION} onLogout={() => setLeaving(true)}>
    {tab === 'orders' && !o.data && <div className="pt-3"><SkeletonCards n={3} /></div>}
    {tab !== 'orders' && fresh.size > 0 && <button className="btn-ok btn-lg mb-4 w-full" onClick={() => setTab('orders')}><BellRing size={22} strokeWidth={2} /> {t('notif.new')}: {o.data!.orders.filter(x => fresh.has(x.id)).map(x => `#${x.number}`).join(', ')}</button>}
    {tab !== 'orders' && off.length > 0 && <button className="btn-gone btn-lg mb-4 w-full" onClick={() => setTab('orders')}><CircleX size={22} strokeWidth={2} /> {t('order.isGone')}: {off.map(x => `#${x.order.number}`).join(', ')}</button>}
    {tab === 'orders' && o.data && <OrdersScreen device={device!} station={station} c={c} data={o.data} fresh={fresh} onTouch={touch} gone={gone} fixed={fixed} onGone={ok} />}
    {tab === 'stock' && <StockScreen stationId={device!.station_id!} c={c} />}
    {tab === 'history' && <HistoryScreen stationId={device!.station_id!} c={c} />}
    {tab.startsWith('settings') && <SettingsScreen kind="kitchen" barItems={nav} device={device!} appVersion={APP_VERSION} conn={conn} cook={station?.name} onLogout={() => setLeaving(true)} />}
    {leaving && <Confirm title={t('out.askTablet')} text={t('out.askTabletText')} yes={t('nav.logout')} onClose={() => setLeaving(false)} onYes={() => { stopBackground(); setOut(true); }} />}
  </Shell>;
}
