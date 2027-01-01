import AxeBuilder from '@axe-core/playwright'
import { expect, test as base, type Page } from '@playwright/test'
import type { Site } from '../../src/lib/site'
import { site as fixture } from '../fixtures/site'

const API = 'https://teste.supabase.co'
const uuid = (n: number) => `00000000-0000-4000-9000-${String(n).padStart(12, '0')}`
const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' }
const full: Site = {
  ...fixture,
  services: fixture.services.map((s, i) => (i === 0 ? { ...s, image_url: `${API}/ok-1.svg` } : i === 1 ? { ...s, image_url: `${API}/quebrada.jpg` } : s)),
  gallery: [1, 2, 3, 4, 5].map((n) => ({ id: uuid(n), image_url: `${API}/ok-${n}.svg`, alt: `Trabalho de teste ${n}` })),
}

async function mockSite(page: Page, data: unknown = full, status = 200) {
  await page.route(`${API}/**`, (route) => {
    const url = route.request().url()
    if (url.includes('/ok-')) return route.fulfill({ contentType: 'image/svg+xml', headers: cors, body: '<svg xmlns="http://www.w3.org/2000/svg" width="600" height="800"><rect width="600" height="800" fill="#d9a9a4"/></svg>' })
    if (!url.endsWith('/rest/v1/rpc/public_site')) return route.fulfill({ status: 404, headers: cors })
    return route.fulfill({ status, json: data, headers: cors })
  })
}

// Qualquer erro de JavaScript ou violação de CSP derruba o teste.
const test = base.extend<{ problems: string[] }>({
  problems: [async ({ page }, use) => {
    const problems: string[] = []
    page.on('pageerror', (e) => problems.push(e.message))
    page.on('console', (m) => { if (/Content Security Policy/i.test(m.text())) problems.push(m.text()) })
    await use(problems)
    expect(problems).toEqual([])
  }, { auto: true }],
})

