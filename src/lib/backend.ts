const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined

/** Só valores públicos. `null` enquanto o banco não estiver ligado ao site. */
export const backend = url && key ? { url: url.replace(/\/+$/, ''), key } : null
