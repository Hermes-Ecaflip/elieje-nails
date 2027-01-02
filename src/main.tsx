import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { LinkButton, Notice } from './components/ui'
import { UpdateToast } from './components/update-toast'
import { ReservationPage } from './features/booking/reservation-page'
import { Home } from './features/home/home'
import { PrivacyPage } from './features/privacy/privacy-page'

function NotFound() {
  return (
    <main className="shell grid min-h-dvh place-items-center">
      <Notice title="Página não encontrada" action={<LinkButton href="/">Ver os serviços</LinkButton>}>O endereço pode ter mudado ou estar incompleto.</Notice>
    </main>
  )
}

const path = window.location.pathname.replace(/\/+$/, '')
const root = document.getElementById('root')
if (!root) throw new Error('Elemento #root ausente')
createRoot(root).render(
  <StrictMode>
    {path === '' ? <Home /> : path === '/reserva' ? <ReservationPage /> : path === '/privacidade' ? <PrivacyPage /> : <NotFound />}
    <UpdateToast />
  </StrictMode>,
)
