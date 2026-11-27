import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL as string
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string

// This web version is READ-ONLY. The database refuses writes for Viewer accounts (the real protection);
// this guard also blocks any request that is not a read, as a second layer.
const SAFE_RPC = ['/rest/v1/rpc/dashboard_kpis', '/rest/v1/rpc/payables_alerts']

const readOnlyFetch: typeof fetch = (input, init) => {
  const method = (init?.method ?? (input instanceof Request ? input.method : 'GET')).toUpperCase()
  const target = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url
  const isRead = method === 'GET' || method === 'HEAD' || method === 'OPTIONS'
  const isAuth = target.includes('/auth/v1/')
  const isSafeRpc = SAFE_RPC.some((p) => target.includes(p))

  if (!isRead && !isAuth && !isSafeRpc) {
    return Promise.resolve(
      new Response(JSON.stringify({ message: 'This web version is read-only.', code: 'READ_ONLY' }), {
        status: 403,
        headers: { 'Content-Type': 'application/json' }
      })
    )
  }
  return fetch(input, init)
}

export const supabase = createClient(url, key, {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false },
  global: { fetch: readOnlyFetch }
})