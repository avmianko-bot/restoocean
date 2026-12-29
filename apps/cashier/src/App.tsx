import { useEffect, useState } from 'react';
import { ChefHat, CirclePlus, ClipboardList, History, Package, Settings, Tag, Utensils } from 'lucide-react';
import { accounts, api, Confirm, I18nProvider, PairingScreen, ReconnectBox, SessionProvider, Shell, Splash, SkeletonCards, ThemeApplier, ToastProvider, ErrorBox, useSession, useSettings, useI18n, useCatalog, useOrders, useOutbox, useOutboxSender, useStockAlerts, useToast, SettingsScreen, UpdateBar, WhatsNew, updater, useAutoCopy, navIcon, useBackgroundService, type Conn, type NavItem, type SettingsCat } from '@ro/core';
import { OrdersScreen } from './screens/OrdersScreen';
import { NewOrderScreen } from './screens/NewOrderScreen';
import { StationsScreen } from './screens/StationsScreen';
import { StockScreen } from './screens/StockScreen';
import { LabelsScreen } from './screens/LabelsScreen';
import { HistoryScreen } from './screens/HistoryScreen';
import { SetupGuide } from './screens/SetupGuide';
import { Backups } from './screens/Backups';
import { StartSettings, useTrayTexts, windowsStart } from './StartSettings';
import { TabletBar } from './TabletBar';
import { ReadyNotice } from './ReadyNotice';
import { BackBar } from './BackBar';
import { useAutoClose } from './useReady';
import { version as APP_VERSION } from '../package.json';   // o singură sursă: aceeași versiune pe ecran și în installer

export default function App() {
  const s = useSettings();
  return <I18nProvider lang={s.lang}><ThemeApplier /><ToastProvider corner="menu"><SessionProvider appVersion={APP_VERSION}><Gate /></SessionProvider></ToastProvider></I18nProvider>;
}
function Gate() {
  const { loading, error, device, reload } = useSession(); const { t } = useI18n();
  if (loading) return <Splash />;
  if (error && error !== 'config') return <ErrorBox message={error} onRetry={reload} />;
  if (!device) return <PairingScreen role="cashier" onDone={reload} />;
  if (device.role === 'kitchen') return <ReconnectBox message={t('pair.wrongCashier')} onDone={reload} />;
  return <Main />;
}
function Main() {
  const { device } = useSession(); const { t, n: many, lang } = useI18n(); const toast = useToast();
  const [tab, setTab] = useState('orders'); const [leaving, setLeaving] = useState(false); const [cat, setCat] = useState<SettingsCat>(); const go = (to: string, c?: SettingsCat) => { setCat(c); setTab(to); };
  const c = useCatalog(); const o = useOrders();
  const conn: Conn = c.conn === 'online' && o.conn === 'online' ? 'online' : 'offline';
  useBackgroundService(t('app.cashier'), t('notif.running')); useTrayTexts();
  useStockAlerts(c.cat.stock, c.cat.menu, lang, toast, t, tab === 'stock');
  const waiting = useOutbox(); useOutboxSender((w, tooLate) => toast(t(tooLate ? 'wait.late' : 'wait.sent', { n: w.number }), tooLate ? 'warn' : 'ok'));   // comenzile scrise fără internet pleacă singure, de pe orice ecran
  useAutoCopy(device!, c.data, conn === 'online'); useEffect(() => updater.start('cashier', APP_VERSION), []);
  const missing = c.data ? c.cat.menu.filter(m => m.active && !c.cat.stock.some(s => s.menu_item_id === m.id)).map(m => m.id).join() : '';
  useEffect(() => { if (missing) api.ensureStockRows(missing.split(','), device!.restaurant_id).catch(() => {}); }, [missing]); // eslint-disable-line -- produsele vechi, fără rând în stoc, nu s-ar putea opri cu „S-a terminat”
  useAutoClose(o.data);
  if ((c.loading || o.loading) && !c.data) return <Splash />;
  const active = (o.data?.orders.length ?? 0) + waiting.length, ready = o.data?.orders.filter(x => x.status === 'complete').length ?? 0;
  const nav: NavItem[] = [
      { id: 'orders', icon: <ClipboardList {...navIcon} />, label: t('nav.orders'), badge: active, ready: { n: ready, text: many('nav.ready', ready) }, pin: true }, { id: 'new', icon: <CirclePlus {...navIcon} />, label: t('nav.newOrder'), pin: true },
      { id: 'stock', icon: <Package {...navIcon} />, label: t('nav.stock'), group: t('nav.grp.admin'), pin: true }, { id: 'labels', icon: <Tag {...navIcon} />, label: t('nav.labels'), group: t('nav.grp.admin') },
      { id: 'stations', icon: <ChefHat {...navIcon} />, label: t('nav.stations'), group: t('nav.grp.admin') }, { id: 'history', icon: <History {...navIcon} />, label: t('nav.history'), group: t('nav.grp.admin') },
      { id: 'settings', icon: <Settings {...navIcon} />, label: t('nav.settings'), group: t('nav.grp.app') }];
  return <Shell mark={<Utensils size={19} strokeWidth={2.2} />} title={c.cat.restaurant?.name ?? t('app.cashier')} onTitle={{ label: t('nav.rename'), run: () => go('settings', 'place') }} active={tab} onNav={go} conn={conn} offline={t('common.offline')} top={<><UpdateBar /><TabletBar c={c} /><BackBar c={c} /><WhatsNew kind="cashier" version={APP_VERSION} /><ReadyNotice data={o.data} /></>}
    nav={nav} version={APP_VERSION} onLogout={() => setLeaving(true)}>
    {tab === 'orders' && !o.data && <SkeletonCards n={3} />}
    {tab === 'orders' && o.data && <OrdersScreen c={c} data={o.data} guide={<SetupGuide c={c} orders={o.data.orders} onGo={setTab} />} />}
    {tab === 'new' && <NewOrderScreen c={c} data={o.data} onGo={setTab} />}
    {tab === 'stations' && <StationsScreen c={c} data={o.data} />}
    {tab === 'stock' && <StockScreen c={c} />}
    {tab === 'labels' && <LabelsScreen c={c} />}
    {tab === 'history' && <HistoryScreen c={c} />}
    {tab.startsWith('settings') && <SettingsScreen key={cat} kind="cashier" start={cat} barItems={nav} device={device!} appVersion={APP_VERSION} conn={conn} onLogout={() => setLeaving(true)} restaurant={c.cat.restaurant} startup={windowsStart() && <StartSettings />} backup={<Backups c={c} device={device!} />} />}
    {leaving && <Confirm title={t('out.askCashier', { name: c.cat.restaurant?.name ?? '' })} text={t('out.askCashierText')} yes={t('nav.logout')} onClose={() => setLeaving(false)} onYes={() => accounts.leave(device!).catch(e => toast(e.message, 'warn'))}>
      {waiting.length > 0 && <div className="banner-warn rounded-lg p-3 font-semibold">{t('out.waiting', { n: waiting.length })}</div>}</Confirm>}
  </Shell>;
}
