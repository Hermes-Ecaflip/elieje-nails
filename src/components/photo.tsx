import { useState } from 'react'

/** Foto que some sem deixar buraco se o arquivo falhar. */
export function Photo({ src, alt, className = '', eager = false, onBroken }: { src: string; alt: string; className?: string; eager?: boolean; onBroken?: () => void }) {
  const [broken, setBroken] = useState(false)
  if (broken) return null
  return (
    <img src={src} alt={alt} decoding="async" loading={eager ? 'eager' : 'lazy'} {...(eager && { fetchPriority: 'high' as const })}
      onError={() => { setBroken(true); onBroken?.() }} className={`object-cover ${className}`} />
  )
}
