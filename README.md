# Elieje Nails

**Site: [elieje-nails.pages.dev](https://elieje-nails.pages.dev)**

Site de serviços e agendamento de manicure. Este repositório é público e contém só o frontend.

- **Frontend:** React, TypeScript, Vite e Tailwind CSS
- **Hospedagem:** Cloudflare Pages
- **Backend:** Supabase, em repositório privado separado

## Desenvolvimento

Requer o Node.js indicado em `.node-version`.

```sh
npm ci
npm run dev
```

Sem um arquivo `.env`, o modo de desenvolvimento usa dados fictícios. Para ver dados e fotos reais, crie
`local/previa.ts` exportando `site` no formato de `src/lib/site.ts`. A pasta `local/` fica fora do Git. Nenhum dos dois
entra no build de produção.

| Comando | Função |
| --- | --- |
| `npm run build:pages` | Lint, testes de unidade e build, como no Cloudflare |
| `npm run test:e2e` | Testes de interface sobre o build de produção |
| `npm run assets` | Gera os ícones a partir de `public/favicon.svg` |

## Skills de design

O projeto traz três skills do Claude Code em `.claude/skills/`, copiadas de repositórios públicos. Elas não entram no site.

| Skill | Origem e versão | Uso |
| --- | --- | --- |
| `frontend-design` | `anthropics/skills`, commit `719bc4d` | Direção visual |
| `hallmark` | `Nutlope/hallmark`, commit `04977e1`, sem os testes internos | Revisão contra aparência genérica |
| `ui-ux-pro-max` | `nextlevelbuilder/ui-ux-pro-max-skill`, commit `c5bf3c9`, sem os testes internos | Consulta de usabilidade e acessibilidade |

O hook e o gerador de imagens pago da Hallmark são opcionais e não estão ativos.

## Situação

Identidade visual, página inicial e catálogo estão prontos. O catálogo depende do
backend, que ainda não está ligado ao site. Até lá, o endereço publicado avisa que está em preparação.
A reserva pelo site está pronta, com pagamento no local, e aparece quando for ligada no banco. Enquanto isso, e para
serviços sem preço, o pedido segue pelo WhatsApp. O painel e o pagamento online ainda não existem.

## Segurança

Nunca adicione tokens, senhas ou chaves secretas. Toda variável `VITE_` é visível no site, e o build
recusa chaves que não sejam publicáveis.

## Documentação

[Arquitetura](ARCHITECTURE.md), [publicação](DEPLOYMENT.md), [testes](TESTING.md) e [histórico](CHANGELOG.md).
