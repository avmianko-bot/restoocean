import type { CapacitorConfig } from '@capacitor/cli';
const config: CapacitorConfig = { appId: 'com.restoocean.bucatarie', appName: 'RestoOcean Bucatarie', webDir: 'dist', android: { allowMixedContent: false }, backgroundColor: '#060607', plugins: { SystemBars: { hidden: true } } };   // barele Android sunt ascunse de la pornire; aplicația le arată la loc dacă „Ecran complet” e oprit (Setări › Afișaj)
export default config;
