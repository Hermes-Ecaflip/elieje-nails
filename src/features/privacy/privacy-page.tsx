import { useEffect, type ReactNode } from 'react'
import { ThemeToggle } from '../../components/theme-toggle'
import { LinkButton } from '../../components/ui'
import { phone as formatPhone, whatsappUrl } from '../../lib/format'
import { useSite } from '../../lib/use-site'

function Topic({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="privacy-topic">
      <h2 className="text-4xl leading-none">{title}</h2>
      <div className="grid gap-4">{children}</div>
    </section>
  )
}

function Out({ href, children }: { href: string; children: ReactNode }) {
  return <a href={href} className="link inline-flex min-h-11 items-center wrap-anywhere" target="_blank" rel="noopener noreferrer">{children}</a>
}

/**
 * O texto descreve o que o sistema faz hoje. Mudou a coleta, o prazo ou quem recebe os dados, muda aqui e a data embaixo.
 * Ele aparece mesmo sem o backend; só o nome e o contato dependem dele.
 */
export function PrivacyPage() {
  const { state } = useSite()
  const business = state.status === 'ready' ? state.site.business : null
  const name = business?.name ?? 'Elieje Nails'
  const { phone_e164: tel, instagram } = business ?? { phone_e164: null, instagram: null }
  useEffect(() => { document.title = 'Privacidade | Elieje Nails' }, [])

  return (
    <div className="min-h-dvh">
      <header className="shell flex items-center justify-between pt-5">
        <a href="/" className="font-display text-4xl leading-none">{name}</a>
        <ThemeToggle className="-mr-3" />
      </header>
      <main className="privacy">
        <div className="privacy-head">
          <h1 className="title max-w-[8ch]">Seus dados, sem letra miúda</h1>
          <p className="mt-8 max-w-[34ch] text-2xl text-muted">Esta é a política de privacidade do site. Pedimos só o que é preciso para marcar e cuidar do seu atendimento. Nada é vendido nem usado em anúncios.</p>
        </div>
        <div className="privacy-text">
          <Topic title="O que você informa">
            <p>Para reservar pelo site, pedimos seu nome e um telefone com DDD. A observação é opcional: escreva ali só o que for necessário para o atendimento.</p>
            <p>Junto com isso ficam guardados os serviços, o dia e o horário, os valores, a hora em que você aceitou as condições e as mudanças feitas na reserva.</p>
            <p>Se você combinar pelo WhatsApp, a conversa acontece lá, e valem também as regras do próprio WhatsApp.</p>
          </Topic>
          <Topic title="Para que serve">
            <p>Nome, telefone e reserva servem para marcar seu horário, falar com você sobre ele, atender e registrar o que foi combinado e pago. A lei permite esse uso porque ele é necessário para prestar o serviço que você pediu.</p>
            <p>O site também conta as tentativas seguidas de reserva, para evitar abuso. Para isso, o endereço de internet do seu aparelho (IP) vira um código que não mostra o endereço, apagado depois de cerca de um dia. Esse uso se apoia no interesse legítimo de manter a agenda segura.</p>
          </Topic>
          <Topic title="Quem tem acesso">
            <p>{business?.professional_name ?? 'A profissional'}, para cuidar dos atendimentos, e quem presta suporte técnico ao site, só quando for preciso.</p>
            <p>Duas empresas fazem o site funcionar: a Supabase, que guarda as reservas, e a Cloudflare, que entrega as páginas. Elas podem registrar dados técnicos de acesso, como o IP, e tratar dados fora do Brasil.</p>
            <p>Fora isso, seus dados só são entregues a alguém se a lei ou a Justiça exigir.</p>
          </Topic>
          <Topic title="O link da sua reserva">
            <p>Quem tem o link consegue ver, remarcar e cancelar a reserva. Não publique nem encaminhe a quem não deva mexer nela.</p>
            <p>Ele deixa de abrir 90 dias depois do atendimento. Num aparelho emprestado, apague o endereço do histórico do navegador.</p>
          </Topic>
          <Topic title="No seu aparelho">
            <p>O site não usa cookies, anúncios nem ferramentas que acompanham sua navegação. Ele guarda no navegador só a escolha entre tema claro e escuro e os arquivos das páginas, para abrir mais rápido e sem internet.</p>
          </Topic>
          <Topic title="Por quanto tempo">
            <p>As reservas ficam guardadas enquanto forem úteis para cuidar dos seus atendimentos ou enquanto a lei exigir. Elas não são apagadas sozinhas: você pode pedir a exclusão quando quiser.</p>
          </Topic>
          <Topic title="O que você pode pedir">
            <p>Você pode saber quais dados seus estão guardados, receber uma cópia, corrigir, pedir que sejam apagados e se opor a um uso. Não custa nada. Se algo precisar ser mantido por lei, você recebe a explicação.</p>
            <p>Para proteger você, podemos confirmar que o telefone é seu antes de atender ao pedido.</p>
            <p>Se a resposta não resolver, a Lei Geral de Proteção de Dados (LGPD) garante que você reclame à <a className="link" href="https://www.gov.br/anpd/" target="_blank" rel="noopener noreferrer">ANPD</a>, a autoridade que cuida do assunto.</p>
          </Topic>
          <Topic title="Com quem falar">
            <p>{name} é responsável pelos dados informados neste site.</p>
            {tel || instagram ? (
              <ul className="text-xl">
                {tel && <li><Out href={whatsappUrl(tel, [])}>WhatsApp {formatPhone(tel)}</Out></li>}
                {instagram && <li><Out href={`https://www.instagram.com/${instagram}/`}>@{instagram} no Instagram</Out></li>}
              </ul>
            ) : <p>Faça o pedido pelo mesmo contato em que você combina seus horários.</p>}
          </Topic>
          <p className="text-muted">Texto de janeiro de 2027. Se algo mudar no uso dos dados, esta página muda junto.</p>
          <p><LinkButton href="/">Voltar ao início</LinkButton></p>
        </div>
      </main>
    </div>
  )
}
