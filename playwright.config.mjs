// Tests navigateur. On utilise Microsoft Edge déjà installé (channel « msedge ») :
// aucun navigateur à télécharger. Les pages sont ouvertes en file://, comme en local.
import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: 'tests',
  timeout: 60_000,
  fullyParallel: true,
  reporter: [['list']],
  use: {
    channel: process.env.PW_CHANNEL || 'msedge',
    viewport: { width: 1280, height: 860 },
    locale: 'fr-BE',
  },
});
