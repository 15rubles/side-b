import { useState, type CSSProperties } from 'react'
import '@fontsource-variable/manrope'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import {
  ArrowRight,
  ArrowLeft,
  ArrowUpRight,
  ArrowDownUp,
  SlidersHorizontal,
  Heart,
  Plus,
  Check,
  Disc3,
  ShoppingBag,
} from 'lucide-react'
import { Cover, useStore, useData } from '../shared/store'
import { type Product, info, money, filterCatalog } from '../shared/data'
import type { Actions } from './main'
import { TrackLink } from './TrackLink'
import { SpinButton, useSleeve } from './Player'

const issues = [
  { cover: 'husky-partizan', year: '2025', tint: '#f6d3cb', label: '#fc2018' },
  { cover: '1klas-sukiny-deti', year: '2004', tint: '#e5d7c1', label: '#df9b53' },
  { cover: 'currents', year: '2015', tint: '#e9def6', label: '#ff6741' },
  { cover: 'rumours', year: '1977', tint: '#f4e4c4', label: '#ef5128' },
  { cover: 'kind-of-blue', year: '1959', tint: '#d4e4ed', label: '#6ab5df' },
]
const sleeve = (cover: string) => cover + '-vinyl.jpg'

function Feature({ products }: { products: Product[] }) {
  const [slide, setSlide] = useState(0)
  const sleeveDrag = useSleeve()
  const available = issues.flatMap((issue) => {
    const product = products.find((p) => p.categoryId === 1 && p.imageUrl === sleeve(issue.cover))
    return product ? [{ ...issue, product }] : []
  })
  const issue = available[slide % available.length]
  if (!issue) return null
  const { product } = issue
  const { title, artist } = info(product)
  const to = '/product/' + product.productId
  return (
    <section
      className="feature"
      style={{ '--wash': issue.tint, '--label': issue.label } as CSSProperties}
    >
      <div className="feature-copy" key={issue.cover}>
        <div className="eyebrow row">
          <span className="dot" />
          Record of the week
        </div>
        <h1 lang={/[а-яё]/i.test(title) ? 'ru' : undefined} className={title.length > 12 ? 'long-title' : ''}>
          {title}
        </h1>
        <p>
          {artist} <span>·</span> {issue.year}
        </p>
        <div className="row feature-actions">
          <Link className="btn ink" to={to}>
            Shop record <ArrowUpRight size={19} />
          </Link>
          <SpinButton product={product} />
          <TrackLink product={product} placement="feature" />
        </div>
      </div>
      <Link
        to={to}
        className="display-art"
        aria-label={'View ' + title}
        key={'art' + issue.cover}
        {...sleeveDrag(product)}
      >
        <div className="disc">
          <div className="disc-label">
            <b>SIDE B</b>
            <i />
            <small>33⅓ RPM</small>
          </div>
        </div>
        <Cover file={product.imageUrl} alt={title} />
      </Link>
      <div className="carousel row">
        <button
          className="icon"
          aria-label="Previous record"
          onClick={() => setSlide((slide + available.length - 1) % available.length)}
        >
          <ArrowLeft size={18} />
        </button>
        <button
          className="icon"
          aria-label="Next record"
          onClick={() => setSlide((slide + 1) % available.length)}
        >
          <ArrowRight size={18} />
        </button>
        {available.map((i, n) => (
          <button
            key={i.cover}
            onClick={() => setSlide(n)}
            aria-label={'Slide ' + (n + 1)}
            className={i === issue ? 'dash active' : 'dash'}
          />
        ))}
      </div>
      <span className="feature-stamp">SIDE B &nbsp; / &nbsp; 0{(slide % available.length) + 1}</span>
    </section>
  )
}
function HeartButton({ p, actions }: { p: Product; actions: Actions }) {
  const on = actions.saved.includes(p.productId)
  return (
    <button
      className={'icon like ' + (on ? 'on' : '')}
      aria-label={(on ? 'Unsave ' : 'Save ') + p.name}
      aria-pressed={on}
      onClick={() => actions.heart(p)}
    >
      <Heart size={17} fill={on ? 'currentColor' : 'none'} />
    </button>
  )
}
function Card({ p, actions }: { p: Product; actions: Actions }) {
  const sleeveDrag = useSleeve()
  const { artist, title } = info(p),
    href = '/product/' + p.productId
  const { busy } = useStore()
  return (
    <article className="product">
      <div className="tile">
        <Link to={href} {...sleeveDrag(p)}>
          <Cover file={p.imageUrl} alt={p.name} />
        </Link>
        <HeartButton p={p} actions={actions} />
        <SpinButton product={p} />
        <TrackLink product={p} placement="tile" />
        {p.stock <= 5 && <b className="low">{p.stock ? p.stock + ' left' : 'Sold out'}</b>}
      </div>
      <div className="card-title between">
        <Link className="truncate" to={href} title={title}>
          {title}
        </Link>
        <strong>{money(p.price)}</strong>
      </div>
      <div className="between byline">
        <span className="truncate">
          {artist} <span>·</span>{' '}
          {p.categoryId === 1 ? 'Vinyl' : p.categoryId === 2 ? 'CD' : 'Equipment'}
        </span>
        <button
          className="icon"
          disabled={busy || !p.stock}
          aria-label={'Add ' + p.name}
          onClick={() => actions.add([p.productId])}
        >
          <Plus size={17} />
        </button>
      </div>
    </article>
  )
}
const picks = new Map(
  [
    'husky-partizan',
    '1klas-sukiny-deti',
    'temny-princ-militantum',
    'soda-luv-native-strangers',
    'kai-angel-damage',
    'saluki-wild-east',
    'unnv-chern',
    'bushido-zho-sweet-and-tearz',
    'heronwater-1000-bars',
    'slava-kpss-gorgorod-2',
    'dzhon-garik-prestizh',
    'chief-keef-finally-rich',
    'kind-of-blue',
    'parquet-courts',
    'abbey-road',
    'rumours',
    'night-opera',
    'balloonerism',
    'folsom-prison',
    'ok-computer',
    'legend',
    'ziggy-stardust',
    'currents',
    'atom-heart-mother',
  ].map((cover, index) => [sleeve(cover), index]),
)
export function Catalog(props: Actions & { wishlist?: boolean }) {
  const { id } = useParams(),
    [params] = useSearchParams()
  const home = !id && !props.wishlist && !params.has('q') && location.hash !== '#/catalog'
  const [cat, category] = useState(Number(id) || 0),
    [sort, order] = useState('curated'),
    [filters, show] = useState(false)
  const [genre, setGenre] = useState(''),
    [min, from] = useState(''),
    [max, to] = useState(''),
    [page, go] = useState(1)
  const q = params.get('q') || ''
  const popular = useData<number[]>('/products/popular').data || []
  const catalog = props.products.filter(
    (p) => (!props.wishlist || props.saved.includes(p.productId)) && (sort !== 'featured' || p.featured),
  )
  const genres = [
    ...new Set(
      catalog
        .filter((p) => !cat || cat === p.categoryId)
        .map((p) => p.subCategory)
        .filter(Boolean),
    ),
  ].sort()
  const found = filterCatalog(catalog, cat, q, genre, min, max, sort)
  const rank = (p: Product) => picks.get(p.imageUrl) ?? picks.size + p.productId
  if (sort === 'popular')
    found.sort(
      (a, b) =>
        (popular.includes(a.productId) ? popular.indexOf(a.productId) : 1e6) -
        (popular.includes(b.productId) ? popular.indexOf(b.productId) : 1e6),
    )
  if (sort === 'curated' || sort === 'featured') found.sort((a, b) => rank(a) - rank(b))
  const paging = Math.min(page, Math.max(1, Math.ceil(found.length / 15)))
  const name = props.wishlist
    ? 'Wishlist'
    : q
      ? 'Results for “' + q + '”'
      : id
        ? props.categories.find((c) => c.categoryId === Number(id))?.name
        : home
          ? 'The collection'
          : 'All products'
  return (
    <>
      {home && <Feature products={props.products} />}
      <section className="catalog">
        <div className="catalog-top between">
          <div className="row heading">
            <h2>{name}</h2>
            <span className="result-count">{found.length}</span>
          </div>
          <div className="row utilities">
            <button
              className={'btn ' + (filters || min || max || genre ? 'ink' : '')}
              onClick={() => show(!filters)}
            >
              <SlidersHorizontal size={16} />
              Filters
            </button>
            <label className="btn sort">
              <ArrowDownUp size={16} />
              {
                {
                  curated: 'Curated',
                  popular: 'Popular',
                  featured: 'Featured',
                  low: 'Price ↑',
                  high: 'Price ↓',
                  new: 'Newest',
                  name: 'A–Z',
                }[sort]
              }
              <select
                aria-label="Sort by"
                value={sort}
                onChange={(e) => {
                  order(e.target.value)
                  go(1)
                }}
              >
                <option value="curated">Curated</option>
                <option value="popular">Best sellers</option>
                <option value="featured">Featured</option>
                <option value="new">Newest</option>
                <option value="low">Price low to high</option>
                <option value="high">Price high to low</option>
                <option value="name">A to Z</option>
              </select>
            </label>
          </div>
        </div>
        {!id && (
          <div className={props.categories.length > 3 || q ? 'tabs row expanded' : 'tabs row'}>
            {[{ categoryId: 0, name: 'All' }, ...props.categories].map((c) => (
              <button
                key={c.categoryId}
                className={cat === c.categoryId ? 'selected' : ''}
                onClick={() => {
                  category(c.categoryId)
                  setGenre('')
                  go(1)
                }}
              >
                {c.name}
              </button>
            ))}
          </div>
        )}
        {filters && (
          <div className="filters">
            <label>
              Genre or finish
              <select
                value={genre}
                onChange={(e) => {
                  setGenre(e.target.value)
                  go(1)
                }}
              >
                <option value="">All</option>
                {genres.map((g) => (
                  <option key={g}>{g}</option>
                ))}
              </select>
            </label>
            <label>
              Min price
              <input
                type="number"
                min="0"
                placeholder="0"
                value={min}
                onChange={(e) => {
                  from(e.target.value)
                  go(1)
                }}
              />
            </label>
            <label>
              Max price
              <input
                type="number"
                min="0"
                placeholder="Any"
                value={max}
                onChange={(e) => {
                  to(e.target.value)
                  go(1)
                }}
              />
            </label>
            <button
              className="text-link"
              onClick={() => {
                setGenre('')
                from('')
                to('')
                go(1)
              }}
            >
              Reset
            </button>
          </div>
        )}
        <div className="grid-products">
          {found.slice((paging - 1) * 15, paging * 15).map((p) => (
            <Card key={p.productId} p={p} actions={props} />
          ))}
        </div>
        {!found.length && (
          <div className="empty">
            <Disc3 size={42} />
            <h3>
              {props.wishlist ? 'Save your favorites with the heart button' : 'No matching records'}
            </h3>
            <Link to="/" className="btn">
              Explore the store
            </Link>
          </div>
        )}
        {found.length > 15 && (
          <div className="pages row">
            {Array.from({ length: Math.ceil(found.length / 15) }, (_, i) => (
              <button
                key={i}
                className={'icon ' + (i + 1 === paging ? 'ink' : '')}
                onClick={() => {
                  go(i + 1)
                  document.querySelector('.catalog')?.scrollIntoView()
                }}
              >
                {i + 1}
              </button>
            ))}
          </div>
        )}
      </section>
    </>
  )
}
export function Details(props: Actions) {
  const id = Number(useParams().id),
    p = props.products.find((x) => x.productId === id)
  const { busy } = useStore()
  if (!p) return <Link to="/">Return to store</Link>
  const { artist, title } = info(p)
  return (
    <section className="interior">
      <Link className="row back" to="/">
        <ArrowLeft size={17} /> All products
      </Link>
      <div className="detail split">
        <div className="detail-art">
          {p.categoryId === 1 && <div className="disc" />}
          <Cover file={p.imageUrl} alt={p.name} />
        </div>
        <div className="stack">
          <div className="eyebrow">
            {props.categories.find((c) => c.categoryId === p.categoryId)?.name} / {p.subCategory}
          </div>
          <h1>{title}</h1>
          <h3>{artist}</h3>
          <p className="muted">{p.description}</p>
          {(p.categoryId === 1 || p.categoryId === 2) && (
            <div className="row listening-actions">
              <SpinButton product={p} />
              <TrackLink product={p} placement="detail" />
            </div>
          )}
          <div className="between">
            <h2>{money(p.price)}</h2>
            <span>{p.stock ? p.stock + ' in stock' : 'Sold out'}</span>
          </div>
          <div className="row">
            <button className="btn ink grow" disabled={!p.stock || busy} onClick={() => props.add([id])}>
              <ShoppingBag size={18} />
              Add to bag
            </button>
            <HeartButton p={p} actions={props} />
          </div>
          <p className="muted text-sm">Free shipping on orders of $100 or more.</p>
        </div>
      </div>
      <h2>More to explore</h2>
      <div className="grid-products">
        {props.products
          .filter((x) => x.categoryId === p.categoryId && x.productId !== id)
          .slice(0, 5)
          .map((x) => (
            <Card key={x.productId} p={x} actions={props} />
          ))}
      </div>
    </section>
  )
}
const stages = ['Turntable', 'Output', 'Accessory', 'Vinyl']
export function Builder(props: Actions) {
  const [step, next] = useState(0),
    [chosen, set] = useState<Record<number, Product>>({})
  const { busy } = useStore()
  const selected = Object.values(chosen)
  const total = selected.reduce((s, p) => s + p.price, 0)
  const complete = selected.length === 4
  return (
    <section className="interior">
      <div className="eyebrow">Listening room / 20% off a complete set</div>
      <h1>Build a setup</h1>
      <div className="split builder">
        <div>
          <div className="tabs row">
            {stages.map((s, i) => (
              <button key={s} onClick={() => next(i)} className={step === i ? 'selected' : ''}>
                {i + 1}. {s}
              </button>
            ))}
          </div>
          <div className="choices">
            {props.products
              .filter((p) => p.setupType === stages[step].toUpperCase())
              .map((p) => (
                <button
                  key={p.productId}
                  className={chosen[step]?.productId === p.productId ? 'chosen' : ''}
                  disabled={!p.stock}
                  onClick={() => {
                    set({ ...chosen, [step]: p })
                    next(Math.min(step + 1, 3))
                  }}
                >
                  <Cover file={p.imageUrl} />
                  <b>{p.name}</b>
                  <p>
                    {p.stock ? money(p.price) : 'Sold out'} · {p.subCategory}
                  </p>
                </button>
              ))}
          </div>
        </div>
        <aside className="sheet stack">
          <h3>Your setup</h3>
          {stages.map((s, i) => (
            <button key={s} className="between" onClick={() => next(i)}>
              {chosen[i] ? (
                <>
                  <Check size={18} />
                  <span className="truncate">{chosen[i].name}</span>
                  {money(chosen[i].price)}
                </>
              ) : (
                <>
                  Choose {s.toLowerCase()} <Plus size={17} />
                </>
              )}
            </button>
          ))}
          <div className="line between">
            <b>{complete ? 'With BUNDLE20' : 'Subtotal'}</b>
            <h3>{money(complete ? total * 0.8 : total)}</h3>
          </div>
          <button
            className="btn ink"
            disabled={!complete || busy}
            onClick={() => props.add(selected.map((p) => p.productId))}
          >
            Add setup to bag <ArrowRight size={18} />
          </button>
          <p className="muted text-sm">
            BUNDLE20 saves 20% on one turntable, one output, one accessory and one record. The highest
            priced item in each group qualifies.
          </p>
        </aside>
      </div>
    </section>
  )
}
