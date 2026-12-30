import { expect, test } from '@playwright/test'

test('a record from Discover can be started, paused and turned by hand', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  const launch = page.locator('.feature').getByRole('button', { name: /Spin Husky/ })
  await launch.click()
  const player = page.getByRole('dialog', { name: 'Партизан' })
  const disc = player.getByRole('button', { name: 'Spin disc' })
  const angle = () => disc.evaluate((el) => parseFloat(el.style.getPropertyValue('--rotation')))
  await expect(disc).toHaveAttribute('aria-pressed', 'false')
  await disc.press('ArrowLeft')
  expect(await angle()).toBeCloseTo(-15)
  const box = (await disc.boundingBox())!
  const { x, y, width } = box
  await page.mouse.move(x + width * 0.85, y + width / 2)
  await page.mouse.down()
  await page.mouse.move(x + width / 2, y + width * 0.85, { steps: 6 })
  expect(await angle()).toBeCloseTo(75, 0)
  await page.mouse.up()
  await player.getByRole('button', { name: '45' }).click()
  await expect(player.getByRole('button', { name: '45' })).toHaveAttribute('aria-pressed', 'true')
  await player.getByRole('button', { name: 'Start rotation' }).click()
  const start = await angle()
  await expect.poll(angle).not.toEqual(start)
  await player.getByRole('button', { name: 'Pause rotation' }).click()
  await expect(disc).toHaveAttribute('aria-pressed', 'false')
  await page.keyboard.press('Escape')
  await expect(player).toHaveCount(0)
  await expect(launch).toBeFocused()
})

test('dropping a cover on the turntable loads that record without leaving Discover', async ({
  page,
}) => {
  await page.goto('/')
  const cover = page.locator('.product').nth(1).locator('img')
  await cover.scrollIntoViewIfNeeded()
  const { x, y, width, height } = (await cover.boundingBox())!
  await page.mouse.move(x + width / 2, y + height / 2)
  await page.mouse.down()
  await page.mouse.move(x + width * 0.7, y + height * 0.35, { steps: 6 })
  const target = page.getByText('Drop on the turntable')
  await expect(target).toBeVisible()
  await target.hover()
  await target.hover()
  await page.mouse.up()
  await expect(page.getByRole('dialog', { name: 'Сукины дети' })).toBeVisible()
  await expect(target).toHaveCount(0)
  await page.getByRole('button', { name: 'Eject and close player' }).click()
  await expect(page.locator('.feature')).toBeVisible()
})

test('opening a CD on mobile uses the optical player and leaves the bag alone', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/#/category/2')
  await page.locator('.tile .spin-button').first().click()
  const player = page.getByRole('dialog')
  await expect(player.getByText('CD player', { exact: true })).toBeVisible()
  await expect(player.locator('.sb-pickup')).toBeVisible()
  await player.getByRole('button', { name: '2×' }).click()
  await expect(player.getByRole('button', { name: '2×' })).toHaveAttribute('aria-pressed', 'true')
  await expect(player.locator('.track-detail')).toHaveAttribute(
    'href',
    /^https:\/\/www\.youtube\.com\/watch/,
  )
  await player.getByRole('button', { name: 'Eject and close player' }).click()
  await expect(player).toHaveCount(0)
  await expect(page.getByLabel('Bag, 0 items')).toBeVisible()
  await page.getByRole('link', { name: 'Equipment', exact: true }).click()
  await expect(page.locator('.product').first()).toBeVisible()
  await expect(page.locator('.spin-button')).toHaveCount(0)
})
