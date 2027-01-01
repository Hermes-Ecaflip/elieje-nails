import { useRegisterSW } from 'virtual:pwa-register/react'
import { Button } from './ui'

/** A atualização espera a cliente aceitar, para não recarregar no meio de uma escolha. */
export function UpdateToast() {
  const { needRefresh: [needRefresh, setNeedRefresh], updateServiceWorker } = useRegisterSW({
    onRegisterError: (error: unknown) => console.error('Falha ao registrar o service worker:', error),
  })
  if (!needRefresh) return null
  return (
    <div role="status" className="fixed inset-x-4 top-20 z-40 mx-auto flex max-w-md flex-wrap items-center justify-between gap-3 rounded-lg border border-line bg-surface p-4 text-ink shadow-lg">
      <p>Há uma versão nova do site.</p>
      <div className="flex gap-2">
        <Button variant="outline" onClick={() => setNeedRefresh(false)}>Depois</Button>
        <Button onClick={() => void updateServiceWorker(true)}>Atualizar</Button>
      </div>
    </div>
  )
}
