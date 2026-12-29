import type { CapacitorConfig } from '@capacitor/cli';
const config: CapacitorConfig = { appId: 'com.restoocean.bucatarie', appName: 'RestoOcean Bucatarie', webDir: 'dist', backgroundColor: '#0C0E11',
  plugins: { SystemBars: { hidden: true, style: 'DARK' } },   // barele Android sunt ascunse de la pornire; aplicația le arată la loc dacă „Ecran complet” e oprit (Setări › Afișaj), cu scris alb pe fondul închis din `patch-manifest.mjs`
  android: { allowMixedContent: false, minWebViewVersion: 84 }, server: { errorPath: 'webview.html' },   // pe un WebView mai vechi aplicația nu poate porni: în loc să rămână la siglă, spune ce trebuie actualizat
};
export default config;
