import {
  useEffect,
  useState,
  createContext,
  useContext,
  type PropsWithChildren,
  type FormEvent,
} from 'react'
import { QueryClient, QueryClientProvider, useQuery } from '@tanstack/react-query'
import { HashRouter, Link } from 'react-router-dom'
import { X, ArrowUpRight } from 'lucide-react'
import { art, type Session } from './data'
import '@fontsource-variable/dm-sans'
import '@fontsource-variable/space-grotesk'
import './base.css'

const cache = new QueryClient({
  defaultOptions: { queries: { retry: false, staleTime: 10000, refetchOnWindowFocus: true } },
})
const storageKey = location.pathname.endsWith('admin.html') ? 'desk' : 'account'
const load = (): Session | null => JSON.parse(sessionStorage.getItem(storageKey) || 'null')
export async function api<T>(path: string, method = 'GET', body?: unknown, key?: string): Promise<T> {
  const session = load()
  const headers: Record<string, string> = {}
  if (session) headers.Authorization = 'Bearer ' + session.token
  if (key) headers['Idempotency-Key'] = key
  if (body !== undefined) headers['Content-Type'] = 'application/json'
  const response = await fetch('/api' + path, { method, headers, body: JSON.stringify(body) })
  if (response.status === 401 && session && path !== '/login') window.dispatchEvent(new Event('expired'))
  if (response.status === 204) return undefined as T
  const result = await response.json().catch(() => null)
  if (!response.ok)
    throw new Error(
      result?.detail ||
        (response.status === 401
          ? 'Sign in with a valid username and password.'
          : response.status === 403
            ? 'You need administrator access.'
            : 'The store could not process this request.'),
    )
  return result as T
}
export function useData<T>(path: string, enabled = true) {
  return useQuery<T>({ queryKey: [path], queryFn: () => api<T>(path), enabled })
}
type Store = {
  session: Session | null
  login: (s: Session | null) => void
  notify: (s: string) => void
  busy: boolean
  run: (job: () => Promise<unknown>, message?: string) => Promise<boolean>
  online: boolean
}
const StoreContext = createContext<Store>(null!)
export const useStore = () => useContext(StoreContext)
export function Root({ children }: PropsWithChildren) {
  const [session, setSession] = useState(load)
  const [toast, notify] = useState('')
  const [busy, setBusy] = useState(false)
  const [online, connected] = useState(false)
  function login(s: Session | null) {
    if (s) sessionStorage.setItem(storageKey, JSON.stringify(s))
    else sessionStorage.removeItem(storageKey)
    cache.clear()
    setSession(s)
  }
  useEffect(() => {
    const stream = new EventSource('/api/events')
    stream.onmessage = () => {
      connected(true)
      void cache.invalidateQueries()
    }
    stream.onerror = () => connected(false)
    const expired = () => {
      login(null)
      notify('Session expired. Please sign in again.')
    }
    window.addEventListener('expired', expired)
    return () => {
      stream.close()
      window.removeEventListener('expired', expired)
    }
  }, [])
  useEffect(() => {
    if (!toast) return
    const id = setTimeout(() => notify(''), 4100)
    return () => clearTimeout(id)
  }, [toast])
  async function run(job: () => Promise<unknown>, message?: string) {
    if (busy) return false
    setBusy(true)
    try {
      await job()
      await cache.invalidateQueries()
      if (message) notify(message)
      return true
    } catch (e) {
      notify(e instanceof Error ? e.message : 'Please try again.')
      return false
    } finally {
      setBusy(false)
    }
  }
  return (
    <QueryClientProvider client={cache}>
      <HashRouter>
        <StoreContext.Provider value={{ session, login, notify, busy, run, online }}>
          {children}
          {toast && (
            <button className="toast" role="status" onClick={() => notify('')}>
              {toast}
              <X size={16} />
            </button>
          )}
        </StoreContext.Provider>
      </HashRouter>
    </QueryClientProvider>
  )
}
export function Brand() {
  return (
    <Link to="/" className="brand" aria-label="Side B home">
      <img width="39" height="39" src="/side-b.svg" alt="" />
      SIDE B
    </Link>
  )
}
export function Cover({ file, alt = '' }: { file: string; alt?: string }) {
  return (
    <img
      className="art"
      src={art(file)}
      alt={alt}
      onError={(e) => {
        e.currentTarget.onerror = null
        e.currentTarget.src = '/side-b.svg'
      }}
    />
  )
}
export function Auth({ admin = false, done }: { admin?: boolean; done?: () => void }) {
  const { login, busy } = useStore()
  const [signup, toggle] = useState(false)
  const [working, pending] = useState(false)
  const [error, fail] = useState('')
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const fields = Object.fromEntries(new FormData(e.currentTarget))
    pending(true)
    fail('')
    try {
      if (signup) await api('/register', 'POST', { ...fields, role: 'USER' })
      const s = await api<Session>('/login', 'POST', {
        username: fields.username,
        password: fields.password,
      })
      if (admin && !s.user.authorities.some((a) => a.name === 'ROLE_ADMIN'))
        throw new Error('Only store administrators can enter.')
      login(s)
      done?.()
    } catch (e) {
      fail((e as Error).message)
    } finally {
      pending(false)
    }
  }
  return (
    <form className="auth stack" onSubmit={submit}>
      <div className="eyebrow">{admin ? 'Staff access' : 'Your collection'}</div>
      <h2>{admin ? 'Store desk' : signup ? 'Create account' : 'Welcome back'}</h2>
      <label>
        Username
        <input name="username" required autoComplete="username" pattern={'[a-zA-Z0-9._\\-]{2,50}'} />
      </label>
      <label>
        Password
        <input
          type="password"
          name="password"
          required
          minLength={6}
          maxLength={72}
          autoComplete={signup ? 'new-password' : 'current-password'}
        />
      </label>
      {signup && (
        <label>
          Confirm password
          <input name="confirmPassword" type="password" required autoComplete="new-password" />
        </label>
      )}
      {error && <p role="alert">{error}</p>}
      <button className="btn primary" disabled={working || busy}>
        {signup ? 'Create account' : 'Sign in'}
        <ArrowUpRight size={18} />
      </button>
      {!admin && (
        <button
          type="button"
          className="text-link"
          onClick={() => {
            toggle(!signup)
            fail('')
          }}
        >
          {signup ? 'Back to sign in' : 'Create a free account'}
        </button>
      )}
    </form>
  )
}
