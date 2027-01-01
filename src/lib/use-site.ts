import { useCallback, useEffect, useState } from 'react'
import { fetchSite, SiteError, type Site, type SiteErrorKind } from './site'

export type SiteState = { status: 'loading' } | { status: 'ready'; site: Site } | { status: 'error'; kind: SiteErrorKind }

export function useSite() {
  const [state, setState] = useState<SiteState>({ status: 'loading' })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    fetchSite(controller.signal).then(
      (site) => { if (!controller.signal.aborted) setState({ status: 'ready', site }) },
      (error: unknown) => {
        if (controller.signal.aborted) return
        console.error('Falha ao carregar o site:', error)
        setState({ status: 'error', kind: error instanceof SiteError ? error.kind : 'unavailable' })
      },
    )
    return () => controller.abort()
  }, [attempt])

  const retry = useCallback(() => { setState({ status: 'loading' }); setAttempt((n) => n + 1) }, [])

  const offline = state.status === 'error' && state.kind === 'offline'
  useEffect(() => {
    if (!offline) return
    window.addEventListener('online', retry)
    return () => window.removeEventListener('online', retry)
  }, [offline, retry])

  return { state, retry }
}
