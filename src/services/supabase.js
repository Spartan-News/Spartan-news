import { createClient } from '@supabase/supabase-js'

const env = import.meta.env ?? {}
const supabaseUrl = env.VITE_SUPABASE_URL
const supabaseAnonKey = env.VITE_SUPABASE_ANON_KEY

export function isConfiguredSupabase(url, key) {
  return typeof url === 'string'
    && /^https?:\/\/\S+$/.test(url.trim())
    && typeof key === 'string'
    && key.trim().length > 0
}

const NOT_CONFIGURED = 'Account services are not configured.'

function unavailableQuery() {
  const result = Promise.resolve({ data: null, error: new Error(NOT_CONFIGURED) })
  const builder = new Proxy(() => builder, {
    get(_target, prop) {
      if (prop === 'then') return result.then.bind(result)
      if (prop === 'catch') return result.catch.bind(result)
      if (prop === 'finally') return result.finally.bind(result)
      return () => builder
    },
    apply() {
      return builder
    },
  })
  return builder
}

function unavailableClient() {
  return {
    from() {
      return unavailableQuery()
    },
    auth: {
      async getSession() {
        return { data: { session: null }, error: null }
      },
      async getUser() {
        return { data: { user: null }, error: null }
      },
      onAuthStateChange() {
        return { data: { subscription: { unsubscribe() {} } } }
      },
      async signInWithOAuth() {
        return { data: null, error: new Error(NOT_CONFIGURED) }
      },
      async signInWithPassword() {
        return { data: null, error: new Error(NOT_CONFIGURED) }
      },
      async signUp() {
        return { data: null, error: new Error(NOT_CONFIGURED) }
      },
      async signOut() {
        return { error: null }
      },
      async updateUser() {
        return { data: { user: null }, error: new Error(NOT_CONFIGURED) }
      },
      async linkIdentity() {
        return { data: null, error: new Error(NOT_CONFIGURED) }
      },
    },
    storage: {
      from() {
        return {
          async upload() {
            return { error: new Error(NOT_CONFIGURED) }
          },
          getPublicUrl() {
            return { data: { publicUrl: '' } }
          },
        }
      },
    },
  }
}

export const supabase = isConfiguredSupabase(supabaseUrl, supabaseAnonKey)
  ? createClient(supabaseUrl, supabaseAnonKey)
  : unavailableClient()
