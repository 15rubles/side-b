import { useState, useRef, type FormEvent } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { ArrowRight, ArrowLeft, Minus, Plus, Trash2, ShoppingBag, Printer, Check } from 'lucide-react'
import { Cover, useData, useStore, api } from '../shared/store'
import {
  type Cart,
  type Order,
  type Profile,
  type Quote,
  money,
  label,
  statuses,
  info,
} from '../shared/data'

function Address({
  profile,
  checkout = false,
  onSubmit,
}: {
  profile: Profile
  checkout?: boolean
  onSubmit: (p: Profile) => Promise<void>
}) {
  const { busy } = useStore()
  const fields = [
    ['firstName', 'First name'],
    ['lastName', 'Last name'],
    ['phone', 'Phone'],
    ['email', 'Email'],
    ['address', 'Street address'],
    ['city', 'City'],
    ['state', 'State'],
    ['zip', 'ZIP code'],
  ]
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    await onSubmit({ ...profile, ...Object.fromEntries(new FormData(e.currentTarget)) })
  }
  return (
    <form className="fields" onSubmit={submit}>
      {fields.map(([key, name]) => (
        <label key={key} className={key === 'address' || key === 'zip' ? 'wide' : ''}>
          {name}
          <input
            name={key}
            required={key !== 'phone'}
            type={key === 'email' ? 'email' : 'text'}
            maxLength={
              key === 'email' ? 200 : key === 'address' ? 100 : ['zip', 'phone'].includes(key) ? 20 : 50
            }
            defaultValue={profile[key as keyof Profile]}
          />
        </label>
      ))}
      <button className="btn ink wide" disabled={busy}>
        {checkout ? 'Place order' : 'Save changes'}
        <ArrowRight size={17} />
      </button>
    </form>
  )
}
export function ProfilePage() {
  const { data } = useData<Profile>('/profile')
  const { run } = useStore()
  return (
    <div className="interior narrow stack">
      <h1>Your profile</h1>
      {data && (
        <Address
          profile={data}
          onSubmit={async (p) => {
            await run(() => api('/profile', 'PUT', p), 'Profile updated')
          }}
        />
      )}
    </div>
  )
}
export function Bag({ bag, checkout = false }: { bag?: Cart; checkout?: boolean }) {
  const { run, busy } = useStore()
  const [params, replace] = useSearchParams()
  const promo = params.get('promo') || ''
  const [input, setInput] = useState(promo)
  const items = Object.values(bag?.items || {})
  const query = promo ? '?promo=' + encodeURIComponent(promo) : ''
  const quote = useData<Quote>('/orders/quote' + query, !!items.length)
  const { data: profile } = useData<Profile>('/profile', checkout)
  const nav = useNavigate()
  const request = useRef(crypto.randomUUID())
  const price = quote.data
  function change(id: number, quantity: number) {
    void run(() =>
      api('/cart/products/' + id, quantity ? 'PUT' : 'DELETE', quantity ? { quantity } : undefined),
    )
  }
  async function place(profile: Profile) {
    if (!price || quote.isError || !profile.address.trim()) return
    await run(async () => {
      await api('/profile', 'PUT', profile)
      const order = await api<Order>('/orders' + query, 'POST', undefined, request.current)
      nav('/orders/' + order.orderId, { replace: true })
    }, 'Order confirmed')
  }
  if (!bag) return <div className="empty">Loading bag…</div>
  if (!items.length)
    return (
      <div className="empty">
        <ShoppingBag size={40} />
        <h2>Your bag is empty</h2>
        <Link to="/" className="btn ink">
          Browse records
        </Link>
      </div>
    )
  const sold = items.some((i) => i.quantity > i.product.stock)
  return (
    <section className="interior">
      <Link className="row back" to={checkout ? '/bag' + query : '/'}>
        <ArrowLeft size={17} />
        {checkout ? 'Back to bag' : 'Keep shopping'}
      </Link>
      <h1>{checkout ? 'Checkout' : 'Your bag'}</h1>
      <div className="split basket">
        {checkout ? (
          <div className="stack">
            <h3>Shipping details</h3>
            <p className="muted">
              This demo saves the shipping address to your profile. No payment is taken.
            </p>
            {profile && price && !sold && !quote.isError ? (
              <Address profile={profile} checkout onSubmit={place} />
            ) : (
              <Link className="text-link" to={'/bag' + query}>
                Check your bag before ordering
              </Link>
            )}
          </div>
        ) : (
          <div className="stack">
            {items.map(({ product: p, quantity, lineTotal }) => (
              <div key={p.productId} className="bag-item row">
                <Link to={'/product/' + p.productId}>
                  <Cover file={p.imageUrl} alt={p.name} />
                </Link>
                <div className="grow">
                  <b>{info(p).title}</b>
                  <p className="muted">{info(p).artist}</p>
                  {quantity > p.stock && <p role="alert">Only {p.stock} left</p>}
                  <div className="row counter">
                    <button
                      aria-label="Decrease quantity"
                      disabled={busy}
                      onClick={() => change(p.productId, quantity - 1)}
                    >
                      <Minus size={15} />
                    </button>
                    {quantity}
                    <button
                      aria-label="Increase quantity"
                      disabled={busy || quantity >= p.stock}
                      onClick={() => change(p.productId, quantity + 1)}
                    >
                      <Plus size={15} />
                    </button>
                  </div>
                </div>
                <div className="stack items-end">
                  <b>{money(lineTotal)}</b>
                  <button aria-label={'Remove ' + p.name} onClick={() => change(p.productId, 0)}>
                    <Trash2 size={18} />
                  </button>
                </div>
              </div>
            ))}
            <button
              className="text-link self-start"
              onClick={() => void run(() => api('/cart', 'DELETE'), 'Bag cleared')}
            >
              Clear bag
            </button>
          </div>
        )}
        <aside className="sheet stack">
          <h3>Order summary</h3>
          {checkout ? (
            items.map((i) => (
              <div className="between" key={i.product.productId}>
                <span>
                  {i.quantity} × {i.product.name}
                </span>
                {money(i.lineTotal)}
              </div>
            ))
          ) : (
            <form
              className="row"
              onSubmit={(e) => {
                e.preventDefault()
                replace(input.trim() ? { promo: input.trim() } : {})
              }}
            >
              <input
                aria-label="Promo code"
                placeholder="Promo code"
                value={input}
                onChange={(e) => setInput(e.target.value)}
              />
              <button className="btn">Apply</button>
            </form>
          )}
          {promo && (
            <div className="between">
              <b>{promo}</b>
              <button
                className="text-link"
                onClick={() => {
                  setInput('')
                  replace({})
                }}
              >
                Remove
              </button>
            </div>
          )}
          {quote.error && <p role="alert">{quote.error.message}</p>}
          {price && <Totals price={price} />}
          {sold && <p role="alert">Stock changed. Adjust your quantities to continue.</p>}
          {!checkout && (
            <button
              className="btn ink"
              disabled={busy || !price || sold || quote.isError}
              onClick={() => nav('/checkout' + query)}
            >
              Checkout <ArrowRight size={18} />
            </button>
          )}
        </aside>
      </div>
    </section>
  )
}
function Totals({ price }: { price: Quote }) {
  return (
    <>
      <div className="between">
        Subtotal <span>{money(price.subtotal)}</span>
      </div>
      {price.discount > 0 && (
        <div className="between">
          Savings <span>−{money(price.discount)}</span>
        </div>
      )}
      <div className="between">
        Shipping <span>{price.shippingAmount ? money(price.shippingAmount) : 'Free'}</span>
      </div>
      <div className="between line">
        <b>Total</b>
        <h3>{money(price.total)}</h3>
      </div>
    </>
  )
}
export function Orders() {
  const { id } = useParams()
  const { run, busy } = useStore()
  const { data: orders = [] } = useData<Order[]>('/orders')
  const order = orders.find((o) => o.orderId === Number(id))
  if (!order)
    return (
      <div className="interior narrow stack">
        <h1>Your orders</h1>
        {orders.map((o) => (
          <Link className="sheet between" key={o.orderId} to={'/orders/' + o.orderId}>
            <Cover file={o.items[0].imageUrl} />
            <div className="grow">
              <b>Order #{o.orderId}</b>
              <p>
                {o.date.slice(0, 10)} · {label(o.status)}
              </p>
            </div>
            {money(o.total)}
            <ArrowRight size={18} />
          </Link>
        ))}
        {!orders.length && <p>No orders yet.</p>}
        <Link className="text-link" to="/">
          Back to store
        </Link>
      </div>
    )
  const stage = statuses.indexOf(order.status)
  return (
    <div className="interior narrow stack receipt">
      <Link to="/orders" className="row back">
        <ArrowLeft size={18} /> All orders
      </Link>
      <div className="between">
        <h1>Order #{order.orderId}</h1>
        <button className="icon" aria-label="Print receipt" onClick={() => window.print()}>
          <Printer size={20} />
        </button>
      </div>
      <p>
        {order.date.slice(0, 10)} · {order.customer}
      </p>
      {stage < 0 ? (
        <h3>Order cancelled</h3>
      ) : (
        <div className="progress">
          {statuses.map((s, i) => (
            <div key={s} className={i <= stage ? 'reached' : ''}>
              <i>{i <= stage ? <Check size={15} /> : i + 1}</i>
              {label(s)}
            </div>
          ))}
        </div>
      )}
      <div className="sheet stack">
        {order.items.map((i) => (
          <div key={i.productId} className="between">
            <Cover file={i.imageUrl} />
            <div className="grow">
              <b>{i.name}</b>
              <p>
                {i.quantity} × {money(i.salesPrice)}
              </p>
            </div>
            {money(i.salesPrice * i.quantity)}
          </div>
        ))}
        <Totals price={order} />
        <div className="line">
          <b>Shipping to</b>
          <p>
            {[order.address, order.city, order.state, order.zip].filter(Boolean).join(', ') ||
              'Store pickup'}
          </p>
        </div>
      </div>
      {stage >= 0 && stage < 3 && (
        <button
          className="text-link"
          disabled={busy}
          onClick={() => {
            if (confirm('Cancel this order and return all items to stock?'))
              void run(() => api('/orders/' + id + '/cancel', 'POST'), 'Order cancelled')
          }}
        >
          Cancel order
        </button>
      )}
    </div>
  )
}
