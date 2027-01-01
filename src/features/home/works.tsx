import { useState } from 'react'
import { Photo } from '../../components/photo'
import type { Site } from '../../lib/site'

/** Ensaio: tamanhos e alturas diferentes, com fotos que saem pelas bordas. O ritmo se repete a cada quatro. */
export function Works({ photos }: { photos: Site['gallery'] }) {
  const [broken, setBroken] = useState<string[]>([])
  const visible = photos.filter((p) => !broken.includes(p.id))
  if (visible.length === 0) return null
  return (
    <section id="trabalhos" className="works" aria-labelledby="trabalhos-titulo">
      <h2 id="trabalhos-titulo" className="title works-title">Trabalhos</h2>
      <ul className="spread">
        {visible.map((p) => <li key={p.id}><Photo src={p.image_url} alt={p.alt} onBroken={() => setBroken((b) => [...b, p.id])} className="size-full" /></li>)}
      </ul>
    </section>
  )
}
