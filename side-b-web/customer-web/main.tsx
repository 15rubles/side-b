import { createRoot } from 'react-dom/client'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Link, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import { Heart, UserRound, Search, ShoppingBag, X, ArrowUpRight, LogOut, Package } from 'lucide-react'
import { Auth, Brand, Root, api, useData, useStore } from '../shared/store'
import { type Cart, type Category, type Product } from '../shared/data'
import { Catalog, Details, Builder } from './Shop'
import { Bag, Orders, ProfilePage } from './Orders'
import { PlayerProvider } from './Player'
import './shop.css'

export type Actions = {
  products: Product[]
  categories: Category[]
  saved: number[]
  add: (ids: number[]) => void
  heart: (p: Product) => void
}
function Storefront() {
  const { session, login, run, busy, notify } = useStore()
  const { pathname, search } = useLocation()
  const nav = useNavigate()
  const [modal, setModal] = useState(false)
  const [account, setAccount] = useState(false)
  const [waiting, wait] = useState<null | (() => void)>(null)
  const catalog = useData<Product[]>('/products')
  const products = catalog.data || []
  const categories = useData<Category[]>('/categories').data || []
  const saved = useData<number[]>('/wishlist', !!session).data || []
  const bag = useData<Cart>('/cart', !!session).data
  const lastStock = useRef<Record<number, number>>({})
  useEffect(() => {
    const tracked = products.filter((p) => saved.includes(p.productId))
    const back = tracked.filter((p) => p.stock > 0 && lastStock.current[p.productId] === 0)
    if (back.length) notify('Back in stock · ' + back.map((p) => p.name).join(', '))
    lastStock.current = Object.fromEntries(tracked.map((p) => [p.productId, p.stock]))
  }, [saved, products, notify])
  const count = Object.values(bag?.items || {}).reduce((a, b) => a + b.quantity, 0)
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    window.scrollTo(0, 0)
    setAccount(false)
  }, [pathname, search])
  useEffect(() => {
    if (modal) dialog.current?.showModal()
    else dialog.current?.close()
  }, [modal])
  useEffect(() => {
    if (session && waiting) {
      wait(null)
      waiting()
    }
  }, [session, waiting])
  function authorize(job: () => void) {
    if (!session) {
      wait(() => job)
      setModal(true)
    } else job()
  }
  function add(ids: number[]) {
    const setup = ids.length > 1
    authorize(async () => {
      const ok = await run(
        () => (setup ? api('/cart/setup', 'POST', ids) : api('/cart/products/' + ids[0], 'POST')),
        setup ? 'Your setup is in the bag' : 'Added to bag',
      )
      if (ok && setup) nav('/bag?promo=BUNDLE20')
    })
  }
  function heart(p: Product) {
    const on = saved.includes(p.productId)
    authorize(
      () =>
        void run(
          () => api('/wishlist/' + p.productId, on ? 'DELETE' : 'PUT'),
          on ? 'Removed from wishlist' : 'Saved to wishlist',
        ),
    )
  }
  const actions = { products, categories, saved, add, heart }
  function signed(content: ReactNode) {
    return session ? (
      content
    ) : (
      <div className="center-page">
        <Auth />
      </div>
    )
  }
  return (
    <>
      <header>
        <div className="shell nav">
          <Brand />
          <nav>
            {[
              ['/', 'Discover'],
              ['/category/1', 'Vinyl'],
              ['/category/2', 'CDs'],
              ['/category/3', 'Equipment'],
              ['/setup', 'Build a setup'],
            ].map(([to, name]) => (
              <Link key={to} to={to} className={pathname === to ? 'current' : ''}>
                {name}
                {to === '/setup' && <ArrowUpRight size={15} />}
              </Link>
            ))}
          </nav>
          <div className="row navtools">
            <form
              role="search"
              key={search}
              className="search row"
              onSubmit={(e) => {
                e.preventDefault()
                nav(
                  '/catalog?q=' +
                    encodeURIComponent(String(new FormData(e.currentTarget).get('q') || '')),
                )
              }}
            >
              <button
                aria-label="Search"
                onClick={(e) => {
                  const input = e.currentTarget.form?.querySelector('input')
                  if (innerWidth <= 620 && input && !input.value) {
                    e.preventDefault()
                    input.focus()
                  }
                }}
              >
                <Search size={19} />
              </button>
              <input
                name="q"
                aria-label="Search records"
                defaultValue={new URLSearchParams(search).get('q') || ''}
                placeholder="Search the store"
              />
            </form>
            <Link className="icon savedlink" to="/wishlist" aria-label="Wishlist">
              <Heart size={22} />
              {saved.length > 0 && <i />}
            </Link>
            <div className="relative">
              <button
                className="icon"
                title={session?.user.username || 'Sign in'}
                aria-label={session ? 'Account' : 'Sign in'}
                onClick={() => (session ? setAccount(!account) : setModal(true))}
              >
                {session ? (
                  <span className="avatar">{session.user.username[0].toUpperCase()}</span>
                ) : (
                  <UserRound size={22} />
                )}
              </button>
              {account && session && (
                <>
                  <button aria-label="Dismiss" className="scrim" onClick={() => setAccount(false)} />
                  <div className="account stack">
                    <b>{session.user.username}</b>
                    <Link to="/orders">
                      <Package size={17} />
                      Orders
                    </Link>
                    <Link to="/profile">
                      <UserRound size={17} />
                      Profile
                    </Link>
                    <button
                      disabled={busy}
                      onClick={() => {
                        login(null)
                        setAccount(false)
                        nav('/')
                        notify('Signed out')
                      }}
                    >
                      <LogOut size={17} />
                      Sign out
                    </button>
                  </div>
                </>
              )}
            </div>
            <Link className="bag" to="/bag" aria-label={'Bag, ' + count + ' items'}>
              <ShoppingBag size={18} />
              <span>Bag</span>
              <b>{count}</b>
            </Link>
          </div>
        </div>
      </header>
      <main className="shell">
        {catalog.isError ? (
          <div className="empty">
            <h2>Store temporarily offline</h2>
            <button className="btn" onClick={() => catalog.refetch()}>
              Retry
            </button>
          </div>
        ) : catalog.isLoading ? (
          <div className="empty">Opening the store…</div>
        ) : (
          <Routes>
            {['/', '/category/:id', '/catalog'].map((path) => (
              <Route path={path} key={path} element={<Catalog key={pathname + search} {...actions} />} />
            ))}
            <Route path="/wishlist" element={signed(<Catalog {...actions} wishlist />)} />
            <Route path="/product/:id" element={<Details {...actions} />} />
            <Route path="/setup" element={<Builder {...actions} />} />
            <Route path="/bag" element={signed(<Bag bag={bag} />)} />
            <Route path="/checkout" element={signed(<Bag bag={bag} checkout />)} />
            <Route path="/orders" element={signed(<Orders />)} />
            <Route path="/orders/:id" element={signed(<Orders />)} />
            <Route path="/profile" element={signed(<ProfilePage />)} />
            <Route path="*" element={<Link to="/">Return to store</Link>} />
          </Routes>
        )}
      </main>
      <footer>
        <div className="shell between">
          <Brand />
          <span className="muted">Independent records &amp; hi-fi</span>
          <Link to="/orders" className="text-link">
            Track an order
          </Link>
        </div>
      </footer>
      <dialog
        ref={dialog}
        onCancel={() => {
          setModal(false)
          wait(null)
        }}
      >
        <button
          aria-label="Close"
          className="icon absolute right-4 top-4"
          onClick={() => {
            setModal(false)
            wait(null)
          }}
        >
          <X />
        </button>
        {modal && <Auth done={() => setModal(false)} />}
      </dialog>
    </>
  )
}
createRoot(document.getElementById('root')!).render(
  <Root>
    <PlayerProvider>
      <Storefront />
    </PlayerProvider>
  </Root>,
)
