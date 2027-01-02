import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useEffect, useRef, type CSSProperties } from 'react'
import { Button } from '../../components/ui'
import { longDay, monthName, shortWeekday, timeIn, weekday } from '../../lib/dates'
import type { PickerDay, PickerState } from './use-picker'

const note = ({ status, slots }: PickerDay) =>
  status === 'closed' ? 'fechado' : status === 'full' ? 'lotado' : status === 'limited' ? (slots.length === 1 ? 'resta 1' : `restam ${slots.length}`) : '\u00a0'

/** Os dias do mês, sobre fundo escuro: faixa que corre de lado no celular, calendário no computador. */
export function Calendar({ state }: { state: PickerState }) {
  const { month, days, day, loading, failed, previous, next } = state
  const none = !loading && !failed && days.every((d) => d.slots.length === 0)
  const arrow = 'grid size-13 place-items-center disabled:opacity-35 disabled:cursor-not-allowed'

  return (
    <>
      <div className="mt-8 flex items-center justify-between lg:justify-start lg:gap-3">
        <h3 aria-live="polite" className="text-4xl leading-none first-letter:uppercase lg:min-w-44">{monthName(month)}</h3>
        <div className="-mr-4 flex">
          <button type="button" className={arrow} aria-label="Mês anterior" disabled={!previous} onClick={() => previous?.()}><ChevronLeft size={28} strokeWidth={1.5} aria-hidden="true" /></button>
          <button type="button" className={arrow} aria-label="Próximo mês" disabled={!next} onClick={() => next?.()}><ChevronRight size={28} strokeWidth={1.5} aria-hidden="true" /></button>
        </div>
      </div>

      {failed ? (
        <div role="alert" className="mt-6">
          <p className="text-xl">Não foi possível buscar os horários.</p>
          <Button variant="light" className="mt-5" onClick={state.reload}>Tentar de novo</Button>
        </div>
      ) : (
        <>
          {/* A chave devolve a faixa ao começo quando o mês muda. */}
          <div key={month} role="group" aria-label="Dia" aria-busy={loading} className="days month">
            {days.map((d, i) => {
              const text = note(d)
              return (
                <button key={d.day} type="button" className="day" disabled={d.slots.length === 0} aria-pressed={d.day === day}
                  aria-label={text.trim() ? `${longDay(d.day)}, ${text}` : longDay(d.day)} onClick={() => state.pickDay(d.day)}
                  style={i === 0 ? { '--column': ((weekday(d.day) + 6) % 7) + 1 } as CSSProperties : undefined}>
                  <span>{shortWeekday(d.day)}</span>
                  <span className="font-display text-5xl leading-none">{Number(d.day.slice(8))}</span>
                  <span className="text-base">{text}</span>
                </button>
              )
            })}
          </div>
          {loading && <p role="status" className="sr-only">Buscando horários livres</p>}
          {none && <p role="status" className="mt-6 text-xl">Não há mais vagas em {monthName(month)}.</p>}
        </>
      )}
    </>
  )
}

function DayTimes({ day, slots, state }: { day: string; slots: string[]; state: PickerState }) {
  const box = useRef<HTMLDivElement>(null)
  // Só rola se os horários estiverem fora da tela. Sem animação: se a página ainda estiver se movendo no toque,
  // o navegador cancela a rolagem suave e os horários ficam escondidos. As chaves importam: navegadores novos
  // devolvem uma promessa aqui, e o React a trataria como função de limpeza.
  useEffect(() => { box.current?.scrollIntoView({ block: 'nearest', behavior: 'instant' }) }, [])
  return (
    <div ref={box} className="fade-in mb-12 scroll-my-6">
      <h3 className="text-4xl leading-none first-letter:uppercase">{longDay(day)}</h3>
      <div role="group" aria-label="Horário" className="times">
        {slots.map((s) => <button key={s} type="button" className="time" aria-pressed={s === state.slot} onClick={() => state.pickSlot(s)}>{timeIn(state.timezone, s)}</button>)}
      </div>
    </div>
  )
}

/** Horários livres do dia escolhido. Ficam ao lado do calendário no computador e logo abaixo dele no celular. */
export function Times({ state }: { state: PickerState }) {
  const chosen = state.days.find((d) => d.day === state.day)
  return chosen && chosen.slots.length > 0 ? <DayTimes key={chosen.day} day={chosen.day} slots={chosen.slots} state={state} /> : null
}
