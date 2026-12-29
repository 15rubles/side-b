export type Product = {
  productId: number
  name: string
  price: number
  categoryId: number
  description: string
  subCategory: string
  stock: number
  imageUrl: string
  featured: boolean
  version: number
  setupType: string
}
export type Category = { categoryId: number; name: string; description: string }
export type Profile = {
  userId: number
  firstName: string
  lastName: string
  phone: string
  email: string
  address: string
  city: string
  state: string
  zip: string
}
export type Cart = {
  items: Record<string, { product: Product; quantity: number; lineTotal: number }>
  total: number
}
export type Quote = {
  subtotal: number
  discount: number
  shippingAmount: number
  total: number
  promo: string
}
export type Order = Quote &
  Pick<Profile, 'address' | 'city' | 'state' | 'zip'> & {
    orderId: number
    userId: number
    customer: string
    date: string
    status: string
    items: { productId: number; name: string; imageUrl: string; salesPrice: number; quantity: number }[]
    history: { status: string; changedAt: string }[]
  }
export type Session = {
  token: string
  user: { username: string; id: number; authorities: { name: string }[] }
}
export const money = (v: number) => v.toLocaleString('en-US', { style: 'currency', currency: 'USD' })
export const statuses = ['PLACED', 'PROCESSING', 'PACKED', 'SHIPPED', 'DELIVERED']
export const label = (s: string) => s.slice(0, 1) + s.slice(1).toLowerCase()
export const art = (file: string) =>
  file && /^https?:\/\//.test(file) ? file : file ? '/covers/' + encodeURIComponent(file) : '/side-b.svg'
export function info(p: Product) {
  const parts = p.name.replace(/ (Vinyl|CD)$/, '').split(' - ')
  if (parts.length > 1) return { artist: parts[0], title: parts.slice(1).join(' – ') }
  if (p.productId === 3 && parts[0] === 'Led Zeppelin IV') return { artist: 'Led Zeppelin', title: 'IV' }
  return { artist: p.subCategory, title: parts[0] }
}
export function filterCatalog(
  products: Product[],
  cat: number,
  q: string,
  genre: string,
  min: string,
  max: string,
  sort: string,
) {
  const found = products.filter(
    (p) =>
      (!cat || p.categoryId === cat) &&
      (!genre || p.subCategory === genre) &&
      (!min || p.price >= Number(min)) &&
      (!max || p.price <= Number(max)) &&
      [p.name, p.subCategory].join(' ').toLowerCase().includes(q.trim().toLowerCase()),
  )
  if (sort === 'low') found.sort((a, b) => a.price - b.price)
  if (sort === 'high') found.sort((a, b) => b.price - a.price)
  if (sort === 'name') found.sort((a, b) => a.name.localeCompare(b.name))
  if (sort === 'new') found.sort((a, b) => b.productId - a.productId)
  return found
}
