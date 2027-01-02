import AxeBuilder from '@axe-core/playwright'
import { expect, test as base, type Page } from '@playwright/test'
import { backend } from '../fixtures/backend'

const test = base.extend<{ problems: string[] }>({
  problems: [async ({ page }, use) => {
    const problems: string[] = []
    page.on('pageerror', (e) => problems.push(e.message))
    page.on('console', (m) => { if (/Content Security Policy/i.test(m.text())) problems.push(m.text()) })
    await page.clock.setFixedTime(new Date('2027-01-01T11:00:00Z'))
    await use(problems)
    expect(problems).toEqual([])
  }, { auto: true }],
})
const fits = async (page: Page) => (await page.evaluate(() => document.documentElement.scrollWidth)) <= page.viewportSize()!.width

test('o rodapé leva à página de privacidade, com o contato do backend', async ({ page }) => {
  await backend(page)
  await page.goto('/')
  await page.getByRole('link', { name: 'Privacidade' }).click()
  await expect(page).toHaveURL(/\/privacidade$/)
  await expect(page).toHaveTitle('Privacidade | Elieje Nails')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Seus dados, sem letra miúda')
  await expect(page.getByRole('link', { name: /^WhatsApp/ })).toHaveAttribute('href', /^https:\/\/wa\.me\/5561999999999/)
  expect(await fits(page)).toBe(true)
})

test('abrir a privacidade no meio da reserva não perde o que foi escrito', async ({ page, context }) => {
  await backend(page)
  await page.goto('/')
  await page.getByRole('button', { name: 'Escolher Alongamento em gel' }).click()
  await page.getByRole('button', { name: 'quinta-feira, 7 de janeiro' }).click()
  await page.getByRole('button', { name: '14h', exact: true }).click()
  await page.getByLabel('Seu nome').fill('Maria Teste')
  const opened = context.waitForEvent('page')
  await page.getByRole('link', { name: 'Como cuidamos dos seus dados' }).click()
  await expect(await opened).toHaveURL(/\/privacidade$/)
  await expect(page.getByLabel('Seu nome')).toHaveValue('Maria Teste')
})

test('sem o backend, o texto continua disponível', async ({ page }) => {
  await page.goto('http://127.0.0.1:4174/privacidade')
  await expect(page.getByRole('heading', { name: 'O que você pode pedir' })).toBeVisible()
  await expect(page.getByText('pelo mesmo contato em que você combina')).toBeVisible()
})

test('o site não cria cookies e guarda só o tema, como o texto promete', async ({ page, context }) => {
  await backend(page)
  await page.goto('/')
  await expect(page.locator('.service').first()).toBeVisible()
  await page.goto('/privacidade')
  await page.getByRole('button', { name: /Usar tema/ }).click()
  expect(await context.cookies()).toEqual([])
  expect(await page.evaluate(() => [Object.keys(localStorage), Object.keys(sessionStorage)])).toEqual([['elieje-theme'], []])
})

for (const theme of ['light', 'dark'] as const) {
  test(`acessibilidade no tema ${theme}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: theme, reducedMotion: 'reduce' })
    await backend(page)
    await page.goto('/privacidade')
    await expect(page.getByRole('link', { name: /^WhatsApp/ })).toBeVisible()
    const found = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()
    expect(found.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(' | ')}`)).toEqual([])
  })
}
