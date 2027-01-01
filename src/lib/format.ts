import type { Service, Site } from './site'

const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })
export const money = (cents: number) => brl.format(cents / 100)

export function duration(minutes: number): string {
  const h = Math.floor(minutes / 60), m = minutes % 60
  return [h && `${h} h`, (m || !h) && `${m} min`].filter(Boolean).join(' ')
}

export function phone(e164: string): string {
  const br = /^\+55(\d{2})(\d{4,5})(\d{4})$/.exec(e164)
  return br ? `(${br[1]}) ${br[2]}-${br[3]}` : e164
}

/** Confere o formato antes de enviar. Quem decide e padroniza é o backend, com a mesma regra. */
export function validPhone(value: string): boolean {
  const raw = value.trim()
  if (!/^\+?[\d\s().-]+$/.test(raw)) return false
  let digits = raw.replace(/\D/g, '')
  if (!raw.startsWith('+')) {
    digits = digits.replace(/^0/, '')
    if (!(digits.startsWith('55') && digits.length >= 12)) digits = `55${digits}`
  }
  return digits.startsWith('55') ? /^55[1-9]{2}(9\d{8}|[2-5]\d{7})$/.test(digits) : /^[1-9]\d{7,14}$/.test(digits)
}

/** Soma a escolha. Um valor ainda não informado deixa o total em aberto, em vez de errado. */
export function totals(services: Service[]) {
  const sum = (values: (number | null)[]) => values.reduce((t, v) => (t === null || v === null ? null : t + v), 0 as number | null)
  return { cents: sum(services.map((s) => s.price_cents)), minutes: sum(services.map((s) => s.duration_min)) }
}

export function whatsappUrl(e164: string, services: Service[], preference?: string): string {
  const { cents, minutes } = totals(services)
  const total = [cents !== null && money(cents), minutes !== null && duration(minutes)].filter(Boolean).join(', ')
  const message = services.length
    ? ['Olá! Gostaria de agendar:', ...services.map((s) => `• ${s.name}`), preference && `Preferência: ${preference}`, total && `Total: ${total}`].filter(Boolean).join('\n')
    : 'Olá! Gostaria de tirar uma dúvida.'
  return `https://wa.me/${e164.slice(1)}?text=${encodeURIComponent(message)}`
}

/** "09:00" vira "09h" e "13:30" vira "13h30". */
export const clock = (time: string) => time.replace(':', 'h').replace(/h00$/, 'h')

const WEEKDAYS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado']

/** Semana começando na segunda, com os turnos de cada dia em ordem. */
export function weekSchedule(hours: Site['hours']) {
  return [1, 2, 3, 4, 5, 6, 0].map((weekday) => ({
    weekday,
    label: WEEKDAYS[weekday] ?? '',
    shifts: hours.filter((h) => h.weekday === weekday)
      .sort((a, b) => a.opens.localeCompare(b.opens))
      .map((h) => `${clock(h.opens)} às ${clock(h.closes)}`),
  }))
}

const list = new Intl.ListFormat('pt-BR', { type: 'conjunction' })

/** Junta dias seguidos com o mesmo expediente ("Terça a sexta") e reúne as folgas numa linha só. */
export function groupedSchedule(hours: Site['hours']) {
  const groups: { days: string[]; shifts: string[] }[] = []
  const closed: string[] = []
  let adjacent = false
  for (const { label, shifts } of weekSchedule(hours)) {
    if (shifts.length === 0) { closed.push(label); adjacent = false; continue }
    const last = groups.at(-1)
    if (adjacent && last && last.shifts.join() === shifts.join()) last.days.push(label)
    else groups.push({ days: [label], shifts })
    adjacent = true
  }
  const sentence = (text: string) => text.charAt(0) + text.slice(1).toLocaleLowerCase('pt-BR')
  return {
    open: groups.map(({ days, shifts }) => ({ label: sentence(days.length > 2 ? `${days[0]} a ${days.at(-1)}` : list.format(days)), shifts })),
    closed: closed.length ? sentence(list.format(closed)) : null,
  }
}

/** Dia da semana no fuso do salão, e não no do aparelho. */
export function weekdayIn(timezone: string, now = new Date()): number {
  const short = new Intl.DateTimeFormat('en-US', { timeZone: timezone, weekday: 'short' }).format(now)
  return ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(short)
}

export interface Day { iso: string; weekday: string; day: number; month: string; label: string; open: boolean; morning: boolean; afternoon: boolean }

/** Próximos dias no calendário do salão. Hoje só conta se o expediente ainda não terminou. */
export function upcomingDays(hours: Site['hours'], timezone: string, count: number, now = new Date()): Day[] {
  const format = (options: Intl.DateTimeFormatOptions, locale = 'pt-BR') => new Intl.DateTimeFormat(locale, { timeZone: 'UTC', ...options })
  const today = format({ timeZone: timezone }, 'en-CA').format(now)
  const time = format({ timeZone: timezone, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(now)
  return Array.from({ length: count }, (_, i) => {
    const date = new Date(`${today}T12:00:00Z`)
    date.setUTCDate(date.getUTCDate() + i)
    const shifts = hours.filter((h) => h.weekday === date.getUTCDay() && (i > 0 || h.closes > time))
    return {
      iso: date.toISOString().slice(0, 10),
      weekday: format({ weekday: 'short' }).format(date).replace('.', ''),
      day: date.getUTCDate(),
      month: format({ month: 'short' }).format(date).replace('.', ''),
      label: format({ weekday: 'long', day: 'numeric', month: 'long' }).format(date),
      open: shifts.length > 0,
      morning: shifts.some((h) => h.opens < '12:00' && (i > 0 || time < '12:00')),
      afternoon: shifts.some((h) => h.closes > '12:00'),
    }
  })
}
