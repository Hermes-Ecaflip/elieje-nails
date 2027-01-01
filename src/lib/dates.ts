import { clock } from './format'
import type { Reservation } from './reservation'
import type { Site } from './site'

// Dias são textos AAAA-MM-DD no calendário do salão, e não no fuso do aparelho.
const utc = (iso: string) => new Date(`${iso}T12:00:00Z`)
const write = (date: Date) => date.toISOString().slice(0, 10)
const show = (iso: string, options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('pt-BR', { timeZone: 'UTC', ...options }).format(utc(iso))

export const dayIn = (timezone: string, when: Date | string = new Date()) => new Intl.DateTimeFormat('en-CA', { timeZone: timezone }).format(new Date(when))
export const addDays = (iso: string, n: number) => { const d = utc(iso); d.setUTCDate(d.getUTCDate() + n); return write(d) }
export const addMonths = (month: string, n: number) => { const d = utc(`${month}-01`); d.setUTCMonth(d.getUTCMonth() + n); return write(d).slice(0, 7) }
export const monthEnd = (month: string) => addDays(`${addMonths(month, 1)}-01`, -1)
export const monthName = (month: string) => show(`${month}-01`, { month: 'long' })
export const weekday = (iso: string) => utc(iso).getUTCDay()
export const shortWeekday = (iso: string) => show(iso, { weekday: 'short' }).replace('.', '')
export const longDay = (iso: string) => show(iso, { weekday: 'long', day: 'numeric', month: 'long' })

export function daysBetween(from: string, to: string): string[] {
  const days: string[] = []
  for (let day = from; day <= to; day = addDays(day, 1)) days.push(day)
  return days
}

/** "14h" ou "14h30", no fuso do salão. */
export const timeIn = (timezone: string, when: string) =>
  clock(new Intl.DateTimeFormat('pt-BR', { timeZone: timezone, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date(when)))

/** Arquivo para o calendário do celular. Não leva o link secreto, porque calendários costumam ser compartilhados. */
export function calendarFile(reservation: Reservation, business: Site['business'], now = new Date()): string {
  const stamp = (when: Date | string) => new Date(when).toISOString().replace(/[-:]|\.\d{3}/g, '')
  const text = (value: string) => value.replace(/[\\;,]/g, '\\$&').replace(/\r?\n/g, '\\n')
  return [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Elieje Nails//Reserva//PT', 'BEGIN:VEVENT',
    `UID:${reservation.code}@elieje-nails`, `DTSTAMP:${stamp(now)}`,
    `DTSTART:${stamp(reservation.starts_at)}`, `DTEND:${stamp(reservation.ends_at)}`,
    `SUMMARY:${text(business.name)}`,
    `DESCRIPTION:${text(reservation.services.map((s) => s.name).join(', '))}`,
    ...(business.address ? [`LOCATION:${text(business.address)}`] : []),
    'END:VEVENT', 'END:VCALENDAR', '',
  ].join('\r\n')
}
