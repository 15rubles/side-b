import { describe, it, expect } from 'vitest'
import { filterCatalog, info, art, money, type Product } from './data'

const vinyl = {
  productId: 1,
  name: 'Artist - Song Vinyl',
  categoryId: 1,
  price: 25,
  subCategory: 'Rock',
  featured: false,
} as Product
const cd = {
  ...vinyl,
  productId: 2,
  name: 'Band - Live CD',
  categoryId: 2,
  price: 12,
  subCategory: 'Folk',
}
describe('Record catalog', () => {
  it('formats USD including cents', () => expect(money(3.9)).toBe('$3.90'))
  it('separates artist from release title', () =>
    expect(info(vinyl)).toEqual({ artist: 'Artist', title: 'Song' }))
  it('selects local artwork', () => expect(art('a b.jpg')).toBe('/covers/a%20b.jpg'))
  it('combines inclusive filters for non-featured records', () =>
    expect(filterCatalog([cd, vinyl], 1, 'ARTIST', 'Rock', '25', '25', 'low')).toEqual([vinyl]))
  it('sorts without mutating the original list', () => {
    const products = [vinyl, cd]
    expect(filterCatalog(products, 0, '', '', '', '', 'low')).toEqual([cd, vinyl])
    expect(products[0]).toBe(vinyl)
  })
})
