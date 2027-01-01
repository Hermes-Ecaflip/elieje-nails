import { Check, Plus } from 'lucide-react'
import { useState } from 'react'
import { Photo } from '../../components/photo'
import { duration, money } from '../../lib/format'
import type { Service, Site } from '../../lib/site'

interface Props { services: Service[]; photo: Site['gallery'][number] | undefined; selected: string[]; limit: number; canSelect: boolean; onToggle: (id: string) => void }

export function Catalog({ services, photo, selected, limit, canSelect, onToggle }: Props) {
  const [focused, setFocused] = useState<string | null>(null)
  const full = selected.length >= limit
  const priced = services.some((s) => s.price_cents !== null)
  const preview = services.find((s) => s.id === focused)?.image_url
  const withPhoto = !!photo || services.some((s) => s.image_url)

  return (
    <section className="catalog" data-photo={withPhoto} aria-labelledby="servicos">
      {withPhoto && (
        <div className="catalog-photo">
          {photo && <Photo src={photo.image_url} alt={photo.alt} className="size-full" />}
          {/* No computador, a foto do serviço apontado cobre a da galeria. */}
          {preview && <Photo key={preview} src={preview} alt="" className="fade-in absolute inset-0 size-full max-lg:hidden" />}
        </div>
      )}
      <div className="catalog-list">
        <h2 id="servicos" className="title">Serviços</h2>
        {services.length === 0 ? <p className="mt-6 text-xl">Nenhum serviço disponível no momento.</p> : (
          <>
            <p className="mt-5 max-w-[34ch] text-xl text-muted">
              {canSelect && (limit === 1 ? 'Toque no serviço que você quer.' : `Toque no que você quer fazer, até ${limit} serviços no mesmo horário.`)}
              {!priced && ' Valores e duração são combinados na conversa.'}
            </p>
            <ul className="mt-9 sm:mt-12">
              {services.map((s) => {
                const on = selected.includes(s.id)
                const Icon = on ? Check : Plus
                const cost = (s.duration_min !== null || priced) && (
                  <p className="service-price flex flex-wrap items-baseline gap-x-4 lg:block">
                    {priced && <span className="font-display text-3xl leading-none lg:block lg:text-5xl">{s.price_cents === null ? 'Sob consulta' : money(s.price_cents)}</span>}
                    {s.duration_min !== null && <span className="lg:mt-1 lg:block">{duration(s.duration_min)}</span>}
                    {!!s.deposit_cents && <span className="lg:block">Sinal de {money(s.deposit_cents)}</span>}
                  </p>
                )
                return (
                  <li key={s.id} className="service" data-on={on} data-off={canSelect && full && !on} onMouseEnter={() => setFocused(s.id)}>
                    <div className="min-w-0">
                      <h3 className="text-[2.5rem] leading-[0.95] wrap-anywhere sm:text-6xl sm:leading-[0.92]">{s.name}</h3>
                      {s.description && <p className="service-note mt-2 max-w-[38ch]">{s.description}</p>}
                      {cost && <div className="mt-2.5 lg:hidden">{cost}</div>}
                    </div>
                    {s.image_url && <Photo src={s.image_url} alt="" className="aspect-[3/4] w-20 self-start lg:hidden" />}
                    {cost && <div className="max-lg:hidden">{cost}</div>}
                    {canSelect && (
                      <button type="button" aria-pressed={on} aria-label={`Escolher ${s.name}`} disabled={!on && full} onFocus={() => setFocused(s.id)} onClick={() => onToggle(s.id)} className="service-pick">
                        <Icon size={30} strokeWidth={1.25} aria-hidden="true" />
                      </button>
                    )}
                  </li>
                )
              })}
            </ul>
          </>
        )}
      </div>
    </section>
  )
}
