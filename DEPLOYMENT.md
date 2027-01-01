# Publicação no Cloudflare Pages

O Cloudflare lê este repositório e publica a cada envio. Não há token do Cloudflare no GitHub.

## Criar o projeto (uma vez)

1. Entre em [dash.cloudflare.com](https://dash.cloudflare.com).
2. Abra [a criação de um projeto Pages](https://dash.cloudflare.com/?to=/:account/pages/new/provider/github). O botão
   **Criar aplicativo** do painel não oferece mais o Pages: ele cria um Worker.
3. Conecte o GitHub com **Only select repositories** e marque **somente** `elieje-nails`. Não dê acesso ao
   `elieje-nails-core`. O aplicativo oficial pede leitura e escrita nesse repositório, inclusive na administração dele.
4. Preencha:

| Campo | Valor |
| --- | --- |
| Nome do projeto | `elieje-nails` |
| Branch de produção | `main` |
| Predefinição de framework | Nenhuma |
| Comando de build | `npm run build:pages` |
| Diretório de saída | `dist` |

5. Publique. O endereço será `https://<nome-do-projeto>.pages.dev`; se o nome já estiver em uso, o Cloudflare indica outro.

A versão do Node vem de `.node-version`. Um projeto ligado ao Git não pode virar projeto de envio direto depois.

## Variáveis

Em **Settings > Variables and Secrets** do projeto, para *Production* e *Preview* separadamente:

| Variável | Quando | Valor |
| --- | --- | --- |
| `VITE_SITE_URL` | Após o primeiro deploy, só em *Production* | Endereço `.pages.dev`, sem barra final |
| `VITE_SUPABASE_URL` | Fase 3 | URL do projeto Supabase |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Fase 3 | Chave `sb_publishable_…` |

Em *Preview*, use sempre o Supabase de homologação. Depois de mudar uma variável, refaça o deploy.
Nunca cadastre aqui a chave `sb_secret_`, nem tokens do Mercado Pago ou do Telegram.

## Prévias

Cada branch ganha um endereço próprio, **público por padrão**. Para restringir, ative a política de acesso em
**Settings > General**.

## Conferir após publicar

1. O site abre, e sem variáveis mostra "Estamos preparando tudo".
2. A resposta traz `Content-Security-Policy`:

```sh
curl -sI https://elieje-nails.pages.dev/
```

3. No celular, o navegador oferece instalar o site.

## Voltar atrás

Em **Deployments**, abra um deploy anterior de produção e escolha **Rollback**.

Fonte: [documentação do Cloudflare Pages](https://developers.cloudflare.com/pages/), consultada em 01/01/2027.
