import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.hablabeat.app',
  appName: 'HablaBeat',
  webDir: 'out',
  server: {
    // Allow loading external audio and images
    androidScheme: 'https',
  },
  ios: {
    // The page handles the notch and home bar itself (see .safe-screen in globals.css).
    contentInset: 'never',
    preferredContentMode: 'mobile',
    allowsLinkPreview: false,
  },
};

export default config;
