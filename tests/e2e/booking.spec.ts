import AxeBuilder from '@axe-core/playwright'
import { expect, test as base, type Page } from '@playwright/test'
import { backend, bookable, reservation } from '../fixtures/backend'

const API = 'https://teste.supabase.co'
const TOKEN = 'a'.repeat(43)

const test = base.extend<{ problems: string[] }>({
  problems: [async ({ page }, use) => {
    const problems: string[] = []
    page.on('pageerror', (e) => problems.push(e.message))
    page.on('console', (m) => { if (/Content Security Policy/i.test(m.text())) problems.push(m.text()) })
    await page.clock.setFixedTime(new Date('2027-01-01T11:00:00Z')) // sexta, 08h em Brasília
    await use(problems)
    expect(problems).toEqual([])
  }, { auto: true }],
})
const axe = async (page: Page) =>
  (await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()).violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(' | ')}`)
const fits = async (page: Page) => (await page.evaluate(() => document.documentElement.scrollWidth)) <= page.viewportSize()!.width

const section = (page: Page) => page.locator('#agendar')
const day = (page: Page, name: string) => page.getByRole('group', { name: 'Dia', exact: true }).getByRole('button', { name })
const time = (page: Page, name: string) => page.getByRole('group', { name: 'Horário' }).getByRole('button', { name, exact: true })
const service = (page: Page, name: string) => page.getByRole('button', { name: `Escolher ${name}` })
const choose = async (page: Page) => {
  await page.goto('/')
  await service(page, 'Alongamento em gel').click()
  await day(page, 'quinta-feira, 7 de janeiro').click()
  await time(page, '14h').click()
}
const fill = async (page: Page) => {
  await page.getByLabel('Seu nome').fill('Maria Teste')
  await page.getByLabel('Telefone com DDD').fill('(61) 91234-5678')
  await page.getByLabel('Li e concordo com essas condições').check()
}
const confirm = (page: Page) => page.getByRole('button', { name: 'Confirmar reserva' })

test('reserva do começo ao fim, com os dias e horários do backend', async ({ page }) => {
  const calls = await backend(page)
  await page.goto('/')
  await expect(section(page)).toContainText('Escolha primeiro o que você quer fazer')
  await service(page, 'Alongamento em gel').click()
  await expect(day(page, 'domingo, 3 de janeiro, fechado')).toBeDisabled()
  await expect(day(page, 'quarta-feira, 6 de janeiro, lotado')).toBeDisabled()
  await day(page, 'terça-feira, 5 de janeiro, restam 2').click()
  await expect(page.getByRole('group', { name: 'Horário' }).getByRole('button')).toHaveText(['09h30', '14h'])
  await expect(confirm(page)).toHaveCount(0)
  await time(page, '14h').click()
  await expect(section(page)).toContainText('terça-feira, 5 de janeiro, às 14h')
  await expect(section(page)).toContainText('até 24 horas antes')

  // Sem os dados, nada é enviado, e o foco vai ao primeiro erro.
  await confirm(page).click()
  await expect(page.getByText('Escreva seu nome.')).toBeVisible()
  await expect(page.getByLabel('Seu nome')).toBeFocused()
  expect(calls.booking).toHaveLength(0)

  await fill(page)
  await confirm(page).click()
  await expect(page).toHaveURL(/\/reserva#[A-Za-z0-9_-]{43}$/)
  const { token, ...sent } = calls.booking[0]!
  expect(page.url().endsWith(`#${String(token)}`)).toBe(true)
  // O navegador não manda preço, duração nem situação.
  expect(sent).toEqual({ services: [bookable.services[2]!.id], starts_at: '2027-01-05T17:00:00+00:00', name: 'Maria Teste', phone: '(61) 91234-5678', notes: '', terms_accepted: true, payment: 'in_person' })
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('terça-feira, 5 de janeiro')
  await expect(page.locator('.ticket')).toContainText('Está marcado, Maria Teste.')
  await expect(page.locator('.ticket')).toContainText('Para pagar no local.')
})

