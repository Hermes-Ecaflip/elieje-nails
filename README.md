# Elieje Nails

Sistema de agendamento e gestão para serviços de manicure.

Este repositório contém exclusivamente o frontend público, desenvolvido para publicação no GitHub Pages.

## Arquitetura

- Frontend: React, TypeScript, Vite e Tailwind CSS.
- Hospedagem: GitHub Pages.
- Backend gerenciado: Supabase (Edge Functions, PostgreSQL e Auth).
- Pagamentos: Mercado Pago, integrados exclusivamente pelo backend.
- Notificações administrativas: Telegram Bot API, acionada pelo backend.

O backend e os segredos ficam no repositório privado [elieje-nails-core](https://github.com/Hermes-Ecaflip/elieje-nails-core).

## Segurança

- Nunca adicionar tokens, senhas, chaves privadas ou credenciais de pagamento neste repositório.
- Somente configurações públicas do Supabase podem ser usadas no frontend.
- Valores, disponibilidade e estado de pagamentos devem ser validados pelo backend.
- Não confiar no retorno do navegador para confirmar pagamentos.

## Desenvolvimento

A estrutura da aplicação será adicionada durante a implementação. Consulte a documentação do repositório privado para instruções de integração e implantação do backend.

## Publicação

A publicação será automatizada por GitHub Actions para GitHub Pages após a configuração do workflow e das variáveis públicas necessárias.
