# Arquitetura do frontend

Site estático, publicado no Cloudflare Pages, com área da cliente e, nas próximas fases, painel da proprietária.

- O site conhece apenas a URL e a chave publicável do Supabase.
- Serviços, preços, textos, contato e expediente vêm do backend, pela função `public_site`. Nada disso é fixo no código.
- A resposta é validada em `src/lib/site.ts`. Endereços só são aceitos com `https`.
- Os valores somados na tela são informativos. O backend recalcula tudo ao reservar.
- O service worker guarda só arquivos do site, nunca respostas do backend.
- Cabeçalhos de segurança, inclusive a CSP, são gerados no build e liberam só o projeto Supabase configurado.
- Rotas: o Cloudflare Pages entrega `index.html` para endereços sem arquivo, desde que não exista `404.html` na raiz.

```text
build/            validação de ambiente e cabeçalhos
src/
├── components/   componentes visuais reutilizáveis
├── features/     home; depois booking, manage e admin
├── lib/          contrato de dados, acesso ao backend e formatação
└── styles/       identidade visual
tests/            unidade, interface e dados fictícios
```

## Identidade visual

| Elemento | Decisão |
| --- | --- |
| Ideia | Editorial de beleza: o nome é a manchete, a foto real é o assunto, e a perna do "j" avança sobre ela |
| Regra da cor | O rosa antigo (`--painted`) só aparece no que a cliente escolheu: serviço, dia, período e resumo. Escolher é esmaltar |
| Forma | A pincelada, reta de um lado e redonda do outro. Vale para botões, linhas escolhidas, dias e o ícone |
| Títulos e preços | Imbue, alta e contrastada, com tamanho óptico automático |
| Texto | Ysabeau Office |
| Proporção | Branco quente domina; marrom profundo conduz ao agendamento; nude no endereço; champanhe e dourado só em detalhes |
| Composição | Assimétrica, com fotos que saem pelas bordas. Sem cards, ilustrações ou rótulos decorativos |
| Celular | Menu e agendamento ficam embaixo, ao alcance do polegar. Não há menu no topo |
| Movimento | A foto da capa se revela ao carregar. Fora isso, só há movimento em resposta a um toque |
| Temas | Claro e escuro, seguindo o aparelho até a pessoa escolher |

### Fotos

A ordem da galeria decide o lugar de cada foto: a primeira é a capa, a segunda acompanha os serviços e as
demais formam o ensaio, que se repete a cada quatro. Sem fotos, a capa usa só o nome. Para a capa, a melhor foto é
vertical, com pelo menos 1600 px de largura e a parte de cima calma, onde o "j" aparece.

### Reserva pelo site

Aparece quando `public_site` traz `booking` com pagamento no local. Dias e horários vêm de `available_days`; a reserva e a
gestão passam pelas funções `booking` e `manage-booking`. O navegador não envia preço, duração nem situação.

O link da reserva é `/reserva#código`. O código nasce no navegador e fica depois do `#`, parte que não vai a servidores de
hospedagem nem ao cabeçalho `Referer`. Ele é a chave da reserva: quem tem o link pode remarcar e cancelar.

### Privacidade

`/privacidade` descreve o que o sistema faz de verdade, e abre mesmo sem o backend. Revise o texto junto com qualquer mudança
em coleta, prazo ou destino dos dados. Pagamento pelo site e avisos por Telegram mudam os três.

### Pedido pelo WhatsApp

Usado sem a reserva pelo site, ou com serviço sem preço ou duração. O dia e o período são preferências, não uma reserva.
Serviço sem preço ou duração aparece "sob consulta", e o total só é mostrado quando todos os valores existem.

As fontes são servidas pelo próprio site, sem requisições a terceiros.
