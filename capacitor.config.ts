import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.parksol.app',
  appName: 'ParkNet',
  webDir: 'out',
  server: {
    url: 'http://10.245.99.91:3000/',
    cleartext: true,
    allowNavigation: ['*']
  },
  android: {
    allowMixedContent: true,
    captureInput: true
  }
};

export default config;
