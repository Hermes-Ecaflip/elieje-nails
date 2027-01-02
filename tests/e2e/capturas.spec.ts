import { test } from '@playwright/test'
import { backend } from '../fixtures/backend'
import { site } from '../fixtures/site'
// Capturas para revisão visual. Uso: CAPTURAS=pasta npm run test:e2e -- capturas
const dir = process.env.CAPTURAS
test.skip(!dir, 'defina CAPTURAS para gerar as imagens')
const tile = (w: number, h: number, color: string) => `https://teste.supabase.co/foto-${w}-${h}-${color}.svg`
const gallery = [[600, 800, 'd9a9a4'], [800, 800, '8c4650'], [600, 750, 'eddcc6'], [900, 700, 'c99a86'], [600, 900, '7d5147']]
  .map(([w, h, color], i) => ({ id: `00000000-0000-4000-9000-00000000000${i}`, image_url: tile(Number(w), Number(h), String(color)), alt: `Foto de teste ${i + 1}` }))
for (const theme of ['light', 'dark'] as const) {
  test(`captura ${theme}`, async ({ page }, info) => {
    await page.emulateMedia({ colorScheme: theme, reducedMotion: 'reduce' })
    await page.route('https://teste.supabase.co/**', (r) => r.fulfill({ json: { ...site, gallery }, headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' } }))
    await page.route('**/foto-*', (r) => {
      const [, w, h, color] = /foto-(\d+)-(\d+)-(\w+)/.exec(r.request().url())!
      return r.fulfill({ contentType: 'image/svg+xml', body: `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><rect width="100%" height="100%" fill="#${color}"/></svg>` })
    })
    await page.goto('/')
    await page.locator('.service').first().waitFor()
    await page.evaluate(() => document.fonts.ready)
    await page.screenshot({ path: `${dir}/${info.project.name}-${theme}-topo.png` })
    await page.screenshot({ path: `${dir}/${info.project.name}-${theme}-inteira.png`, fullPage: true })
    await page.getByRole('button', { name: 'Escolher Alongamento em gel' }).click()
    await page.screenshot({ path: `${dir}/${info.project.name}-${theme}-escolha.png` })
    await page.locator('#agendar').scrollIntoViewIfNeeded()
    await page.locator('.day:enabled').nth(2).click()
    await page.screenshot({ path: `${dir}/${info.project.name}-${theme}-agendar.png` })
  })
  test(`captura da reserva ${theme}`, async ({ page }, info) => {
    const shot = (name: string, target = page.locator('body')) => target.screenshot({ path: `${dir}/${info.project.name}-${theme}-${name}.png` })
    await page.clock.setFixedTime(new Date('2027-01-01T11:00:00Z'))
    await page.emulateMedia({ colorScheme: theme, reducedMotion: 'reduce' })
    await backend(page)
    await page.goto('/')
    await page.getByRole('button', { name: 'Escolher Alongamento em gel' }).click()
    await page.getByRole('button', { name: 'quinta-feira, 7 de janeiro' }).click()
    await page.getByRole('button', { name: '14h', exact: true }).click()
    await page.evaluate(() => document.fonts.ready)
    await shot('reservar', page.locator('#agendar'))
    await page.goto(`/reserva#${'a'.repeat(43)}`)
    await page.locator('.ticket').waitFor()
    await shot('reserva')
    await page.getByRole('button', { name: 'Remarcar' }).click()
    await page.locator('.day:enabled').first().waitFor()
    await shot('remarcar')
    await page.goto('/privacidade')
    await page.getByText('WhatsApp (61)').waitFor()
    await page.evaluate(() => document.fonts.ready)
    await page.screenshot({ path: `${dir}/${info.project.name}-${theme}-privacidade-topo.png` })
    await shot('privacidade')
  })
}
