import { Moon, Sun } from 'lucide-react'
import { useEffect, useState } from 'react'
import { syncThemeColor } from '../lib/theme-color'

const isDark = () => document.documentElement.dataset.theme === 'dark'

/** Há um botão no topo e outro no menu do celular; o evento mantém os dois iguais. */
export function ThemeToggle({ className = '' }: { className?: string }) {
  const [dark, setDark] = useState(isDark)

  useEffect(() => {
    syncThemeColor()
    const sync = () => setDark(isDark())
    window.addEventListener('elieje-theme', sync)
    return () => window.removeEventListener('elieje-theme', sync)
  }, [])

  const toggle = () => {
    const next = dark ? 'light' : 'dark'
    document.documentElement.dataset.theme = next
    try { localStorage.setItem('elieje-theme', next) } catch { /* sem armazenamento, vale só nesta visita */ }
    syncThemeColor()
    window.dispatchEvent(new Event('elieje-theme'))
  }
  const Icon = dark ? Sun : Moon
  return (
    <button type="button" onClick={toggle} aria-label={dark ? 'Usar tema claro' : 'Usar tema escuro'}
      className={`grid size-12 place-items-center rounded-full transition-colors hover:bg-current/10 ${className}`}>
      <Icon size={20} strokeWidth={1.5} aria-hidden="true" />
    </button>
  )
}
