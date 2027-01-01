// Executa antes da primeira pintura para não piscar o tema errado.
;(function () {
  var saved = null
  try { saved = localStorage.getItem('elieje-theme') } catch { /* armazenamento bloqueado */ }
  var dark = saved ? saved === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches
  document.documentElement.dataset.theme = dark ? 'dark' : 'light'
})()
