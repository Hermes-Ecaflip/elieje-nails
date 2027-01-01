# Arquitetura do frontend

Site estático em React, TypeScript, Vite e Tailwind CSS, com área da cliente e painel da proprietária.

- O build gera um HTML por rota, e a base do site é configurável, para funcionar em qualquer hospedagem estática.
- O site conhece apenas a URL e a chave publicável do Supabase.
- Preço, disponibilidade e situação do pagamento vêm sempre do backend. A página de retorno apenas consulta a situação.
- O painel exige autenticação, e o banco aplica as permissões mesmo que o código do site seja alterado.
- O service worker guarda só arquivos estáticos, nunca horários ou dados pessoais.

```text
src/
├── app/          rotas
├── components/   componentes visuais
├── features/     booking, manage, admin
├── lib/          acesso ao backend
└── styles/       identidade visual
```
