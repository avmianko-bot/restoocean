import { useState } from 'react';
import { ArrowUpCircle, DatabaseBackup, LayoutDashboard, MonitorCog, Settings, UtensilsCrossed } from 'lucide-react';
import { I18nProvider, PairingScreen, SessionProvider, Shell, Spinner, ThemeApplier, ToastProvider, ErrorBox, useSession, useSettings, useI18n, useCatalog, useOrders, useStockAlerts, useRawStockAlerts, useToast, SettingsScreen, settingsNavChildren, navIcon, type Conn } from '@ro/core';
import { Dashboard } from './screens/Dashboard';
import { MenuView } from './screens/MenuView';
import { StationsAdmin } from './screens/StationsAdmin';
import { Backups } from './screens/Backups';
import { Updates } from './screens/Updates';

export const APP_VERSION = '1.3.0';
export default function App() {
  const s = useSettings();
  return <I18nProvider lang={s.lang}><ThemeApplier /><ToastProvider><SessionProvider appVersion={APP_VERSION}><Gate /></SessionProvider></ToastProvider></I18nProvider>;
}
function Gate() {
  const { loading, error, device, reload } = useSession();
  if (loading) return <Spinner />;
  if (error && error !== 'config') return <ErrorBox message={error} onRetry={reload} />;
  if (!device || device.role !== 'admin') return <PairingScreen role="admin" onDone={reload} />;
  return <Main />;
}
function Main() {
  const { device, reload } = useSession(); const { t, lang } = useI18n(); const toast = useToast(); const [tab, setTab] = useState('dash');
  const c = useCatalog(); const o = useOrders(); const conn: Conn = c.conn === 'online' && o.conn === 'online' ? 'online' : 'offline';
  useStockAlerts(c.cat.stock, c.cat.menu, lang, toast, t);
  useRawStockAlerts(c.cat.stockItems, lang, toast, t);
  if (c.loading && !c.data) return <Spinner />;
  return <Shell title={t('app.console')} active={tab} onNav={setTab} conn={conn}
    nav={[{ id: 'dash', icon: <LayoutDashboard {...navIcon} />, label: t('nav.dashboard') }, { id: 'menu', icon: <UtensilsCrossed {...navIcon} />, label: t('nav.menu') }, { id: 'stations', icon: <MonitorCog {...navIcon} />, label: t('con.stationsThresholds') }, { id: 'backups', icon: <DatabaseBackup {...navIcon} />, label: t('nav.backups') }, { id: 'updates', icon: <ArrowUpCircle {...navIcon} />, label: t('nav.updates') }, { id: 'settings', icon: <Settings {...navIcon} />, label: t('nav.settings'), children: settingsNavChildren(t) }]}>
    {tab === 'dash' && <Dashboard c={c} orders={o.data} />}
    {tab === 'menu' && <MenuView c={c} />}
    {tab === 'stations' && <StationsAdmin c={c} />}
    {tab === 'backups' && <Backups c={c} />}
    {tab === 'updates' && <Updates c={c} />}
    {tab.startsWith('settings') && <SettingsScreen section={(tab.split(':')[1] ?? 'display') as any} kind="console" device={device!} appVersion={APP_VERSION} conn={conn} onRePair={reload} />}
  </Shell>;
}
