import { useCallback, useEffect, useRef, useState } from 'react'
import { ThemeToggle } from '../../components/theme-toggle'
import { Button, LinkButton, Notice } from '../../components/ui'
import { calendarFile, dayIn, longDay, timeIn } from '../../lib/dates'
import { duration, money, whatsappUrl } from '../../lib/format'
import { cancelReservation, daysForReservation, getReservation, isToken, messageFor, moveReservation, ReservationError, type Reservation } from '../../lib/reservation'
import type { Site } from '../../lib/site'
import { useSite } from '../../lib/use-site'
import { Calendar, Times } from './picker'
import { usePicker } from './use-picker'

const LEAD: Record<Reservation['status'], string> = {
  confirmed: 'Está marcado', held: 'Aguardando o pagamento', completed: 'Atendimento feito',
  cancelled: 'Reserva cancelada', expired: 'O prazo desta reserva acabou', no_show: 'Atendimento não realizado',
}

function Move({ token, business, maxDays, onMoved }: { token: string; business: Site['business']; maxDays: number; onMoved: (r: Reservation) => void }) {
  const load = useCallback((from: string, to: string, signal: AbortSignal) => daysForReservation(token, from, to, signal), [token])
  const picker = usePicker({ load, subject: token, timezone: business.timezone, maxDays })
  const [failure, setFailure] = useState<string | null>(null)
  const [sending, setSending] = useState(false)
  const title = useRef<HTMLHeadingElement>(null)
  useEffect(() => { title.current?.focus(); title.current?.scrollIntoView() }, [])
  const { slot } = picker

  const confirm = async () => {
    if (!slot) return
    setSending(true)
    setFailure(null)
    try { onMoved(await moveReservation(token, slot)); return } catch (error) {
      console.error('Falha ao remarcar:', error)
      setFailure(messageFor(error))
      if (error instanceof ReservationError && error.code === 'slot_unavailable') picker.reload()
    }
    setSending(false)
  }
  return (
    <section className="booking booking-online" aria-labelledby="remarcar-titulo">
      <div className="booking-days">
        <h2 id="remarcar-titulo" ref={title} tabIndex={-1} className="title max-w-[11ch] outline-none">Para quando?</h2>
        <Calendar state={picker} />
      </div>
      <div className="booking-side">
        <Times state={picker} />
        <p aria-live="polite" className="text-xl text-champagne first-letter:uppercase">{slot ? `${longDay(dayIn(business.timezone, slot))}, às ${timeIn(business.timezone, slot)}` : 'escolha o novo dia e horário'}</p>
        <p className="mt-3 text-on-deep-muted">O horário atual continua seu até você confirmar o novo.</p>
        {slot && <Button variant="light" className="fade-in mt-7 w-full" disabled={sending} onClick={() => void confirm()}>{sending ? 'Remarcando…' : 'Confirmar novo horário'}</Button>}
        {failure && <p role="alert" className="mt-5 text-xl text-champagne">{failure}</p>}
      </div>
    </section>
  )
}

