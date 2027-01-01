import { Photo } from '../../components/photo'
import type { Site } from '../../lib/site'

export function About({ business }: { business: Site['business'] }) {
  if (!business.about) return null
  const { professional_name: name, portrait_url: portrait } = business
  return (
    <section id="sobre" className="about" data-portrait={!!portrait} aria-labelledby="sobre-titulo">
      {portrait && <Photo src={portrait} alt={name ? `Retrato de ${name}` : 'Retrato da profissional'} className="about-portrait" />}
      <h2 id="sobre-titulo" className="title about-name">{name ?? 'Sobre a profissional'}</h2>
      <p className="about-text">{business.about}</p>
    </section>
  )
}
