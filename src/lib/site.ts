import * as v from 'valibot'
import { backend } from './backend'

/**
 * Contrato da função `public_site()` do banco: tudo o que a página inicial mostra.
 * Nada aqui é dado de cliente, e nenhum serviço ou preço fica fixo no código.
 */
const text = (max: number) => v.pipe(v.string(), v.trim(), v.minLength(1), v.maxLength(max))
const optional = (max: number) => v.nullable(text(max))
// Só https: impede que um endereço `javascript:` salvo no painel vire um link executável.
const httpsUrl = v.pipe(v.string(), v.url(), v.startsWith('https://'))
const time = v.pipe(v.string(), v.regex(/^([01]\d|2[0-3]):[0-5]\d$/))
const cents = v.pipe(v.number(), v.integer(), v.minValue(0))

const ServiceSchema = v.object({
  id: v.pipe(v.string(), v.uuid()),
  name: text(80),
  description: optional(600),
  image_url: v.nullable(httpsUrl),
  // `null`: ainda não informado. O site mostra "sob consulta" e nunca um valor inventado.
  price_cents: v.nullable(cents),
  duration_min: v.nullable(v.pipe(v.number(), v.integer(), v.minValue(1))),
  buffer_min: v.pipe(v.number(), v.integer(), v.minValue(0)),
  deposit_cents: v.nullable(cents),
})

export const SiteSchema = v.object({
  business: v.object({
    name: text(80),
    logo_url: v.nullable(httpsUrl),
    tagline: optional(120),
    professional_name: optional(80),
    about: optional(1500),
    portrait_url: v.nullable(httpsUrl),
    phone_e164: v.nullable(v.pipe(v.string(), v.regex(/^\+[1-9]\d{7,14}$/))),
    instagram: v.nullable(v.pipe(v.string(), v.regex(/^[\w.]{1,30}$/))),
    address: optional(240),
    map_url: v.nullable(httpsUrl),
    timezone: text(60),
    cancellation_policy: optional(2000),
    max_services: v.pipe(v.number(), v.integer(), v.minValue(1)),
  }),
  // `null`: reserva pelo site desligada no painel. Resta o pedido pelo WhatsApp.
  booking: v.optional(v.nullable(v.object({
    max_advance_days: v.pipe(v.number(), v.integer(), v.minValue(1)),
    change_notice_hours: v.pipe(v.number(), v.integer(), v.minValue(0)),
    payments: v.array(v.picklist(['full', 'deposit', 'in_person'])),
  })), null),
  services: v.array(ServiceSchema),
  hours: v.array(v.object({ weekday: v.pipe(v.number(), v.integer(), v.minValue(0), v.maxValue(6)), opens: time, closes: time })),
  gallery: v.array(v.object({ id: v.pipe(v.string(), v.uuid()), image_url: httpsUrl, alt: text(200) })),
})

export type Site = v.InferOutput<typeof SiteSchema>
export type Service = Site['services'][number]
export type SiteErrorKind = 'unconfigured' | 'offline' | 'unavailable'

export class SiteError extends Error {
  constructor(readonly kind: SiteErrorKind, options?: ErrorOptions) { super(kind, options) }
}

export async function fetchSite(signal: AbortSignal): Promise<Site> {
  if (!backend) {
    // Só em `npm run dev`: os dados reais de local/, se existirem, ou os fictícios. O build de produção elimina este trecho.
    if (import.meta.env.DEV) {
      const [local] = Object.values(import.meta.glob<{ site: Site }>('/local/previa.ts'))
      return (await (local ?? (() => import('../../tests/fixtures/site')))()).site
    }
    throw new SiteError('unconfigured')
  }
  if (!navigator.onLine) throw new SiteError('offline')
  let response: Response
  try {
    response = await fetch(`${backend.url}/rest/v1/rpc/public_site`, {
      method: 'POST',
      headers: { apikey: backend.key, 'Content-Type': 'application/json' },
      body: '{}',
      cache: 'no-store',
      signal: AbortSignal.any([signal, AbortSignal.timeout(12_000)]),
    })
  } catch (cause) {
    throw new SiteError(navigator.onLine ? 'unavailable' : 'offline', { cause })
  }
  if (!response.ok) throw new SiteError('unavailable', { cause: `HTTP ${response.status}` })
  try {
    return v.parse(SiteSchema, await response.json())
  } catch (cause) {
    throw new SiteError('unavailable', { cause })
  }
}