const fits = async (page: Page) => (await page.evaluate(() => document.documentElement.scrollWidth)) <= page.viewportSize()!.width
const axe = async (page: Page) =>
  (await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()).violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(' | ')}`)

test('mostra catálogo, galeria, expediente e política', async ({ page }) => {
  await mockSite(page)
  await page.goto('/')
  await expect(page.locator('main .service')).toHaveCount(6)
  const gel = page.locator('main .service', { hasText: 'Alongamento em gel' }).first()
  for (const text of ['R$ 120,00', '2 h 30 min', 'Sinal de R$ 30,00']) await expect(gel.getByText(text).filter({ visible: true })).toHaveCount(1)
  await expect(page.getByRole('img', { name: /Trabalho de teste/ })).toHaveCount(5)
  await expect(page.getByText('Segunda a sábado')).toBeVisible()
  await expect(page.locator('.visit')).toContainText('09h às 19h')
  await expect(page.getByRole('heading', { name: 'Cancelamento e remarcação' })).toBeVisible()
  expect(await fits(page)).toBe(true)
})

test('envia só a chave publicável ao backend', async ({ page }) => {
  await mockSite(page)
  const request = page.waitForRequest((r) => r.url().endsWith('public_site') && r.method() === 'POST')
  await page.goto('/')
  const headers = await (await request).allHeaders()
  expect(headers.apikey).toBe('sb_publishable_teste')
  expect(headers.authorization).toBeUndefined()
})

test('soma os serviços e respeita o limite', async ({ page }) => {
  await mockSite(page)
  await page.goto('/')
  const pick = (name: string) => page.getByRole('button', { name: `Escolher ${name}`, exact: true })
  const bar = page.getByRole('region', { name: 'Resumo da escolha' })
  await expect(pick('Pedicure')).toBeVisible()
  await expect(bar).toHaveCount(0)
  await pick('Manicure clássica').click()
  await pick('Alongamento em gel').click()
  await expect(bar).toContainText('R$ 165,00')
  await expect(bar).toContainText('2 serviços, 3 h 20 min')
  await pick('Pedicure').click()
  await expect(pick('Blindagem')).toBeDisabled()
  await pick('Pedicure').click()
  await expect(pick('Blindagem')).toBeEnabled()
  // A barra fixa não pode esconder o fim da página.
  await page.evaluate(() => window.scrollTo({ top: document.body.scrollHeight, behavior: 'instant' }))
  await page.waitForTimeout(500) // fim da entrada da barra
  const footer = (await page.locator('footer p').boundingBox())!, box = (await bar.boundingBox())!
  expect(footer.y + footer.height).toBeLessThanOrEqual(box.y)
  expect(await fits(page)).toBe(true)
})

test('monta o pedido com serviço, dia e período e leva ao WhatsApp', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2027-01-01T11:00:00Z')) // sexta, 08h em Brasília
  await mockSite(page)
  await page.goto('/')
  const booking = page.locator('#agendar')
  // Sem serviço escolhido, não há o que enviar.
  await expect(booking.getByRole('link')).toHaveText('Ver serviços')
  await page.getByRole('button', { name: 'Escolher Alongamento em gel' }).click()
  await page.getByRole('region', { name: 'Resumo da escolha' }).locator('xpath=..').getByRole('link', { name: 'Escolher o dia' }).click()
  await expect(page.getByRole('button', { name: 'domingo, 3 de janeiro, fechado' })).toBeDisabled()
  await booking.getByRole('button', { name: 'terça-feira, 5 de janeiro' }).click()
  await booking.getByRole('button', { name: 'À tarde' }).click()
  await expect(booking).toContainText('Terça-feira, 5 de janeiro, à tarde')
  const href = new URL((await booking.getByRole('link', { name: 'Enviar pelo WhatsApp' }).getAttribute('href'))!)
  expect(href.host).toBe('wa.me')
  expect(href.searchParams.get('text')!.replace(/\u00a0/g, ' ')).toBe('Olá! Gostaria de agendar:\n• Alongamento em gel\nPreferência: terça-feira, 5 de janeiro, à tarde\nTotal: R$ 120,00, 2 h 30 min')
  // A barra sai de cena quando o pedido está à vista.
  await expect(page.locator('.dock')).toHaveAttribute('data-hidden', 'true')
})

test('serviço sem preço aparece sem valor inventado', async ({ page }) => {
  await mockSite(page, { ...full, services: full.services.map((s) => ({ ...s, price_cents: null, duration_min: null, deposit_cents: null })) })
  await page.goto('/')
  await expect(page.locator('.catalog')).toContainText('Valores e duração são combinados na conversa.')
  await page.getByRole('button', { name: 'Escolher Pedicure' }).click()
  await expect(page.locator('#agendar')).toContainText('Pedicure')
  await expect(page.locator('main')).not.toContainText('R$')
})

test('sem fotos, a capa continua inteira', async ({ page }) => {
  await mockSite(page, { ...full, gallery: [], services: fixture.services })
  await page.goto('/')
  await expect(page.locator('.service')).toHaveCount(6)
  await expect(page.locator('main img, header img')).toHaveCount(0)
  // O texto começa depois ou abaixo da perna do "j", que termina a 1,22 em da esquerda e 0,25 em abaixo da linha.
  const clear = await page.evaluate(() => {
    const h1 = document.querySelector('h1')!, size = parseFloat(getComputedStyle(h1).fontSize), name = h1.getBoundingClientRect()
    const text = document.querySelector('.cover-text p')!.getBoundingClientRect()
    return text.left >= name.left + 1.22 * size || text.top >= name.bottom + 0.25 * size
  })
  expect(clear).toBe(true)
  await expect(page.getByRole('heading', { name: 'Trabalhos' })).toHaveCount(0)
  expect(await fits(page)).toBe(true)
})

test('o menu do celular leva às seções e fecha', async ({ page }) => {
  await mockSite(page)
  await page.goto('/')
  await expect(page.locator('.service')).toHaveCount(6)
  const open = page.getByRole('button', { name: 'Abrir menu' })
  test.skip(!(await open.isVisible()), 'só existe no celular')
  await open.click()
  const menu = page.getByRole('dialog', { name: 'Menu' })
  await expect(menu).toBeVisible()
  expect(await axe(page)).toEqual([])
  await menu.getByRole('link', { name: 'Contato' }).click()
  await expect(menu).toBeHidden()
  await expect(page.locator('#contato')).toBeInViewport()
})

for (const theme of ['light', 'dark'] as const) {
  test(`acessibilidade no tema ${theme}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: theme, reducedMotion: 'reduce' })
    await mockSite(page)
    await page.goto('/')
    await page.getByRole('button', { name: 'Escolher Pedicure' }).click()
    await page.locator('.day:enabled').nth(1).click()
    await page.locator('.period').first().click()
    await expect(page.locator('html')).toHaveAttribute('data-theme', theme)
    await page.waitForTimeout(400) // fim das transições de cor
    expect(await axe(page)).toEqual([])
  })
}

test('lembra o tema escolhido', async ({ page }) => {
  await mockSite(page)
  await page.goto('/')
  await expect(page.locator('.service')).toHaveCount(6)
  const menu = page.getByRole('button', { name: 'Abrir menu' })
  if (await menu.isVisible()) await menu.click()
  await page.getByRole('button', { name: 'Usar tema escuro' }).click()
  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
})

