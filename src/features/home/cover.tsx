import { Photo } from '../../components/photo'
import { ThemeToggle } from '../../components/theme-toggle'
import { LinkButton } from '../../components/ui'
import type { Site } from '../../lib/site'

export interface NavItem { href: string; label: string }
interface Props { business: Site['business'] | null; photo: Site['gallery'][number] | undefined; slot: boolean; today: string | null; nav: NavItem[] }

/**
 * Capa: o nome é a manchete e a foto é o assunto. A entrelinha do nome tem a altura exata das maiúsculas,
 * então só a perna do "j" avança sobre a foto.
 */
export function Cover({ business, photo, slot, today, nav }: Props) {
  const name = business?.name ?? 'Elieje Nails'
  return (
    <header className="cover" data-photo={slot}>
      <div className="cover-nav">
        {business?.logo_url && <img src={business.logo_url} alt="" width={48} height={48} className="mr-4 size-12 object-contain" />}
        {nav.length > 0 && (
          <nav aria-label="Principal">
            <ul className="flex gap-7">
              {nav.map((item) => <li key={item.href}><a href={item.href} className="flex min-h-12 items-center decoration-1 underline-offset-[0.35em] hover:underline">{item.label}</a></li>)}
            </ul>
          </nav>
        )}
        <ThemeToggle />
      </div>
      <h1 className={name.length > 16 ? 'cover-name cover-name-long' : 'cover-name'}>{name}</h1>
      {slot && <div className="cover-photo">{photo && <Photo src={photo.image_url} alt={photo.alt} eager className="reveal size-full" />}</div>}
      <div className="cover-text">
        <p className="max-w-[27ch] text-[1.4rem] leading-snug sm:text-[1.625rem]">{business?.tagline ?? 'Unhas com hora marcada. Escolha o serviço e o dia que fica bom para você.'}</p>
        {business && <LinkButton href="#servicos" className="mt-7 max-md:hidden">Agendar horário</LinkButton>}
      </div>
      {today && <p className="cover-today">{today}</p>}
    </header>
  )
}
