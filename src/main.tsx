import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { LinkButton, Notice } from './components/ui'
import { UpdateToast } from './components/update-toast'
import { Home } from './features/home/home'

function NotFound() {
  return (
    <main className="shell grid min-h-dvh place-items-center">
      <Notice title="Página não encontrada" action={<LinkButton href="/">Ver os serviços</LinkButton>}>O endereço pode ter mudado ou estar incompleto.</Notice>
    </main>
  )
}

const root = document.getElementById('root')
if (!root) throw new Error('Elemento #root ausente')
createRoot(root).render(
  <StrictMode>
    {window.location.pathname === '/' ? <Home /> : <NotFound />}
    <UpdateToast />
  </StrictMode>,
)