function Ticket({ token, initial, site }: { token: string; initial: Reservation; site: Site }) {
  const { business, booking: rules } = site
  const [reservation, setReservation] = useState(initial)
  const [moving, setMoving] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const [sending, setSending] = useState(false)
  const dialog = useRef<HTMLDialogElement>(null)
  const { status, starts_at, services, total_cents: total, received_cents: received } = reservation
  const active = status === 'confirmed' || status === 'held'
  const minutes = services.reduce((sum, s) => sum + s.duration_min, 0)

  const save = () => {
    const url = URL.createObjectURL(new Blob([calendarFile(reservation, business)], { type: 'text/calendar' }))
    const link = Object.assign(document.createElement('a'), { href: url, download: 'reserva.ics' })
    link.click()
    setTimeout(() => URL.revokeObjectURL(url), 10_000)
  }
  const copy = async () => {
    try { await navigator.clipboard.writeText(window.location.href); setMessage('Link copiado.') } catch { setMessage('Não foi possível copiar. Copie o endereço desta página.') }
  }
  const cancel = async () => {
    setSending(true)
    try {
      setReservation(await cancelReservation(token))
      setMoving(false)
      setMessage(null)
    } catch (error) {
      console.error('Falha ao cancelar:', error)
      setMessage(messageFor(error))
    }
    setSending(false)
    dialog.current?.close()
  }

  return (
    <>
      <main className="ticket" data-active={active}>
        <div className="ticket-when">
          <p role="status" className="text-2xl text-muted">{LEAD[status]}, {reservation.name}.</p>
          <h1 className="title mt-4 max-w-[10ch] first-letter:uppercase">{longDay(dayIn(business.timezone, starts_at))}</h1>
          <p className="ticket-time">{timeIn(business.timezone, starts_at)}</p>
        </div>
        <div className="ticket-details">
          <h2 className="sr-only">Detalhes</h2>
          <ul className="grid gap-1.5 text-xl">
            {services.map((s, i) => <li key={i} className="flex justify-between gap-6"><span className="min-w-0 wrap-anywhere">{s.name}</span><span className="whitespace-nowrap tabular-nums">{money(s.price_cents)}</span></li>)}
          </ul>
          <p className="mt-5 flex items-baseline gap-4"><span className="font-display text-6xl leading-none">{money(total)}</span><span className="text-xl">{duration(minutes)}</span></p>
          {active && <p className="mt-2 text-muted">{received === 0 ? 'Para pagar no local.' : received < total ? `${money(received)} já recebidos. Faltam ${money(total - received)}, no local.` : 'Já está pago.'}</p>}
          {active && business.address && (
            <p className="mt-7 text-xl">{business.address}{business.map_url && <><br /><a className="link inline-flex min-h-11 items-center" href={business.map_url} target="_blank" rel="noopener noreferrer">Abrir no mapa</a></>}</p>
          )}
          <p className="mt-5 text-muted">Código da reserva: <span className="tracking-wider text-ink">{reservation.code}</span></p>

          {active ? (
            <>
              <div className="mt-8 flex flex-wrap gap-3">
                <Button onClick={save}>Salvar no calendário</Button>
                <Button variant="outline" onClick={() => void copy()}>Copiar link</Button>
              </div>
              <p className="mt-4 max-w-[38ch] text-muted">Guarde este link: é por ele que você volta aqui para remarcar ou cancelar. Quem tiver o link também pode.</p>
              <div className="mt-6 flex flex-wrap gap-x-8 text-xl">
                {reservation.can_reschedule && !moving && <button type="button" className="link min-h-11" onClick={() => { setMoving(true); setMessage(null) }}>Remarcar</button>}
                {reservation.can_cancel && <button type="button" className="link min-h-11" onClick={() => dialog.current?.showModal()}>Cancelar reserva</button>}
              </div>
              {!reservation.can_cancel && <p className="mt-4">O prazo para mudar pelo site já passou.{business.phone_e164 && <> <a className="link" href={whatsappUrl(business.phone_e164, [])} target="_blank" rel="noopener noreferrer">Fale pelo WhatsApp</a>.</>}</p>}
            </>
          ) : (
            <>
              {status === 'cancelled' && received > 0 && <p className="mt-6 text-xl">A devolução do valor pago não é automática. A profissional vai falar com você.</p>}
              <LinkButton href="/#servicos" className="mt-8">Marcar outro horário</LinkButton>
            </>
          )}
          {message && <p role="status" className="mt-5 text-xl">{message}</p>}
        </div>
      </main>
      {moving && active && <Move token={token} business={business} maxDays={rules?.max_advance_days ?? 60} onMoved={(r) => { setReservation(r); setMoving(false); setMessage('Novo horário confirmado.'); window.scrollTo({ top: 0 }) }} />}
      <dialog ref={dialog} className="confirm" aria-labelledby="cancelar-titulo">
        <h2 id="cancelar-titulo" className="text-5xl leading-none">Cancelar a reserva?</h2>
        <p className="mt-4 text-xl">O horário fica livre para outra pessoa.{received > 0 && ' A devolução do valor pago não é automática.'}</p>
        <div className="mt-7 flex flex-wrap gap-3">
          <Button disabled={sending} onClick={() => void cancel()}>{sending ? 'Cancelando…' : 'Sim, cancelar'}</Button>
          <Button variant="outline" onClick={() => dialog.current?.close()}>Manter</Button>
        </div>
      </dialog>
    </>
  )
}

type State = { status: 'loading' } | { status: 'ready'; reservation: Reservation } | { status: 'missing' } | { status: 'error'; text: string }

export function ReservationPage() {
  const [token, setToken] = useState(() => window.location.hash.slice(1))
  const [attempt, setAttempt] = useState(0)
  const key = `${token}|${attempt}`
  const [result, setResult] = useState<{ key: string; state: State } | null>(null)
  const { state: site, retry } = useSite()
  const valid = isToken(token)

  useEffect(() => {
    document.title = 'Sua reserva | Elieje Nails'
    const changed = () => setToken(window.location.hash.slice(1))
    window.addEventListener('hashchange', changed)
    return () => window.removeEventListener('hashchange', changed)
  }, [])

  useEffect(() => {
    if (!valid) return
    const controller = new AbortController()
    getReservation(token, controller.signal).then(
      (reservation) => { if (!controller.signal.aborted) setResult({ key, state: { status: 'ready', reservation } }) },
      (error: unknown) => {
        if (controller.signal.aborted) return
        const missing = error instanceof ReservationError && error.code === 'booking_not_found'
        if (!missing) console.error('Falha ao abrir a reserva:', error)
        setResult({ key, state: missing ? { status: 'missing' } : { status: 'error', text: messageFor(error) } })
      },
    )
    return () => controller.abort()
  }, [token, valid, key])

  const state: State = !valid ? { status: 'missing' } : result?.key === key ? result.state : { status: 'loading' }
  const ready = state.status === 'ready' && site.status === 'ready'
  const failed = state.status === 'error' || site.status === 'error'
  const again = () => { setAttempt((n) => n + 1); if (site.status === 'error') retry() }

  return (
    <div className="min-h-dvh">
      <header className="shell flex items-center justify-between pt-5">
        <a href="/" className="font-display text-4xl leading-none">{site.status === 'ready' ? site.site.business.name : 'Elieje Nails'}</a>
        <ThemeToggle className="-mr-3" />
      </header>
      {ready ? <Ticket key={key} token={token} initial={state.reservation} site={site.site} /> : (
        <main className="shell py-20">
          {state.status === 'missing' ? (
            <Notice title="Reserva não encontrada" action={<LinkButton href="/">Ver os serviços</LinkButton>}>Confira se o link está completo. Se precisar de ajuda, fale com a profissional.</Notice>
          ) : failed ? (
            <Notice title="Não foi possível abrir a reserva" action={<Button onClick={again}>Tentar de novo</Button>}>{state.status === 'error' ? state.text : 'Aguarde um instante e tente de novo.'}</Notice>
          ) : <p role="status" className="text-xl text-muted">Abrindo sua reserva…</p>}
        </main>
      )}
    </div>
  )
}
