import { expect, test } from '@playwright/test'

function silentAudio() {
  const size = 16000 * 20
  const buffer = Buffer.alloc(44 + size)
  buffer.write('RIFF')
  buffer.writeUInt32LE(size + 36, 4)
  buffer.write('WAVEfmt ', 8)
  buffer.writeUInt32LE(16, 16)
  buffer.writeUInt16LE(1, 20)
  buffer.writeUInt16LE(1, 22)
  buffer.writeUInt32LE(8000, 24)
  buffer.writeUInt32LE(16000, 28)
  buffer.writeUInt16LE(2, 32)
  buffer.writeUInt16LE(16, 34)
  buffer.write('data', 36)
  buffer.writeUInt32LE(size, 40)
  return { name: 'fixture.wav', mimeType: 'audio/wav', buffer }
}

test('a record from Discover can be started, paused and turned by hand', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  const launch = page.locator('.feature').getByRole('button', { name: /Spin Husky/ })
  await launch.click()
  const player = page.getByRole('dialog', { name: 'Партизан' })
  const disc = player.locator('.disc-grip')
  const audio = player.locator('audio')
  await expect(player.locator('.deck-stage')).toHaveAttribute('data-mode', 'ready')
  await expect(disc).toHaveAttribute('aria-pressed', 'false')
  await player.locator('input[type=file]').setInputFiles(silentAudio())
  await player.getByRole('button', { name: 'Pause', exact: true }).click()
  await player.getByRole('slider', { name: 'Seek' }).press('Home')
  await expect(player.getByRole('slider', { name: 'Seek' })).toBeEnabled()
  await expect(audio).toHaveJSProperty('paused', true)
  const angle = () => disc.evaluate((el) => parseFloat(el.style.getPropertyValue('--rotation')))
  await expect(disc).toHaveAttribute('aria-pressed', 'false')
  await disc.press('ArrowLeft')
  const box = (await disc.boundingBox())!
  const { x, y, width, height } = box
  await page.mouse.move(x + width * 0.85, y + height / 2)
  await page.mouse.down()
  const startAngle = await angle()
  await page.mouse.move(x + width / 2, y + height * 0.85, { steps: 6 })
  expect(((await angle()) - startAngle + 360) % 360).toBeCloseTo(90, 0)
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
  await expect(player.locator('audio')).not.toHaveAttribute('src', /.+/)
  await player.locator('input[type=file]').setInputFiles(silentAudio())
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

test('audio is saved for one record, and the controls fit short windows', async ({ page }) => {
  await page.setViewportSize({ width: 568, height: 320 })
  await page.goto('/')
  await page.locator('.feature .spin-button').click()
  const panel = page.getByRole('dialog')
  const audio = panel.locator('audio')
  await panel.locator('input[type=file]').setInputFiles(silentAudio())
  await expect(panel.locator('.source-title')).toHaveText('fixture.wav')
  await expect(audio).toHaveAttribute('src', /^blob:/)
  await expect.poll(() => audio.evaluate((el: HTMLAudioElement) => el.currentTime)).toBeGreaterThan(0)
  await panel.getByRole('button', { name: 'Mute', exact: true }).click()
  await expect(audio).toHaveJSProperty('volume', 0)
  await page.reload()
  await page.locator('.feature .spin-button').click()
  await expect(panel.locator('.source-title')).toHaveText('fixture.wav')
  await expect.poll(() => audio.evaluate((el: HTMLAudioElement) => el.currentTime)).toBeGreaterThan(0)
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
  await page.locator('.tile .spin-button').nth(1).click()
  await expect(panel.locator('.track-detail strong')).toHaveText('Сукины дети')
  await expect(audio).not.toHaveAttribute('src', /.+/)
  await page.keyboard.press('Escape')
  await page.locator('.feature .spin-button').click()
  await panel.getByRole('button', { name: 'Remove saved audio' }).click()
  await expect(audio).not.toHaveAttribute('src', /.+/)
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
  await expect(image).toHaveAttribute('src', '/console-vinyl.webp')
  await panel.getByRole('button', { name: 'Silver' }).click()
  await panel.getByRole('button', { name: 'Overhead view' }).click()
  await expect(image).toHaveAttribute('src', '/vinyl-top.webp')
  await expect.poll(() => image.evaluate((el: HTMLImageElement) => el.naturalWidth)).toBeGreaterThan(0)
  await expect(panel.locator('audio')).toHaveJSProperty('paused', true)
  await page.reload()
  await page.locator('.feature .spin-button').click()
  await expect(image).toHaveAttribute('src', '/vinyl.webp')
})

test('physical controls follow the rotating console and adjust the linked audio', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  await page.locator('.feature .spin-button').click()
  const panel = page.getByRole('dialog')
  const stage = panel.locator('.deck-stage')
  await expect(stage).toHaveAttribute('data-mode', 'ready')
  const part = (name: string) => stage.locator('[data-part="' + name + '"]')
  const audio = panel.locator('audio')
  await panel.locator('input[type=file]').setInputFiles(silentAudio())
  await expect(audio).toHaveJSProperty('paused', false)
  await part('power').click()
  await expect(audio).toHaveJSProperty('paused', true)
  await part('speed').click()
  await expect(audio).toHaveJSProperty('playbackRate', 1.35)
  await part('pitch').press('ArrowUp')
  await expect.poll(() => audio.evaluate((a: HTMLAudioElement) => a.playbackRate)).toBeGreaterThan(1.35)
  const before = (await part('volume').boundingBox())!
  const rect = (await stage.boundingBox())!
  const x = rect.x + rect.width * 0.09,
    y = rect.y + rect.height * 0.08
  await page.mouse.move(x, y)
  await page.mouse.down()
  await page.mouse.move(x + rect.width * 0.2, y + rect.height * 0.14, { steps: 3 })
  await page.mouse.up()
  await expect
    .poll(async () => Math.abs((await part('volume').boundingBox())!.x - before.x))
    .toBeGreaterThan(15)
  const knob = (await part('volume').boundingBox())!
  await page.mouse.move(knob.x + knob.width / 2, knob.y + knob.height / 2)
  await page.mouse.down()
  await page.mouse.move(knob.x + knob.width / 2, knob.y - 16, { steps: 3 })
  await page.mouse.up()
  await expect.poll(() => audio.evaluate((a: HTMLAudioElement) => a.volume)).toBeGreaterThan(0.5)
  for (const name of ['bass', 'treble', 'balance']) {
    await part(name).press('ArrowRight')
    await expect(stage.locator('output')).toContainText(new RegExp(name, 'i'))
  }
  await part('needle').press('ArrowRight')
  await expect(audio).toHaveJSProperty('paused', false)
  await expect.poll(() => audio.evaluate((a: HTMLAudioElement) => a.currentTime)).toBeGreaterThan(0.9)
  await panel.getByRole('button', { name: 'Graphite' }).click()
  await expect(panel).toHaveAttribute('data-finish', 'Graphite')
  await expect(audio).toHaveJSProperty('paused', false)
})

