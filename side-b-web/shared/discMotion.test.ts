import { describe, expect, it } from 'vitest'
import { advanceDisc, turnDelta } from '../customer-web/useDiscMotion'

describe('Disc motion', () => {
  it('keeps a hand turn continuous across the angle boundary in both directions', () => {
    expect(turnDelta(179, -179)).toBe(2)
    expect(turnDelta(-179, 179)).toBe(-2)
    expect(turnDelta(90, 0)).toBe(-90)
  })

  it.each([100 / 3, 45])('holds the selected %d rpm at steady speed', (rpm) => {
    expect(advanceDisc(rpm * 6, rpm, 60 / rpm).degrees).toBeCloseTo(360)
  })

  it('accelerates smoothly from a reverse throw independent of refresh rate', () => {
    const whole = advanceDisc(-120, 45, 0.5)
    const early = advanceDisc(-120, 45, 0.02)
    const late = advanceDisc(early.speed, 45, 0.48)
    expect(early.degrees).toBeLessThan(0)
    expect(late.speed).toBeGreaterThan(0)
    expect(late.speed).toBeCloseTo(whole.speed)
    expect(early.degrees + late.degrees).toBeCloseTo(whole.degrees)
  })

  it('lets the disc coast backwards and come to rest with the motor off', () => {
    const coast = advanceDisc(-240, 0, 0.1)
    expect(coast.degrees).toBeLessThan(0)
    expect(coast.speed).toBeGreaterThan(-240)
    expect(coast.speed).toBeLessThan(0)
    expect(advanceDisc(coast.speed, 0, 5).speed).toBeCloseTo(0)
  })
})
