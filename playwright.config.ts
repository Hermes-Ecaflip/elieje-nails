import { defineConfig, devices } from '@playwright/test'

// Testa o build de produção, com os cabeçalhos da produção e backend simulado.
const local = !process.env.CI
const chromium = { ...(local && process.platform === 'win32' ? { channel: 'msedge' } : {}) }
const serve = (port: number, dir: string, env: Record<string, string>) => ({
  command: `npx vite build --outDir ${dir} && npx vite preview --bypass-lock --outDir ${dir} --port ${port} --strictPort --host 127.0.0.1`,
  url: `http://127.0.0.1:${port}`, env, reuseExistingServer: false, timeout: 60_000,
})

export default defineConfig({
  testDir: 'tests/e2e', fullyParallel: true, workers: local ? 4 : 2, forbidOnly: !local, retries: 0,
  reporter: local ? 'line' : [['line'], ['html', { open: 'never' }]],
  use: { baseURL: 'http://127.0.0.1:4173', locale: 'pt-BR', timezoneId: 'America/Sao_Paulo', serviceWorkers: 'block', trace: 'retain-on-failure' },
  projects: [
    { name: 'celular-pequeno', use: { ...devices['Galaxy S9+'], viewport: { width: 320, height: 640 }, ...chromium } },
    { name: 'android', use: { ...devices['Pixel 7'], ...chromium } },
    { name: 'tablet', use: { ...devices['Desktop Chrome'], viewport: { width: 820, height: 1180 }, ...chromium } },
    { name: 'desktop', use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 }, ...chromium } },
    // O WebKit precisa ser baixado, por isso o iPhone roda no GitHub Actions.
    ...(local ? [] : [{ name: 'iphone', use: devices['iPhone 14'] }]),
  ],
  webServer: [
    serve(4173, '.e2e-dist/configurado', { VITE_SUPABASE_URL: 'https://teste.supabase.co', VITE_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_teste' }),
    serve(4174, '.e2e-dist/vazio', { VITE_SUPABASE_URL: '', VITE_SUPABASE_PUBLISHABLE_KEY: '' }),
  ],
})
