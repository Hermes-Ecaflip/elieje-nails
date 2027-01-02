import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { Button, Notice } from '../../components/ui'
import { weekdayIn, weekSchedule } from '../../lib/format'
import type { SiteErrorKind } from '../../lib/site'
import { useSite } from '../../lib/use-site'
import { OnlineBooking } from '../booking/online-booking'
import { About } from './about'
import { Booking } from './booking'
import { Catalog } from './catalog'
import { Cover } from './cover'
import { Dock } from './dock'
import { Visit } from './visit'
import { Works } from './works'

const ERRORS: Record<SiteErrorKind, { title: string; text: string; retry: boolean }> = {
  unconfigured: { title: 'Estamos preparando tudo', text: 'O catálogo de serviços ainda não foi publicado. Volte em breve.', retry: false },
  offline: { title: 'Você está sem internet', text: 'Os serviços aparecem assim que a conexão voltar.', retry: true },
  unavailable: { title: 'Não foi possível carregar os serviços', text: 'Aguarde um instante e tente de novo.', retry: true },
}

/** Diz se o elemento está na tela, para a barra não repetir o botão que já está à vista. */
function useOnScreen(ready: boolean) {
  const ref = useRef<HTMLElement>(null)
  const [visible, setVisible] = useState(false)
  useEffect(() => {
    if (!ready || !ref.current) return
    const observer = new IntersectionObserver(([entry]) => setVisible(!!entry?.isIntersecting), { rootMargin: '-35% 0px' })
    observer.observe(ref.current)
    return () => observer.disconnect()
  }, [ready])
  return { ref, visible }
}

const page = (name: string) => ({ className: 'page', style: { '--chars': name.length } as CSSProperties })

export function Home() {
  const { state, retry } = useSite()
  const [selected, setSelected] = useState<string[]>([])
  const site = state.status === 'ready' ? state.site : null
  const booking = useOnScreen(!!site)

  if (!site) {
    return (
      <div {...page('Elieje Nails')}>
        <Cover business={null} photo={undefined} slot={state.status === 'loading'} today={null} nav={[]} />
        <main className="shell pb-24">
          {state.status === 'loading' && <p role="status" className="sr-only">Carregando os serviços</p>}
          {state.status === 'error' && (
            <Notice title={ERRORS[state.kind].title} action={ERRORS[state.kind].retry && <Button onClick={retry}>Tentar de novo</Button>}>{ERRORS[state.kind].text}</Notice>
          )}
        </main>
      </div>
    )
  }

  const { business, services, hours, gallery } = site
  const phone = business.phone_e164
  const chosen = services.filter((s) => selected.includes(s.id))
  // Só o pagamento no local existe por enquanto. Serviço sem preço ou duração é combinado na conversa.
  const rules = site.booking?.payments.includes('in_person') ? site.booking : null
  const online = rules && chosen.every((s) => s.price_cents !== null && s.duration_min !== null) ? rules : null
  const canSelect = !!phone || !!rules
  // A ordem da galeria é definida no painel: a 1ª foto é a capa, a 2ª acompanha os serviços, e as demais formam o ensaio.
  const [cover, companion, ...works] = gallery
  const shifts = weekSchedule(hours).find((d) => d.weekday === weekdayIn(business.timezone))?.shifts ?? []
  const today = hours.length ? (shifts.length ? `Hoje, ${shifts.join(' e ')}` : 'Hoje não abrimos') : null
  const nav = [
    { href: '#servicos', label: 'Serviços' },
    ...(works.length ? [{ href: '#trabalhos', label: 'Trabalhos' }] : []),
    ...(business.about ? [{ href: '#sobre', label: 'Sobre' }] : []),
    { href: '#contato', label: 'Contato' },
  ]

  return (
    <div {...page(business.name)} data-cover={!!cover}>
      <Cover business={business} photo={cover} slot={!!cover} today={today} nav={nav} />
      <main>
        <Catalog services={services} photo={companion} selected={selected} limit={business.max_services} canSelect={canSelect}
          onToggle={(id) => setSelected((ids) => ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id])} />
        {services.length > 0 && (online
          ? <OnlineBooking business={business} rules={online} services={chosen} sectionRef={booking.ref} />
          : phone && <Booking business={business} hours={hours} phone={phone} services={chosen} sectionRef={booking.ref} />)}
        <Works photos={works} />
        <About business={business} />
        <Visit business={business} hours={hours} />
      </main>
      <footer className="shell flex flex-wrap items-center gap-x-8 pt-6 pb-32 text-muted">
        <p>{business.name}</p>
        <a href="/privacidade" className="link inline-flex min-h-11 items-center">Privacidade</a>
      </footer>
      <Dock nav={nav} services={canSelect ? chosen : []} today={today} hidden={booking.visible} />
    </div>
  )
}
