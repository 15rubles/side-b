import { createRoot } from 'react-dom/client'
import { useState, type FormEvent } from 'react'
import { Link, NavLink, Route, Routes } from 'react-router-dom'
import {
  Activity,
  ArrowRight,
  Boxes,
  ChartNoAxesCombined,
  FolderOpen,
  LogOut,
  Package,
  Percent,
  Plus,
  Pencil,
  Trash2,
  X,
  Radio,
} from 'lucide-react'
import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { Root, Auth, Brand, Cover, api, useData, useStore } from '../shared/store'
import { type Category, type Order, type Product, statuses, label, money } from '../shared/data'
import './admin.css'

const links = [
  ['/', ChartNoAxesCombined, 'Overview'],
  ['/orders', Package, 'Orders'],
  ['/products', Boxes, 'Inventory'],
  ['/categories', FolderOpen, 'Categories'],
  ['/promos', Percent, 'Promotions'],
  ['/history', Activity, 'Stock history'],
] as const
function Admin() {
  const { session, login, online } = useStore()
  const enabled = !!session
  const { data: orders = [], isError } = useData<Order[]>('/admin/orders', enabled)
  const { data: products = [] } = useData<Product[]>('/products', enabled)
  const { data: categories = [] } = useData<Category[]>('/categories', enabled)
  if (!session)
    return (
      <div className="login-desk">
        <Brand />
        <Auth admin />
      </div>
    )
  return (
    <div className="layout">
      <aside className="sidebar">
        <Brand />
        <span className="eyebrow muted">Store management</span>
        <nav className="stack">
          {links.map(([to, Icon, text]) => (
            <NavLink key={to} to={to}>
              <Icon size={19} />
              {text}
            </NavLink>
          ))}
        </nav>
        <button className="row" onClick={() => login(null)}>
          <LogOut size={17} />
          Sign out
        </button>
      </aside>
      <main>
        <div className="between top">
          <div className="row">
            <Radio size={17} color={online ? '#aeecca' : '#ff8065'} />
            {online ? 'Live updates' : 'Reconnecting'}
          </div>
          <span>{session.user.username} / Administrator</span>
        </div>
        {isError ? (
          <p role="alert">Order data unavailable. Check the API connection and your account.</p>
        ) : (
          <Routes>
            <Route path="/" element={<Overview products={products} orders={orders} />} />
            <Route path="/orders" element={<Queue orders={orders} />} />
            <Route
              path="/products"
              element={<Inventory products={products} categories={categories} />}
            />
            <Route path="/categories" element={<Categories categories={categories} />} />
            <Route path="/promos" element={<Promos />} />
            <Route path="/history" element={<History />} />
          </Routes>
        )}
      </main>
    </div>
  )
}
type Report = {
  revenue: number
  customers: number
  daily: { day: string; sales: number }[]
  popular: { name: string; units: number }[]
}
function Overview({ products, orders }: { products: Product[]; orders: Order[] }) {
  const { data } = useData<Report>('/admin/dashboard')
  if (!data) return <p>Loading sales…</p>
  const week = Array.from({ length: 7 }, (_, i) => {
    const d = new Date()
    d.setUTCDate(d.getUTCDate() + i - 6)
    const day = d.toISOString().slice(0, 10)
    return { day: day.slice(-5), sales: data.daily.find((x) => x.day === day)?.sales || 0 }
  })
  const low = products.filter((p) => p.stock <= 5)
  return (
    <>
      <h1>Overview</h1>
      <div className="tiles">
        {[
          ['Revenue', money(data.revenue)],
          ['Orders', orders.length],
          ['Customers', data.customers],
          ['Low stock', low.length],
        ].map(([k, v]) => (
          <section key={k}>
            <div className="muted">{k}</div>
            <h2>{v}</h2>
          </section>
        ))}
      </div>
      <div className="pair">
        <section>
          <div className="between">
            <h3>Sales</h3>
            <span className="muted">Last 7 days · USD</span>
          </div>
          <ResponsiveContainer width="100%" height={240}>
            <AreaChart data={week} margin={{ top: 28, left: -10, right: 5, bottom: 0 }}>
              <XAxis dataKey="day" axisLine={false} tickLine={false} stroke="#abaead" fontSize={12} />
              <YAxis axisLine={false} tickLine={false} stroke="#abaead" fontSize={12} />
              <Tooltip
                contentStyle={{ background: '#202123', border: '1px solid #404244', borderRadius: 10 }}
              />
              <Area
                isAnimationActive={false}
                type="monotone"
                dataKey="sales"
                stroke="#ff7149"
                strokeWidth={3}
                fill="#fc5b32"
                fillOpacity={0.13}
              />
            </AreaChart>
          </ResponsiveContainer>
        </section>
        <section>
          <h3>Best sellers</h3>
          {data.popular.map((p, i) => (
            <div className="listing between" key={i}>
              <span className="truncate">{p.name}</span>
              <b>{p.units}</b>
            </div>
          ))}
          {!data.popular.length && <p>Sales will appear after the first order.</p>}
        </section>
      </div>
      <div className="pair">
        <section>
          <div className="between">
            <h3>Recent orders</h3>
            <Link to="/orders" className="text-link">
              See all
            </Link>
          </div>
          {orders.slice(0, 5).map((o) => (
            <Link key={o.orderId} className="between listing" to="/orders">
              <b>#{o.orderId}</b>
              <span>{o.customer}</span>
              <span className="tag">{label(o.status)}</span>
              {money(o.total)}
            </Link>
          ))}
          {!orders.length && <p>Waiting for orders.</p>}
        </section>
        <section>
          <div className="between">
            <h3>Restock soon</h3>
            <Link to="/products">
              <ArrowRight size={19} />
            </Link>
          </div>
          {low.slice(0, 5).map((p) => (
            <div key={p.productId} className="listing row">
              <Cover file={p.imageUrl} />
              <span className="grow truncate">{p.name}</span>
              <strong>{p.stock} left</strong>
            </div>
          ))}
          {!low.length && <p>All products have more than five in stock.</p>}
        </section>
      </div>
    </>
  )
}
function Queue({ orders }: { orders: Order[] }) {
  const [filter, set] = useState('')
  const { run, busy } = useStore()
  const filtered = orders.filter((o) => !filter || o.status === filter)
  function move(id: number, status: string) {
    if (status === 'CANCELLED' && !confirm('Cancel this order and return the items to stock?')) return
    void run(() => api('/admin/orders/' + id, 'PATCH', { status }), 'Order updated')
  }
  return (
    <>
      <div className="between">
        <h1>Orders</h1>
        <select aria-label="Order status" value={filter} onChange={(e) => set(e.target.value)}>
          <option value="">All orders</option>
          {[...statuses, 'CANCELLED'].map((s) => (
            <option key={s} value={s}>
              {label(s)}
            </option>
          ))}
        </select>
      </div>
      <div className="queue">
        {filtered.map((o) => {
          const stage = statuses.indexOf(o.status)
          return (
            <section className="stack" key={o.orderId}>
              <div className="between">
                <h3>
                  #{o.orderId} · {money(o.total)}
                </h3>
                <b className="tag">{label(o.status)}</b>
              </div>
              <div>
                <b>{o.customer || 'Customer ' + o.userId}</b>
                <div className="muted">
                  {[o.address, o.city, o.state, o.zip].filter(Boolean).join(', ') || 'Pickup'}
                </div>
              </div>
              <div>
                {o.items.map((i) => (
                  <div className="listing row" key={i.productId}>
                    <Cover file={i.imageUrl} />
                    <span className="grow">{i.name}</span>
                    <b>×{i.quantity}</b>
                  </div>
                ))}
              </div>
              <details>
                <summary>Status history</summary>
                {o.history.map((h) => (
                  <p key={h.status}>
                    {label(h.status)} · {h.changedAt.replace('T', ' ')} UTC
                  </p>
                ))}
              </details>
              <div className="between mt-auto">
                {stage >= 0 && stage < 4 && (
                  <button
                    className="btn primary"
                    disabled={busy}
                    onClick={() => move(o.orderId, statuses[stage + 1])}
                  >
                    Mark {label(statuses[stage + 1])} <ArrowRight size={15} />
                  </button>
                )}
                {stage >= 0 && stage < 3 && (
                  <button
                    className="text-link"
                    disabled={busy}
                    onClick={() => move(o.orderId, 'CANCELLED')}
                  >
                    Cancel
                  </button>
                )}
              </div>
            </section>
          )
        })}
      </div>
      {!filtered.length && <section>No orders in this view.</section>}
    </>
  )
}
function Inventory({ products, categories }: { products: Product[]; categories: Category[] }) {
  const [query, search] = useState(''),
    [low, toggle] = useState(false)
  const [edit, open] = useState<Partial<Product> | null>(null)
  const { run, busy } = useStore()
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const f = Object.fromEntries(new FormData(e.currentTarget))
    const data = {
      ...edit,
      ...f,
      categoryId: Number(f.categoryId),
      featured: f.featured === 'on',
      price: Number(f.price),
      stock: Number(f.stock),
    }
    const ok = await run(
      () =>
        edit?.productId
          ? api('/products/' + edit.productId, 'PUT', data)
          : api('/products', 'POST', data),
      'Product saved',
    )
    if (ok) open(null)
  }
  const list = products.filter(
    (p) => p.name.toLowerCase().includes(query.toLowerCase()) && (!low || p.stock <= 5),
  )
  return (
    <>
      <div className="between">
        <h1>Inventory</h1>
        <button className="btn primary" onClick={() => open({})}>
          <Plus size={17} />
          New product
        </button>
      </div>
      <div className="row mb-6">
        <input
          aria-label="Search inventory"
          placeholder="Find a product"
          value={query}
          onChange={(e) => search(e.target.value)}
        />
        <button className={'btn ' + (low ? 'primary' : '')} onClick={() => toggle(!low)}>
          Low stock
        </button>
      </div>
      <section>
        {list.map((p) => (
          <div className="row listing inventory" key={p.productId}>
            <Cover file={p.imageUrl} />
            <div className="grow">
              <b>{p.name}</b>
              <div className="muted">
                #{p.productId} · {p.subCategory}
              </div>
            </div>
            <span>{money(p.price)}</span>
            <b className={p.stock <= 5 ? 'warn' : ''}>{p.stock} left</b>
            <button aria-label={'Edit ' + p.name} className="icon" onClick={() => open(p)}>
              <Pencil size={16} />
            </button>
            <button
              aria-label={'Delete ' + p.name}
              className="icon"
              onClick={() => {
                if (confirm('Delete ' + p.name + '?'))
                  void run(() => api('/products/' + p.productId, 'DELETE'), 'Product deleted')
              }}
            >
              <Trash2 size={16} />
            </button>
          </div>
        ))}
        {!list.length && 'No matching products'}
      </section>
      {edit && (
        <div className="overlay">
          <section role="dialog" aria-label="Product editor">
            <form className="fields" onSubmit={submit}>
              <div className="wide between">
                <h2>{edit.productId ? 'Edit product' : 'New product'}</h2>
                <button type="button" className="icon" onClick={() => open(null)}>
                  <X />
                </button>
              </div>
              <label className="wide">
                Name
                <input required maxLength={100} name="name" defaultValue={edit.name} />
              </label>
              <label>
                Price
                <input
                  required
                  type="number"
                  min="0"
                  step="0.01"
                  name="price"
                  defaultValue={edit.price}
                />
              </label>
              <label>
                Stock
                <input required type="number" min="0" name="stock" defaultValue={edit.stock} />
              </label>
              <label>
                Category
                <select required name="categoryId" defaultValue={edit.categoryId}>
                  {categories.map((c) => (
                    <option key={c.categoryId} value={c.categoryId}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Genre or finish
                <input required maxLength={20} name="subCategory" defaultValue={edit.subCategory} />
              </label>
              <label className="wide">
                Image filename or URL
                <input maxLength={200} name="imageUrl" defaultValue={edit.imageUrl} />
              </label>
              <label className="wide">
                Description
                <textarea name="description" defaultValue={edit.description} />
              </label>
              <label className="row">
                <input type="checkbox" name="featured" defaultChecked={edit.featured} /> Featured
              </label>
              <button className="btn primary" disabled={busy}>
                Save product
              </button>
            </form>
          </section>
        </div>
      )}
    </>
  )
}
function Categories({ categories }: { categories: Category[] }) {
  const [edit, open] = useState<Category | null>(null)
  const { run, busy } = useStore()
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = e.currentTarget,
      data = Object.fromEntries(new FormData(form))
    if (
      await run(
        () =>
          edit ? api('/categories/' + edit.categoryId, 'PUT', data) : api('/categories', 'POST', data),
        'Category saved',
      )
    ) {
      form.reset()
      open(null)
    }
  }
  return (
    <>
      <h1>Categories</h1>
      <div className="pair">
        <section>
          {categories.map((c) => (
            <div className="listing row" key={c.categoryId}>
              <div className="grow">
                <b>{c.name}</b>
                <p>{c.description}</p>
              </div>
              <button className="icon" aria-label={'Edit ' + c.name} onClick={() => open(c)}>
                <Pencil size={16} />
              </button>
              <button
                className="icon"
                aria-label={'Delete ' + c.name}
                onClick={() => {
                  if (confirm('Delete ' + c.name + '?'))
                    void run(() => api('/categories/' + c.categoryId, 'DELETE'), 'Category deleted')
                }}
              >
                <Trash2 size={16} />
              </button>
            </div>
          ))}
        </section>
        <section>
          <form className="stack" key={edit?.categoryId || 'add'} onSubmit={submit}>
            <h3>{edit ? 'Edit category' : 'New category'}</h3>
            <label>
              Category name
              <input name="name" required maxLength={100} defaultValue={edit?.name} />
            </label>
            <label>
              Description
              <textarea name="description" defaultValue={edit?.description} />
            </label>
            <button className="btn primary" disabled={busy}>
              Save category
            </button>
            {edit && (
              <button type="button" onClick={() => open(null)}>
                Cancel
              </button>
            )}
          </form>
        </section>
      </div>
    </>
  )
}
type Code = { code: string; kind: string; percent: number; active: boolean }
function Promos() {
  const { data = [] } = useData<Code[]>('/admin/promotions')
  const { run, busy } = useStore()
  const [kind, set] = useState('ALL')
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = e.currentTarget,
      f = Object.fromEntries(new FormData(form))
    const code = String(f.code).toUpperCase()
    if (data.some((d) => d.code === code) && !confirm('Replace ' + code + '?')) return
    if (
      await run(
        () =>
          api('/admin/promotions', 'PUT', { code, percent: Number(f.percent || 0), kind, active: true }),
        'Promotion saved',
      )
    )
      form.reset()
  }
  return (
    <>
      <h1>Promotions</h1>
      <div className="pair">
        <section>
          {data.map((d) => (
            <div key={d.code} className="between listing">
              <div>
                <b>{d.code}</b>
                <p>{d.kind === 'SHIPPING' ? 'Free shipping' : d.percent + '% · ' + label(d.kind)}</p>
              </div>
              <button
                className="btn"
                disabled={busy}
                onClick={() =>
                  void run(() => api('/admin/promotions', 'PUT', { ...d, active: !d.active }))
                }
              >
                {d.active ? 'Disable' : 'Enable'}
              </button>
            </div>
          ))}
        </section>
        <section>
          <form className="stack" onSubmit={submit}>
            <h3>New promotion</h3>
            <label>
              Code
              <input name="code" required maxLength={32} />
            </label>
            <label>
              Applies to
              <select value={kind} onChange={(e) => set(e.target.value)}>
                {['ALL', 'VINYL', 'BUNDLE', 'SHIPPING'].map((k) => (
                  <option key={k}>{k}</option>
                ))}
              </select>
            </label>
            {kind !== 'SHIPPING' && (
              <label>
                Percent off
                <input name="percent" type="number" min={1} max={100} required />
              </label>
            )}
            <button className="btn primary" disabled={busy}>
              Save promotion
            </button>
          </form>
        </section>
      </div>
    </>
  )
}
function History() {
  const { data = [] } =
    useData<
      {
        id: number
        product_name: string
        delta: number
        remaining: number
        reason: string
        changed_at: string
      }[]
    >('/admin/activity')
  return (
    <>
      <h1>Stock history</h1>
      <section>
        {data.map((row) => (
          <div className="between listing" key={row.id}>
            <div>
              <b>{row.product_name}</b>
              <p>
                {row.reason} · {row.changed_at.replace('T', ' ')} UTC
              </p>
            </div>
            <span>
              {row.delta > 0 ? '+' : ''}
              {row.delta} / {row.remaining} left
            </span>
          </div>
        ))}
        {!data.length && 'No inventory adjustments yet.'}
      </section>
    </>
  )
}
createRoot(document.getElementById('root')!).render(
  <Root>
    <Admin />
  </Root>,
)
