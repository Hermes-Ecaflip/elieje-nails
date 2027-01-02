import { useCallback, useRef, useState, type FormEvent, type ReactNode, type RefObject } from 'react'
import { Button, LinkButton } from '../../components/ui'
import { dayIn, longDay, timeIn } from '../../lib/dates'
import { duration, money, totals, validPhone, whatsappUrl } from '../../lib/format'
import { availableDays, createReservation, messageFor, newToken, ReservationError } from '../../lib/reservation'
import type { Service, Site } from '../../lib/site'
import { Calendar, Times } from './picker'
import { usePicker } from './use-picker'

interface Props { business: Site['business']; rules: NonNullable<Site['booking']>; services: Service[]; sectionRef: RefObject<HTMLElement | null> }
type Field = 'name' | 'phone' | 'terms'

function Input({ id, label, error, children }: { id: string; label: string; error?: string | undefined; children: ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="block text-on-deep-muted">{label}</label>
      {children}
      {error && <p id={`${id}-erro`} className="mt-2 text-champagne">{error}</p>}
    </div>
  )
}

/** Reserva de verdade: o horário só é prometido depois que o backend responde. */
export function OnlineBooking({ business, rules, services, sectionRef }: Props) {
  const subject = services.map((s) => s.id).join(',')
  const load = useCallback((from: string, to: string, signal: AbortSignal) => availableDays(subject.split(','), from, to, signal), [subject])
  const picker = usePicker({ load, subject, timezone: business.timezone, maxDays: rules.max_advance_days })
  const [contact, setContact] = useState({ name: '', phone: '', notes: '' })
  const [terms, setTerms] = useState(false)
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({})
  const [failure, setFailure] = useState<string | null>(null)
  const [sending, setSending] = useState(false)
  const token = useRef<string | null>(null)
  const { cents, minutes } = totals(services)
  const { slot } = picker
  const when = slot && `${longDay(dayIn(business.timezone, slot))}, às ${timeIn(business.timezone, slot)}`

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (sending || !slot) return
    const found: typeof errors = {
      ...(!contact.name.trim() && { name: 'Escreva seu nome.' }),
      ...(!validPhone(contact.phone) && { phone: 'Escreva o telefone com DDD, como (61) 91234-5678.' }),
      ...(!terms && { terms: 'Marque que concorda para reservar.' }),
    }
    setErrors(found)
    setFailure(null)
    const first = Object.keys(found)[0]
    if (first) { document.getElementById(`reserva-${first}`)?.focus(); return }
    setSending(true)
    try {
      // O mesmo código em toda tentativa: se a resposta se perder, reenviar encontra a reserva já feita.
      token.current ??= newToken()
      const mine = token.current
      await createReservation({ services: services.map((s) => s.id), starts_at: slot, ...contact, terms_accepted: terms, token: mine })
      token.current = null
      // O código vai depois do "#", parte do endereço que não é enviada a servidor nenhum.
      window.location.assign(`/reserva#${mine}`)
    } catch (error) {
      console.error('Falha ao reservar:', error)
      setFailure(messageFor(error))
      if (error instanceof ReservationError && error.code === 'slot_unavailable') picker.reload()
    }
    setSending(false)
  }

  const field = (id: Field | 'notes') => ({
    id: `reserva-${id}`, className: 'field', disabled: sending,
    ...(id !== 'notes' && errors[id] && { 'aria-invalid': true, 'aria-describedby': `reserva-${id}-erro` }),
  })

  return (
    <section ref={sectionRef} id="agendar" className="booking booking-online" aria-labelledby="agendar-titulo">
      <div className="booking-days">
        <h2 id="agendar-titulo" className="title max-w-[11ch]">Qual dia fica bom?</h2>
        {services.length > 0 ? <Calendar state={picker} /> : (
          <div className="mt-7">
            <p className="max-w-[34ch] text-xl text-on-deep-muted">Escolha primeiro o que você quer fazer. Os horários livres dependem do tempo de cada serviço.</p>
            <LinkButton variant="light" href="#servicos" className="mt-7">Ver serviços</LinkButton>
          </div>
        )}
      </div>

      {services.length > 0 && (
        <div className="booking-side">
        <Times state={picker} />
        <form noValidate onSubmit={(e) => void submit(e)} aria-label="Seu pedido">
          <h3 className="text-4xl leading-none">Seu pedido</h3>
          <ul className="mt-5 grid gap-1.5 text-xl">
            {services.map((s) => (
              <li key={s.id} className="flex justify-between gap-6"><span className="min-w-0 wrap-anywhere">{s.name}</span>{s.price_cents !== null && <span className="whitespace-nowrap tabular-nums">{money(s.price_cents)}</span>}</li>
            ))}
          </ul>
          <p aria-live="polite" className="mt-4 text-xl text-champagne first-letter:uppercase">{when ?? 'escolha o dia e o horário'}</p>
          {cents !== null && minutes !== null && (
            <p className="mt-6 flex items-baseline gap-4"><span className="font-display text-6xl leading-none">{money(cents)}</span><span className="text-xl">{duration(minutes)}</span></p>
          )}
          <p className="mt-2 text-on-deep-muted">Você paga no local, no dia do atendimento.</p>

          {slot && (
            <div className="fade-in mt-9 grid gap-6">
              <Input id="reserva-name" label="Seu nome" error={errors.name}>
                <input {...field('name')} autoComplete="name" maxLength={120} value={contact.name} onChange={(e) => setContact({ ...contact, name: e.target.value })} />
              </Input>
              <Input id="reserva-phone" label="Telefone com DDD" error={errors.phone}>
                <input {...field('phone')} type="tel" autoComplete="tel" maxLength={30} value={contact.phone} onChange={(e) => setContact({ ...contact, phone: e.target.value })} />
              </Input>
              <Input id="reserva-notes" label="Alguma observação? (opcional)">
                <textarea {...field('notes')} rows={2} maxLength={500} value={contact.notes} onChange={(e) => setContact({ ...contact, notes: e.target.value })} />
              </Input>
              <div>
                <p>{rules.change_notice_hours > 0 ? `Você pode cancelar ou remarcar pelo site até ${rules.change_notice_hours} horas antes.` : 'Você pode cancelar ou remarcar pelo site até a hora marcada.'}</p>
                {business.cancellation_policy && (
                  <details className="mt-2">
                    <summary className="link cursor-pointer py-2">Ler a política de cancelamento</summary>
                    <p className="mt-2 whitespace-pre-line text-on-deep-muted">{business.cancellation_policy}</p>
                  </details>
                )}
                <label className="mt-3 flex cursor-pointer items-center gap-4 py-2">
                  <input {...field('terms')} type="checkbox" className="tick" checked={terms} onChange={(e) => setTerms(e.target.checked)} />
                  <span>Li e concordo com essas condições</span>
                </label>
                {errors.terms && <p id="reserva-terms-erro" className="mt-1 text-champagne">{errors.terms}</p>}
              </div>
              <div>
                <Button type="submit" variant="light" className="w-full" disabled={sending}>{sending ? 'Reservando…' : 'Confirmar reserva'}</Button>
                <p className="mt-4 text-on-deep-muted">Nome e telefone servem só para cuidar dos seus atendimentos.</p>
                {/* Em outra aba, para não perder o que já foi preenchido. */}
                <p><a className="link inline-flex min-h-11 items-center" href="/privacidade" target="_blank" rel="noopener">Como cuidamos dos seus dados</a></p>
              </div>
            </div>
          )}
          {failure && <p role="alert" className="mt-5 text-xl text-champagne">{failure}</p>}
          {business.phone_e164 && <p className="mt-6"><a className="link inline-flex min-h-11 items-center" href={whatsappUrl(business.phone_e164, services)} target="_blank" rel="noopener noreferrer">Prefiro combinar pelo WhatsApp</a></p>}
        </form>
        </div>
      )}
    </section>
  )
}
