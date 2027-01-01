import { useMemo, useState, type RefObject } from 'react'
import { LinkButton } from '../../components/ui'
import { duration, money, totals, upcomingDays, whatsappUrl } from '../../lib/format'
import type { Service, Site } from '../../lib/site'

interface Props { business: Site['business']; hours: Site['hours']; phone: string; services: Service[]; sectionRef: RefObject<HTMLElement | null> }

const PERIODS = [{ id: 'morning', label: 'De manhã' }, { id: 'afternoon', label: 'À tarde' }] as const
type Period = (typeof PERIODS)[number]['id']

/**
 * Pedido de horário. O dia é uma preferência, não uma reserva: quem confirma é a profissional, na conversa.
 * Os valores são informativos; o backend recalcula tudo quando a reserva on-line existir.
 */
export function Booking({ business, hours, phone, services, sectionRef }: Props) {
  const days = useMemo(() => upcomingDays(hours, business.timezone, 14), [hours, business.timezone])
  const [iso, setIso] = useState<string | null>(null)
  const [period, setPeriod] = useState<Period | null>(null)
  const day = days.find((d) => d.iso === iso)
  const part = day && period && day[period] ? PERIODS.find((p) => p.id === period) : undefined
  const preference = day && [day.label, part?.label.toLocaleLowerCase('pt-BR')].filter(Boolean).join(', ')
  const { cents, minutes } = totals(services)
  const who = business.professional_name?.split(' ')[0] ?? 'a profissional'

  return (
    <section ref={sectionRef} id="agendar" className="booking" aria-labelledby="agendar-titulo">
      <div className="booking-days">
        <h2 id="agendar-titulo" className="title max-w-[11ch]">Qual dia fica bom?</h2>
        <div role="group" aria-label="Dia de preferência" className="days">
          {days.map((d, i) => (
            <button key={d.iso} type="button" className="day" disabled={!d.open} aria-pressed={d.iso === iso} aria-label={d.open ? d.label : `${d.label}, fechado`} onClick={() => setIso(d.iso === iso ? null : d.iso)}>
              <span>{d.weekday}</span>
              <span className="font-display text-5xl leading-none">{d.day}</span>
              <span className="text-base">{d.open ? (i === 0 || d.day === 1 ? d.month : '\u00a0') : 'fechado'}</span>
            </button>
          ))}
        </div>
        {day && (
          <div role="group" aria-label="Período de preferência" className="fade-in mt-7 flex flex-wrap gap-3">
            {PERIODS.filter((p) => day[p.id]).map((p) => (
              <button key={p.id} type="button" className="period stroke-shape" aria-pressed={part?.id === p.id} onClick={() => setPeriod(period === p.id ? null : p.id)}>{p.label}</button>
            ))}
          </div>
        )}
      </div>
      <div className="booking-order">
        <h3 className="text-4xl leading-none">Seu pedido</h3>
        {services.length > 0 ? (
          <>
            <ul className="mt-5 grid gap-1.5 text-xl">
              {services.map((s) => (
                <li key={s.id} className="flex justify-between gap-6"><span className="min-w-0 wrap-anywhere">{s.name}</span>{s.price_cents !== null && <span className="whitespace-nowrap tabular-nums">{money(s.price_cents)}</span>}</li>
              ))}
            </ul>
            <p aria-live="polite" className="mt-4 text-xl text-champagne">{preference ? preference.charAt(0).toLocaleUpperCase('pt-BR') + preference.slice(1) : 'Dia a combinar'}</p>
            {(cents !== null || minutes !== null) && (
              <p className="mt-6 flex items-baseline gap-4">
                {cents !== null && <span className="font-display text-6xl leading-none">{money(cents)}</span>}
                {minutes !== null && <span className="text-xl">{duration(minutes)}</span>}
              </p>
            )}
            <LinkButton variant="light" href={whatsappUrl(phone, services, preference)} external className="mt-8 w-full">Enviar pelo WhatsApp</LinkButton>
            <p className="mt-4 text-on-deep-muted">A mensagem já vai escrita. O horário fica marcado quando {who} confirmar.</p>
          </>
        ) : (
          <>
            <p className="mt-5 text-xl text-on-deep-muted">Escolha pelo menos um serviço para montar o pedido.</p>
            <LinkButton variant="light" href="#servicos" className="mt-7">Ver serviços</LinkButton>
          </>
        )}
      </div>
    </section>
  )
}
