import { Menu, X } from 'lucide-react'
import { useRef } from 'react'
import { ThemeToggle } from '../../components/theme-toggle'
import { LinkButton } from '../../components/ui'
import { duration, money, totals } from '../../lib/format'
import type { Service } from '../../lib/site'
import type { NavItem } from './cover'

/**
 * Barra ao alcance do polegar. No celular leva o menu e o agendamento; depois da escolha, mostra o resumo.
 * No computador só aparece quando há algo escolhido.
 */
export function Dock({ nav, services, today, hidden }: { nav: NavItem[]; services: Service[]; today: string | null; hidden: boolean }) {
  const menu = useRef<HTMLDialogElement>(null)
  const { cents, minutes } = totals(services)
  const count = services.length === 1 ? '1 serviço' : `${services.length} serviços`
  const chosen = services.length > 0
  return (
    <>
      <div className="dock" data-chosen={chosen} data-hidden={hidden} inert={hidden}>
        <button type="button" aria-label="Abrir menu" onClick={() => menu.current?.showModal()} className="grid size-13 shrink-0 place-items-center md:hidden"><Menu size={26} strokeWidth={1.5} aria-hidden="true" /></button>
        {chosen && (
          <section aria-label="Resumo da escolha" className="min-w-0 flex-1">
            <p aria-live="polite" className="leading-tight">
              {cents !== null && <span className="block font-display text-[1.75rem] leading-none">{money(cents)}</span>}
              <span className="whitespace-nowrap">{count}{minutes !== null && ','}</span>{minutes !== null && <> <span className="whitespace-nowrap">{duration(minutes)}</span></>}
            </p>
          </section>
        )}
        <LinkButton href={chosen ? '#agendar' : '#servicos'} className={chosen ? 'max-[400px]:pr-6 max-[400px]:pl-4' : 'flex-1'}>{chosen ? 'Escolher o dia' : 'Agendar horário'}</LinkButton>
      </div>
      <dialog ref={menu} aria-label="Menu" className="menu" onClick={(e) => { if ((e.target as Element).closest('a')) menu.current?.close() }}>
        <nav aria-label="Seções">
          <ul>{nav.map((item) => <li key={item.href}><a href={item.href} className="block py-2 font-display text-7xl leading-none">{item.label}</a></li>)}</ul>
        </nav>
        <div className="flex items-center justify-between gap-6">
          <p className="text-xl text-on-deep-muted">{today}</p>
          <div className="flex items-center">
            <ThemeToggle />
            <button type="button" aria-label="Fechar menu" onClick={() => menu.current?.close()} className="grid size-13 place-items-center"><X size={28} strokeWidth={1.5} aria-hidden="true" /></button>
          </div>
        </div>
      </dialog>
    </>
  )
}