test('recupera-se de falha do backend', async ({ page }) => {
  await mockSite(page, { message: 'erro' }, 500)
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Não foi possível carregar os serviços' })).toBeVisible()
  await page.unrouteAll()
  await mockSite(page)
  await page.getByRole('button', { name: 'Tentar de novo' }).click()
  await expect(page.locator('main .service')).toHaveCount(6)
})

test('queda de conexão com o backend é tratada', async ({ page }) => {
  await page.route(`${API}/**`, (r) => r.abort('connectionfailed'))
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Não foi possível carregar os serviços' })).toBeVisible()
})

test('o cabeçalho não se sobrepõe', async ({ page }) => {
  await mockSite(page)
  await page.goto('/')
  await page.evaluate(() => document.fonts.ready)
  const name = (await page.locator('h1').boundingBox())!
  expect(name.x).toBeGreaterThanOrEqual(0)
  expect(name.x + name.width).toBeLessThanOrEqual(page.viewportSize()!.width)
  const links = page.getByRole('navigation', { name: 'Principal' })
  const nav = (await links.isVisible()) ? await links.boundingBox() : null
  if (nav) expect(nav.y + nav.height).toBeLessThanOrEqual(name.y)
})

test('palavras comuns não quebram no meio', async ({ page }) => {
  await mockSite(page)
  await page.goto('/')
  await expect(page.locator('.service h3')).toHaveCount(6)
  await page.evaluate(() => document.fonts.ready)
  // Cada palavra deve ocupar uma única linha.
  const broken = await page.locator('.service h3').evaluateAll((titles) => titles.flatMap((h) => {
    const node = h.firstChild!, text = node.textContent ?? ''
    return [...text.matchAll(/\S+/g)].filter((m) => {
      const range = document.createRange()
      range.setStart(node, m.index); range.setEnd(node, m.index + m[0].length)
      return new Set([...range.getClientRects()].map((r) => Math.round(r.top))).size > 1
    }).map((m) => m[0])
  }))
  expect(broken).toEqual([])
})

test('não mostra dados fora do contrato', async ({ page }) => {
  await mockSite(page, { ...full, business: { ...full.business, map_url: 'javascript:alert(1)' } })
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Não foi possível carregar os serviços' })).toBeVisible()
  await expect(page.locator('a[href^="javascript"]')).toHaveCount(0)
})

test('texto malicioso aparece como texto, e nomes longos cabem na tela', async ({ page }) => {
  const name = '<img src=x onerror=alert(1)>' + 'Alongamento'.repeat(4)
  await mockSite(page, { ...full, services: [{ ...full.services[2]!, name }] })
  await page.goto('/')
  await expect(page.getByRole('heading', { name })).toBeVisible()
  await expect(page.locator('img[src="x"]')).toHaveCount(0)
  expect(await fits(page)).toBe(true)
})

test('sem telefone não oferece agendamento que não funciona', async ({ page }) => {
  await mockSite(page, { ...full, business: { ...full.business, phone_e164: null } })
  await page.goto('/')
  await expect(page.locator('main .service')).toHaveCount(6)
  await expect(page.getByRole('button', { name: /^Escolher/ })).toHaveCount(0)
})

test('sem backend configurado avisa e não inventa serviços', async ({ page }) => {
  await page.goto('http://127.0.0.1:4174/')
  await expect(page.getByRole('heading', { name: 'Estamos preparando tudo' })).toBeVisible()
  await expect(page.getByText('Manicure clássica')).toHaveCount(0)
})

test('endereço inexistente mostra página própria', async ({ page }) => {
  await page.goto('/nao-existe')
  await expect(page.getByRole('heading', { name: 'Página não encontrada' })).toBeVisible()
})

test.describe('PWA', () => {
  test.use({ serviceWorkers: 'allow' })
  test('abre sem internet e recarrega os serviços quando ela volta', async ({ page, context, browserName }) => {
    test.skip(browserName === 'webkit', 'o modo offline do Playwright não cobre service worker no WebKit')
    await context.route(`${API}/**`, (r) => r.fulfill({ json: full, headers: cors }))
    await page.goto('/')
    await page.evaluate(() => navigator.serviceWorker.ready)
    await page.reload()
    await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true)
    const cached = await page.evaluate(async () => (await Promise.all((await caches.keys()).map(async (k) => (await (await caches.open(k)).keys()).map((r) => r.url)))).flat())
    expect(cached.filter((u) => u.includes('supabase'))).toEqual([])
    await context.unrouteAll()
    await context.setOffline(true)
    await page.reload()
    await expect(page.getByRole('heading', { name: 'Você está sem internet' })).toBeVisible()
    await context.route(`${API}/**`, (r) => r.fulfill({ json: full, headers: cors }))
    await context.setOffline(false)
    await expect(page.locator('main .service')).toHaveCount(6)
  })
})
