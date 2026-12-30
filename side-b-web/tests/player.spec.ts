import { expect, test } from '@playwright/test'

test('a record from Discover can be started, paused and turned by hand', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  const launch = page.locator('.feature').getByRole('button', { name: /Spin Husky/ })
  await launch.click()
  const player = page.getByRole('dialog', { name: 'Партизан' })
  const disc = player.getByRole('button', { name: 'Spin disc' })
  const audio = player.locator('audio')
  await expect(player.locator('.deck-stage')).toHaveAttribute('data-mode', 'ready')
  await expect(player.getByRole('slider', { name: 'Seek' })).toBeEnabled()
  await expect(audio).toHaveJSProperty('paused', true)
  const angle = () => disc.evaluate((el) => parseFloat(el.style.getPropertyValue('--rotation')))
  await expect(disc).toHaveAttribute('aria-pressed', 'false')
  await disc.press('ArrowLeft')
  expect(await angle()).toBeCloseTo(-15)
  const box = (await disc.boundingBox())!
  const { x, y, width, height } = box
  await page.mouse.move(x + width * 0.85, y + height / 2)
  await page.mouse.down()
  await page.mouse.move(x + width / 2, y + height * 0.85, { steps: 6 })
  expect(await angle()).toBeCloseTo(75, 0)
  await page.mouse.up()
  expect(await audio.evaluate((el: HTMLAudioElement) => el.currentTime)).toBeCloseTo(0.45, 1)
  await player.getByRole('button', { name: '45' }).click()
  await expect(player.getByRole('button', { name: '45' })).toHaveAttribute('aria-pressed', 'true')
  await expect(audio).toHaveJSProperty('playbackRate', 1.35)
  await player.getByRole('button', { name: 'Play', exact: true }).click()
  await expect.poll(() => audio.evaluate((el: HTMLAudioElement) => el.currentTime)).toBeGreaterThan(0.6)
  const start = await angle()
  await expect.poll(angle).not.toEqual(start)
  await player.getByRole('button', { name: 'Pause', exact: true }).click()
  await expect(audio).toHaveJSProperty('paused', true)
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
  await expect(player.locator('.deck-stage[data-cd=true] canvas')).toBeVisible()
  await expect(player.locator('audio')).toHaveJSProperty('paused', false)
  await expect
    .poll(() => player.locator('audio').evaluate((el: HTMLAudioElement) => el.currentTime))
    .toBeGreaterThan(0.1)
  await expect(player.getByRole('button', { name: 'Overhead view' })).toBeVisible()
  await player.getByRole('button', { name: 'Overhead view' }).click()
  await expect(player.getByRole('button', { name: 'Overhead view' })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await player.getByRole('button', { name: '2×' }).click()
  await expect(player.getByRole('button', { name: '2×' })).toHaveAttribute('aria-pressed', 'true')
  await expect(player.locator('audio')).toHaveJSProperty('playbackRate', 2)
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

test('local files stay in this tab, volume works, and the player fits short windows', async ({
  page,
}) => {
  await page.setViewportSize({ width: 568, height: 320 })
  await page.goto('/')
  await page.locator('.feature .spin-button').click()
  const panel = page.getByRole('dialog')
  const audio = panel.locator('audio')
  await panel.locator('input[type=file]').setInputFiles('public/night-shift.mp3')
  await expect(panel.getByRole('status')).toHaveText('night-shift.mp3')
  await expect(audio).toHaveAttribute('src', /^blob:/)
  await expect.poll(() => audio.evaluate((el: HTMLAudioElement) => el.currentTime)).toBeGreaterThan(0)
  await panel.getByRole('button', { name: 'Mute', exact: true }).click()
  await expect(audio).toHaveJSProperty('volume', 0)
  await panel.getByRole('button', { name: 'Return to original demo' }).click()
  await expect(audio).toHaveAttribute('src', '/night-shift.mp3')
  for (const [width, height] of [
    [568, 320],
    [320, 568],
    [390, 844],
    [768, 1024],
    [1280, 600],
  ]) {
    await page.setViewportSize({ width, height })
    expect(
      await panel.evaluate(
        (el) => el.scrollHeight <= el.clientHeight && el.scrollWidth <= el.clientWidth,
      ),
    ).toBe(true)
    await expect(panel.locator('.track-detail')).toBeInViewport({ ratio: 0.95 })
  }
  await page.keyboard.press('Escape')
  await expect(page.locator('audio')).toHaveCount(0)
})

test('a device without WebGL keeps the deck, both views and audio controls', async ({ page }) => {
  await page.addInitScript(() => {
    const context = HTMLCanvasElement.prototype.getContext
    Object.defineProperty(HTMLCanvasElement.prototype, 'getContext', {
      value(this: HTMLCanvasElement, type: string, options: unknown) {
        return type === 'webgl2' ? null : Reflect.apply(context, this, [type, options])
      },
    })
  })
  await page.goto('/')
  await page.locator('.feature .spin-button').click()
  const panel = page.getByRole('dialog')
  const image = panel.locator('.deck-static')
  await expect(image).toHaveAttribute('src', '/vinyl.webp')
  await panel.getByRole('button', { name: 'Overhead view' }).click()
  await expect(image).toHaveAttribute('src', '/vinyl-top.webp')
  await expect.poll(() => image.evaluate((el: HTMLImageElement) => el.naturalWidth)).toBeGreaterThan(0)
  await expect(panel.locator('audio')).toHaveJSProperty('paused', false)
})
