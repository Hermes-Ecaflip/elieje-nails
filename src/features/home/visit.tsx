import type { ReactNode } from 'react'
import { groupedSchedule, phone as formatPhone, whatsappUrl } from '../../lib/format'
import type { Site } from '../../lib/site'

function Out({ href, external = false, children }: { href: string; external?: boolean; children: ReactNode }) {
  return <a href={href} className="link inline-flex min-h-11 items-center wrap-anywhere" {...(external && { target: '_blank', rel: 'noopener noreferrer' })}>{children}</a>
}

export function Visit({ business, hours }: { business: Site['business']; hours: Site['hours'] }) {
  const { phone_e164: tel, instagram, address, map_url: map } = business
  const week = groupedSchedule(hours)
  return (
    <section id="contato" className="visit" aria-label="Endereço, horários e contato">
      {address && (
        <div className="visit-place">
          <h2 className="sr-only">Endereço</h2>
          <p className="title max-w-[17ch] wrap-anywhere">{address}</p>
          {map && <p className="mt-5 text-xl"><Out href={map} external>Abrir no mapa</Out></p>}
        </div>
      )}
      <div className="visit-hours">
        <h2 className="text-4xl leading-none">Horários</h2>
        {hours.length > 0 ? (
          <dl className="mt-5 grid gap-3 text-xl">
            {week.open.map((g) => <div key={g.label}><dt className="text-muted">{g.label}</dt><dd>{g.shifts.map((s) => <span key={s} className="block">{s}</span>)}</dd></div>)}
            {week.closed && <div><dt className="text-muted">{week.closed}</dt><dd>Fechado</dd></div>}
          </dl>
        ) : <p className="mt-5 text-xl text-muted">Consulte os horários pelo contato.</p>}
      </div>
      {(tel || instagram) && (
        <div className="visit-talk">
          <h2 className="text-4xl leading-none">Contato</h2>
          <ul className="mt-4 text-xl">
            {tel && <li><Out href={whatsappUrl(tel, [])} external>Conversar no WhatsApp</Out></li>}
            {tel && <li><Out href={`tel:${tel}`}>Ligar para {formatPhone(tel)}</Out></li>}
            {instagram && <li><Out href={`https://www.instagram.com/${instagram}/`} external>@{instagram} no Instagram</Out></li>}
          </ul>
        </div>
      )}
      {business.cancellation_policy && (
        <div className="visit-policy">
          <h2 className="text-4xl leading-none">Cancelamento e remarcação</h2>
          <p className="mt-5 max-w-[58ch] text-lg whitespace-pre-line text-muted">{business.cancellation_policy}</p>
        </div>
      )}
    </section>
  )
}
