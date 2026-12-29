import { test, expect } from '@playwright/test'
const desk = process.env.DESK_URL || 'http://127.0.0.1:13001'
test('admin CRUD, stock alerts, stale edit protection and access boundaries', async ({
  page,
  browser,
  request,
}) => {
  const name = 'Collector ' + Date.now()
  const creds = { username: 'admin', password: 'password' }
  const admin = await browser.newPage()
  await admin.goto(desk)
  await admin.getByLabel('Username').fill(creds.username)
  await admin.getByLabel('Password').fill(creds.password)
  await admin.getByRole('button', { name: 'Sign in' }).click()
  await admin.getByRole('link', { name: 'Categories' }).click()
  await admin.getByLabel('Category name').fill(name)
  await admin.getByLabel('Description').fill('Test pressings')
  await admin.getByText('Save category').click()
  await expect(admin.getByText(name)).toBeVisible()
  await admin.getByRole('link', { name: 'Inventory' }).click()
  await admin.getByText('New product').click()
  const editor = admin.getByRole('dialog')
  await editor.getByLabel('Name', { exact: true }).fill(name)
  await editor.getByLabel('Stock').fill('0')
  await editor.getByLabel('Price').fill('12.99')
  await editor.getByLabel('Category').selectOption({ label: name })
  await editor.getByLabel('Genre or finish').fill('Red')
  await editor.getByText('Save product').click()
  await expect(editor).not.toBeVisible()
  await admin.getByLabel('Search inventory').fill(name)
  await page.goto('/')
  await page.getByRole('button', { name: 'Sign in' }).click()
  await page.getByLabel('Username').fill('george')
  await page.getByLabel('Password').fill('password')
  await page.getByRole('button', { name: 'Sign in' }).last().click()
  await expect(page.getByLabel('Account', { exact: true })).toBeVisible()
  await page.getByLabel('Search records').fill(name)
  await page.getByLabel('Search records').press('Enter')
  await page.getByLabel('Save ' + name).click()
  await expect(page.locator('.like.on')).toBeVisible()
  await admin.getByLabel('Edit ' + name).click()
  await editor.getByLabel('Stock').fill('7')
  await editor.getByText('Save product').click()
  await expect(page.getByText(/Back in stock/)).toBeVisible()
  const headers = {
    Authorization: 'Bearer ' + (await (await request.post('/api/login', { data: creds })).json()).token,
  }
  const all = await (await request.get('/api/products')).json()
  const product = all.find((p: { name: string }) => p.name === name)
  const url = '/api/products/' + product.productId
  expect((await request.put(url, { headers, data: { ...product, stock: 6 } })).status()).toBe(200)
  expect((await request.put(url, { headers, data: { ...product, stock: 99 } })).status()).toBe(409)
  admin.on('dialog', (d) => d.accept())
  await admin.getByLabel('Delete ' + name).click()
  await expect(admin.getByText('No matching products')).toBeVisible()
  await admin.getByRole('link', { name: 'Categories' }).click()
  await admin.getByLabel('Delete ' + name).click()
  await expect(admin.getByText(name)).toHaveCount(0)
  await admin.getByRole('link', { name: 'Promotions' }).click()
  const code = 'NEW' + Date.now()
  await admin.getByLabel('Code').fill(code)
  await admin.getByLabel('Percent off').fill('12')
  await admin.getByText('Save promotion').click()
  await expect(admin.getByText(code)).toBeVisible()
  await admin.locator('.listing').filter({ hasText: code }).getByText('Disable').click()
  await expect(admin.locator('.listing').filter({ hasText: code }).getByText('Enable')).toBeVisible()
  await admin.getByRole('link', { name: 'Stock history' }).click()
  await expect(admin.getByText(name).first()).toBeVisible()
  await admin.close()
})
test('a public registration cannot choose the admin role or read other orders', async ({ request }) => {
  const c = { username: 'visitor' + Date.now(), password: 'example123' }
  const registration = await request.post('/api/register', {
    data: { ...c, confirmPassword: c.password, role: 'ADMIN' },
  })
  expect(registration.status()).toBe(201)
  expect((await registration.json()).authorities).toEqual([{ name: 'ROLE_USER' }])
  const headers = {
    Authorization: 'Bearer ' + (await (await request.post('/api/login', { data: c })).json()).token,
  }
  expect((await request.get('/api/admin/orders', { headers })).status()).toBe(403)
  expect((await request.get('/api/orders/1', { headers })).status()).toBe(404)
  expect((await request.get('/api/cart')).status()).toBe(401)
  expect((await request.post('/api/orders', { headers })).status()).toBe(400)
})