test('resposta perdida: tentar de novo usa o mesmo código, sem criar outra reserva', async ({ page }) => {
  const calls = await backend(page, { drop: 1 })
  await choose(page)
  await fill(page)
  await confirm(page).click()
  await expect(page.getByRole('alert')).toContainText('tente de novo')
  await expect(page.getByLabel('Seu nome')).toHaveValue('Maria Teste')
  await confirm(page).click()
  await expect(page).toHaveURL(/\/reserva#/)
  expect(calls.booking).toHaveLength(2)
  expect(calls.booking[0]!.token).toBe(calls.booking[1]!.token)
})

test('horário perdido para outra cliente: avisa, atualiza a agenda e mantém os dados', async ({ page }) => {
  const calls = await backend(page, { taken: 1 })
  await choose(page)
  await fill(page)
  const before = calls.days.length
  await confirm(page).click()
  await expect(page.getByRole('alert')).toContainText('acabou de ser ocupado')
  await expect.poll(() => calls.days.length).toBeGreaterThan(before)
  await expect(confirm(page)).toHaveCount(0)
  await time(page, '15h').click()
  await expect(page.getByLabel('Seu nome')).toHaveValue('Maria Teste')
  await confirm(page).click()
  await expect(page).toHaveURL(/\/reserva#/)
})

test('trocar o serviço pede o horário de novo, e o calendário respeita os limites', async ({ page }) => {
  await backend(page)
  await choose(page)
  await service(page, 'Pedicure').click()
  await expect(confirm(page)).toHaveCount(0)
  await expect(time(page, '14h')).toHaveAttribute('aria-pressed', 'false')
  const previous = page.getByRole('button', { name: 'Mês anterior' }), next = page.getByRole('button', { name: 'Próximo mês' })
  await expect(previous).toBeDisabled()
  await next.click()
  await expect(page.getByRole('heading', { name: 'fevereiro' })).toBeVisible()
  await next.click()
  // A agenda abre por 60 dias: até 2 de março.
  await expect(day(page, 'terça-feira, 2 de março')).toBeVisible()
  await expect(page.locator('.day')).toHaveCount(2)
  await expect(next).toBeDisabled()
})

test('os horários aparecem na tela assim que o dia é escolhido', async ({ page }) => {
  await backend(page)
  await page.goto('/')
  await service(page, 'Alongamento em gel').click()
  for (const name of ['sexta-feira, 1 de janeiro', 'sábado, 30 de janeiro']) {
    await day(page, name).click()
    await expect(page.getByRole('group', { name: 'Horário' })).toBeInViewport({ ratio: 1 })
  }
})

test('falha ao buscar horários tem saída, e serviço sem preço vai para o WhatsApp', async ({ page }) => {
  await backend(page, { daysDown: true, site: { ...bookable, services: [bookable.services[0]!, { ...bookable.services[1]!, price_cents: null }] } })
  await page.goto('/')
  await service(page, 'Manicure clássica').click()
  await expect(page.getByRole('alert')).toContainText('Não foi possível buscar os horários.')
  await service(page, 'Esmaltação em gel').click()
  await expect(section(page).getByRole('link', { name: 'Enviar pelo WhatsApp' })).toBeVisible()
})

test('pela página da reserva: salva no calendário, remarca e cancela', async ({ page }) => {
  const calls = await backend(page)
  await page.goto(`/reserva#${TOKEN}`)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('quinta-feira, 7 de janeiro')
  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Salvar no calendário' }).click()
  expect((await download).suggestedFilename()).toBe('reserva.ics')

  await page.getByRole('button', { name: 'Remarcar' }).click()
  await expect(page.getByRole('heading', { name: 'Para quando?' })).toBeFocused()
  await day(page, 'sexta-feira, 8 de janeiro').click()
  await time(page, '10h').click()
  await page.getByRole('button', { name: 'Confirmar novo horário' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('sexta-feira, 8 de janeiro')
  await expect(page.getByText('Novo horário confirmado.')).toBeVisible()

  await page.getByRole('button', { name: 'Cancelar reserva' }).click()
  const dialog = page.getByRole('dialog', { name: 'Cancelar a reserva?' })
  await dialog.getByRole('button', { name: 'Manter' }).click()
  await expect(dialog).toBeHidden()
  expect(calls.manage.some((c) => c.action === 'cancel')).toBe(false)
  await page.getByRole('button', { name: 'Cancelar reserva' }).click()
  await dialog.getByRole('button', { name: 'Sim, cancelar' }).click()
  await expect(page.locator('.ticket')).toContainText('Reserva cancelada, Maria Teste.')
  await expect(page.getByRole('button', { name: 'Remarcar' })).toHaveCount(0)
  expect(calls.manage.every((c) => c.token === TOKEN)).toBe(true)
})

test('fora do prazo não oferece mudança, e o saldo aparece certo', async ({ page }) => {
  await backend(page, { reservation: { ...reservation, can_cancel: false, can_reschedule: false, received_cents: 3000 } })
  await page.goto(`/reserva#${TOKEN}`)
  await expect(page.locator('.ticket')).toContainText('O prazo para mudar pelo site já passou.')
  await expect(page.getByRole('button', { name: /Remarcar|Cancelar reserva/ })).toHaveCount(0)
  expect((await page.locator('.ticket').innerText()).replace(/\u00a0/g, ' ')).toContain('R$ 30,00 já recebidos. Faltam R$ 90,00, no local.')
})

test('link incompleto ou desconhecido não mostra nada de ninguém', async ({ page }) => {
  const calls = await backend(page, { reservation: null })
  await page.goto('/reserva#incompleto')
  await expect(page.getByRole('heading', { name: 'Reserva não encontrada' })).toBeVisible()
  expect(calls.manage).toHaveLength(0)
  await page.goto(`/reserva#${TOKEN}`)
  await expect.poll(() => calls.manage.length).toBeGreaterThan(0)
  await expect(page.getByRole('heading', { name: 'Reserva não encontrada' })).toBeVisible()
  await expect(page.locator('.ticket')).toHaveCount(0)
})

test('o código secreto não sai no endereço de nenhuma requisição', async ({ page }) => {
  const urls: string[] = []
  page.on('request', (r) => urls.push(r.url().split('#')[0]!, r.headers().referer ?? ''))
  await backend(page)
  await page.goto(`/reserva#${TOKEN}`)
  await expect(page.locator('.ticket')).toBeVisible()
  expect(urls.some((u) => u.startsWith(API))).toBe(true)
  expect(urls.filter((u) => u.includes(TOKEN))).toEqual([])
})

for (const theme of ['light', 'dark'] as const) {
  test(`reserva acessível e sem corte no tema ${theme}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: theme, reducedMotion: 'reduce' })
    await backend(page)
    await choose(page)
    await confirm(page).click() // com as mensagens de erro à vista
    await page.waitForTimeout(400)
    expect(await axe(page)).toEqual([])
    expect(await fits(page)).toBe(true)
    await page.goto(`/reserva#${TOKEN}`)
    await page.getByRole('button', { name: 'Remarcar' }).click()
    await expect(page.locator('.day').first()).toBeVisible()
    await page.waitForTimeout(400)
    expect(await axe(page)).toEqual([])
    expect(await fits(page)).toBe(true)
    await page.getByRole('button', { name: 'Cancelar reserva' }).click()
    expect(await axe(page)).toEqual([])
  })
}
