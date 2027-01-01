import * as v from 'valibot'
import { backend } from './backend'

/** Horários livres e reserva. Preço, vaga e situação vêm sempre do backend; aqui só se mostra e se pede. */
const instant = v.pipe(v.string(), v.check((s) => !Number.isNaN(Date.parse(s))))
const cents = v.pipe(v.number(), v.integer(), v.minValue(0))

const DaysSchema = v.array(v.object({
  day: v.pipe(v.string(), v.isoDate()),
  status: v.picklist(['open', 'limited', 'full', 'closed']),
  slots: v.array(instant),
}))

const ReservationSchema = v.object({
  code: v.string(),
  status: v.picklist(['held', 'confirmed', 'completed', 'cancelled', 'expired', 'no_show']),
  name: v.string(),
  starts_at: instant,
  ends_at: instant,
  total_cents: cents,
  received_cents: cents,
  services: v.array(v.object({ name: v.string(), price_cents: cents, duration_min: v.pipe(v.number(), v.integer()) })),
  can_cancel: v.boolean(),
  can_reschedule: v.boolean(),
})

export type AvailableDay = v.InferOutput<typeof DaysSchema>[number]
export type Reservation = v.InferOutput<typeof ReservationSchema>

export class ReservationError extends Error {
  constructor(readonly code: string, options?: ErrorOptions) { super(code, options) }
}

const MESSAGES: Record<string, string> = {
  offline: 'Você está sem internet. Tente de novo quando a conexão voltar.',
  slot_unavailable: 'Esse horário acabou de ser ocupado. Escolha outro, por favor.',
  invalid_contact: 'Confira o nome e o telefone com DDD.',
  invalid_services: 'Um dos serviços escolhidos não está mais disponível. Recarregue a página e escolha de novo.',
  terms_required: 'Marque que concorda com as condições para reservar.',
  too_many_open_bookings: 'Este telefone já tem o máximo de reservas em aberto. Fale com a profissional para marcar mais.',
  too_many_requests: 'Foram muitas tentativas seguidas. Aguarde alguns minutos.',
  booking_disabled: 'A reserva pelo site está desligada no momento.',
  payment_option_unavailable: 'Essa forma de pagamento não está disponível no momento.',
  change_not_allowed: 'O prazo para mudar pelo site já passou. Fale com a profissional.',
}
export const messageFor = (error: unknown) =>
  (error instanceof ReservationError && MESSAGES[error.code]) || 'Não conseguimos concluir agora. Aguarde um instante e tente de novo.'

async function post(path: string, body: unknown, signal?: AbortSignal): Promise<unknown> {
  if (!backend) throw new ReservationError('unconfigured')
  let response: Response
  const timeout = AbortSignal.timeout(20_000)
  try {
    response = await fetch(`${backend.url}${path}`, {
      method: 'POST',
      headers: { apikey: backend.key, 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      cache: 'no-store',
      signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
    })
  } catch (cause) {
    throw new ReservationError(navigator.onLine ? 'unavailable' : 'offline', { cause })
  }
  const data = (await response.json().catch(() => null)) as { error?: unknown; code?: unknown; message?: unknown } | null
  if (response.ok) return data
  // As funções respondem { error }; a API do banco, { code: 'P0001', message }.
  const code = typeof data?.error === 'string' ? data.error : data?.code === 'P0001' && typeof data.message === 'string' ? data.message : 'unavailable'
  throw new ReservationError(code, { cause: `HTTP ${response.status}` })
}

const parse = <T extends v.GenericSchema>(schema: T, data: unknown): v.InferOutput<T> => {
  const result = v.safeParse(schema, data)
  if (!result.success) throw new ReservationError('unavailable', { cause: result.issues })
  return result.output
}
const reservation = (data: unknown) => parse(v.object({ booking: ReservationSchema }), data).booking

/** Código secreto da reserva. Nasce aqui para que reenviar o pedido, após uma queda, não crie outra reserva. */
export function newToken(): string {
  return btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(32)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}
export const isToken = (text: string) => /^[A-Za-z0-9_-]{43}$/.test(text)

export const availableDays = async (services: string[], from: string, to: string, signal: AbortSignal) =>
  parse(DaysSchema, await post('/rest/v1/rpc/available_days', { p_services: services, p_from: from, p_to: to }, signal))

export interface NewReservation { services: string[]; starts_at: string; name: string; phone: string; notes: string; terms_accepted: boolean; token: string }
export const createReservation = async (input: NewReservation) =>
  reservation(await post('/functions/v1/booking', { ...input, payment: 'in_person' }))

const manage = (body: Record<string, unknown>, signal?: AbortSignal) => post('/functions/v1/manage-booking', body, signal)
export const getReservation = async (token: string, signal: AbortSignal) => reservation(await manage({ token, action: 'get' }, signal))
export const cancelReservation = async (token: string) => reservation(await manage({ token, action: 'cancel' }))
export const moveReservation = async (token: string, starts_at: string) => reservation(await manage({ token, action: 'reschedule', starts_at }))
export const daysForReservation = async (token: string, from: string, to: string, signal: AbortSignal) =>
  parse(v.object({ days: DaysSchema }), await manage({ token, action: 'days', from, to }, signal)).days
