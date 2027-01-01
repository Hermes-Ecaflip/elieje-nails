/** A barra do navegador acompanha o fundo da página, no tema claro e no escuro. */
export function syncThemeColor() {
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', getComputedStyle(document.body).backgroundColor)
}
