// Backend de reserva SIMULADO para os testes de interface, com as respostas no formato do backend real.
import type { Page } from '@playwright/test'
import type { AvailableDay, Reservation } from '../../src/lib/reservation'
import type { Site } from '../../src/lib/site'
import { site } from './site'

export const bookable: Site = { ...site, booking: { max_advance_days: 60, change_notice_hours: 24, payments: ['in_person'] } }
export const reservation: Reservation = {
  code: 'ABCD2345', status: 'confirmed', name: 'Maria Teste', starts_at: '2027-01-07T17:00:00+00:00', ends_at: '2027-01-07T19:30:00+00:00',
  total_cents: 12000, received_cents: 0, services: [{ name: 'Alongamento em gel', price_cents: 12000, duration_min: 150 }],
  can_cancel: true, can_reschedule: true,
}

type Body = Record<string, unknown>
interface Options { site?: Site; reservation?: Reservation | null; drop?: number; taken?: number; daysDown?: boolean }

function days(from: string, to: string): AvailableDay[] {
  const list: AvailableDay[] = []
  for (const d = new Date(`${from}T12:00:00Z`); d.toISOString().slice(0, 10) <= to; d.setUTCDate(d.getUTCDate() + 1)) {
    const day = d.toISOString().slice(0, 10)
    // Horários em UTC, como o banco devolve: 12h são 09h em Brasília.
    const at = (...times: string[]) => times.map((t) => `${day}T${t}:00+00:00`)
    if (d.getUTCDay() === 0) list.push({ day, status: 'closed', slots: [] })
    else if (day === '2027-01-05') list.push({ day, status: 'limited', slots: at('12:30', '17:00') })
    else if (day === '2027-01-06') list.push({ day, status: 'full', slots: [] })
    else list.push({ day, status: 'open', slots: at('12:00', '13:00', '14:00', '15:30', '17:00', '18:00', '19:30') })
  }
  return list
}

/** Responde às chamadas do site e devolve o que foi pedido. `drop`: quantas reservas perdem a resposta; `taken`: quantas encontram o horário ocupado. */
export async function backend(page: Page, options: Options = {}) {
  const calls = { booking: [] as Body[], manage: [] as Body[], days: [] as Body[] }
  let current = options.reservation === undefined ? reservation : options.reservation
  let { drop = 0, taken = 0 } = options
  await page.route('https://teste.supabase.co/**', async (route) => {
    const request = route.request(), path = new URL(request.url()).pathname
    const headers = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' }
    if (request.method() === 'OPTIONS') return route.fulfill({ status: 204, headers })
    const reply = (json: unknown, status = 200) => route.fulfill({ status, json, headers })
    const body = (request.postDataJSON() ?? {}) as Body
    if (path.endsWith('/public_site')) return reply(options.site ?? bookable)
    if (path.endsWith('/available_days')) {
      calls.days.push(body)
      return options.daysDown ? reply({ message: 'erro' }, 500) : reply(days(String(body.p_from), String(body.p_to)))
    }
    if (path.endsWith('/functions/v1/booking')) {
      calls.booking.push(body)
      if (taken-- > 0) return reply({ error: 'slot_unavailable' }, 409)
      current = { ...reservation, name: String(body.name), starts_at: String(body.starts_at) }
      if (drop-- > 0) return route.abort('connectionreset')
      return reply({ booking: current }, 201)
    }
    if (path.endsWith('/functions/v1/manage-booking')) {
      calls.manage.push(body)
      if (!current) return reply({ error: 'booking_not_found' }, 404)
      if (body.action === 'days') return reply({ days: days(String(body.from), String(body.to)) })
      if (body.action === 'reschedule') current = { ...current, starts_at: String(body.starts_at) }
      if (body.action === 'cancel') current = { ...current, status: 'cancelled', can_cancel: false, can_reschedule: false }
      return reply({ booking: current })
    }
    return route.fulfill({ status: 404, headers })
  })
  return calls
}
