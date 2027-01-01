import * as v from 'valibot'
import { describe, expect, it } from 'vitest'
import { cloudflareHeadersFile, readPublicEnv, securityHeaders } from '../../build/ambiente'
import { SiteSchema } from '../../src/lib/site'
import { site } from '../fixtures/site'

const ok = { VITE_SUPABASE_URL: 'https://abc.supabase.co', VITE_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_x' }

describe('variáveis do build', () => {
  it('aceita configuração pública ou ausente', () => {
    expect(readPublicEnv(ok).supabaseUrl).toBe('https://abc.supabase.co')
    expect(readPublicEnv({}).supabaseUrl).toBe('')
  })
  it.each([
    ['chave secreta', { ...ok, VITE_SUPABASE_PUBLISHABLE_KEY: 'sb_secret_x' }],
    ['chave JWT antiga', { ...ok, VITE_SUPABASE_PUBLISHABLE_KEY: 'eyJhbGciOi' }],
    ['URL sem chave', { VITE_SUPABASE_URL: ok.VITE_SUPABASE_URL }],
    ['URL sem https', { ...ok, VITE_SUPABASE_URL: 'http://abc.supabase.co' }],
    ['URL com caminho', { ...ok, VITE_SUPABASE_URL: 'https://abc.supabase.co/rest/v1' }],
    ['variável com nome de segredo', { ...ok, VITE_MP_ACCESS_TOKEN: 'x' }],
  ])('recusa %s', (_name, env) => expect(() => readPublicEnv(env)).toThrow())
})

describe('cabeçalhos', () => {
  it('libera somente o projeto Supabase configurado', () => {
    const csp = securityHeaders('https://abc.supabase.co')['Content-Security-Policy']!
    expect(csp).toContain("connect-src 'self' https://abc.supabase.co;")
    expect(csp).not.toMatch(/unsafe|\*/)
  })
  it('gera o formato do Cloudflare Pages', () => {
    expect(cloudflareHeadersFile({ A: 'b' })).toMatch(/^\/\*\n {2}A: b\n/)
  })
})

describe('contrato public_site', () => {
  const withBusiness = (patch: object) => ({ ...site, business: { ...site.business, ...patch } })
  const withService = (patch: object) => ({ ...site, services: [{ ...site.services[0], ...patch }] })
  it('aceita os dados de exemplo', () => expect(v.is(SiteSchema, site)).toBe(true))
  it('aceita salão sem nada opcional', () => {
    expect(v.is(SiteSchema, { ...withBusiness({ about: null, phone_e164: null, address: null, map_url: null, instagram: null, cancellation_policy: null }), services: [], hours: [] })).toBe(true)
  })
  it.each([
    ['link javascript:', withBusiness({ map_url: 'javascript:alert(1)' })],
    ['imagem sem https', withService({ image_url: 'http://x.com/a.jpg' })],
    ['preço quebrado', withService({ price_cents: 10.5 })],
    ['preço negativo', withService({ price_cents: -1 })],
    ['instagram com caminho', withBusiness({ instagram: '../x' })],
  ])('recusa %s', (_name, data) => expect(v.is(SiteSchema, data)).toBe(false))
})