test('Silver keeps the cartridge in front of the label and rotates underneath at a fixed scale', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  await page.locator('.feature .spin-button').click()
  const stage = page.locator('.deck-stage[data-mode=ready]')
  const disc = stage.locator('.disc-grip')
  const arm = stage.getByRole('button', { name: 'Tonearm' })
  await expect(stage).toBeVisible()
  await expect(page.getByRole('group', { name: 'Deck finish' }).getByRole('button')).toHaveCount(3)
  await page.getByRole('button', { name: 'Silver' }).click()
  await stage.locator('[data-part=power]').click()
  await expect(disc).toHaveAttribute('aria-pressed', 'true')
  const size = async () => (await disc.boundingBox())?.width
  const initial = await size()
  const deck = (await stage.boundingBox())!
  const drag = async (x: number, y: number, dx: number, dy: number) => {
    await page.mouse.move(x, y)
    await page.mouse.down()
    await page.mouse.move(x + dx, y + dy, { steps: 2 })
    await page.mouse.up()
  }
  const tip = (await arm.boundingBox())!
  const record = (await disc.boundingBox())!
  const x = tip.x + tip.width / 2,
    y = tip.y + tip.height / 2
  await drag(x, y, record.x + record.width / 2 - x, record.y + record.height / 2 - y)
  await drag(
    deck.x + deck.width * 0.9,
    deck.y + deck.height * 0.9,
    -deck.width * 0.37,
    -deck.height * 0.05,
  )
  await expect.poll(size).toBe(initial)
  await expect(stage.locator('.disc-grip + canvas')).toBeVisible()
  await drag(deck.x + deck.width * 0.05, deck.y + deck.height * 0.9, 0, -deck.height * 0.8)
  await expect(arm).toBeHidden()
  await expect(disc).toBeHidden()
  await page.getByRole('button', { name: 'Overhead view' }).click()
  await expect(arm).toBeVisible()
  await expect.poll(size).toBe(initial)
})
