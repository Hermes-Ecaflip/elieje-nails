/** Regras de build que impedem publicar o site com configuração insegura. */
export interface PublicEnv { supabaseUrl: string; supabaseKey: string; siteUrl: string }

export function readPublicEnv(env: Record<string, string | undefined>): PublicEnv {
  const supabaseUrl = (env.VITE_SUPABASE_URL ?? '').trim().replace(/\/+$/, '')
  const supabaseKey = (env.VITE_SUPABASE_PUBLISHABLE_KEY ?? '').trim()
  const siteUrl = (env.VITE_SITE_URL ?? '').trim().replace(/\/+$/, '')

  if (supabaseKey && !supabaseKey.startsWith('sb_publishable_')) {
    throw new Error('VITE_SUPABASE_PUBLISHABLE_KEY deve começar com "sb_publishable_". Nunca use a chave secreta no site.')
  }
  if (Boolean(supabaseUrl) !== Boolean(supabaseKey)) {
    throw new Error('Defina VITE_SUPABASE_URL e VITE_SUPABASE_PUBLISHABLE_KEY juntas, ou nenhuma das duas.')
  }
  for (const [name, value] of [['VITE_SUPABASE_URL', supabaseUrl], ['VITE_SITE_URL', siteUrl]] as const) {
    if (value && new URL(value).origin !== value) throw new Error(`${name} deve ser só a origem, por exemplo https://exemplo.com`)
    if (value && !value.startsWith('https://')) throw new Error(`${name} deve usar https`)
  }
  for (const name of Object.keys(env)) {
    if (name.startsWith('VITE_') && /SECRET|SERVICE_ROLE|ACCESS_TOKEN|BOT_TOKEN|PASSWORD/i.test(name)) {
      throw new Error(`${name} parece um segredo. Variáveis VITE_ ficam visíveis para qualquer visitante.`)
    }
  }
  return { supabaseUrl, supabaseKey, siteUrl }
}

export function securityHeaders(supabaseUrl: string): Record<string, string> {
  const api = supabaseUrl ? ` ${supabaseUrl}` : ''
  return {
    'Content-Security-Policy': [
      "default-src 'none'", "script-src 'self'", "style-src 'self'", "font-src 'self'",
      `img-src 'self' data:${api}`, `connect-src 'self'${api}`, "manifest-src 'self'", "worker-src 'self'",
      "base-uri 'none'", "form-action 'self'", "frame-ancestors 'none'",
    ].join('; '),
    'Strict-Transport-Security': 'max-age=31536000',
    'X-Frame-Options': 'DENY',
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=()',
    'Cross-Origin-Opener-Policy': 'same-origin',
  }
}

export function cloudflareHeadersFile(headers: Record<string, string>): string {
  const lines = Object.entries(headers).map(([k, v]) => `  ${k}: ${v}`)
  return [
    '/*', ...lines, '',
    '/assets/*', '  Cache-Control: public, max-age=31536000, immutable', '',
    '/sw.js', '  Cache-Control: no-cache', '',
  ].join('\n')
}
