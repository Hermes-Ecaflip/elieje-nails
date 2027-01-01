# Testes

```sh
npm run test
npm run test:e2e
```

- **Unidade:** formatação, expediente, contrato de dados, bloqueio de chaves secretas e CSP.
- **Interface:** roda sobre o build de produção, com os mesmos cabeçalhos e backend simulado, em 320, 412, 820 e 1440 px.
  Cobre catálogo, escolha de serviços, reserva, remarcação e cancelamento, WhatsApp, temas, falhas de rede, conteúdo malicioso, PWA sem internet e
  acessibilidade WCAG 2.1 AA (verificação automática).
- **iPhone (WebKit):** roda no GitHub Actions. No Windows, os testes usam o Microsoft Edge já instalado.

Erros de JavaScript e violações de CSP derrubam qualquer teste de interface.

Para revisar o visual, gere as capturas informando uma pasta:

```sh
CAPTURAS=capturas npx playwright test capturas
```
