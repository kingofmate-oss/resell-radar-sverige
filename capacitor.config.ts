import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'se.resellradar.app',
  appName: 'Resell Radar',
  webDir: 'dist',
  android: {
    backgroundColor: '#0f172a',
  },
  plugins: {
    // Låter fetch() gå via Androids nativa HTTP-stack, så att anrop till
    // Traderas API fungerar utan Vite-proxyn (inga CORS-problem).
    CapacitorHttp: {
      enabled: true,
    },
  },
};

export default config;
