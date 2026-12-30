import { describe, expect, it } from 'vitest'
import { projectDeck, turnDeck, wrapAngle } from '../customer-web/hardware'

describe('Deck camera', () => {
  it.each(['Console', 'Graphite', 'Silver'] as const)(
    'keeps %s at one scale through a full orbit',
    (finish) => {
      const size = projectDeck({ tilt: 0, yaw: 0 }, finish).zoom
      const [width, depth, base] = finish === 'Console' ? [6.13, 4.3, -1.58] : [5, 3.7, -0.86]
      let edge = 0
      for (let yaw = -180; yaw <= 180; yaw += 5) {
        for (let tilt = -180; tilt <= 180; tilt += 5) {
          const camera = projectDeck({ tilt, yaw }, finish)
          if (camera.zoom !== size) throw new Error('Unexpected zoom at ' + yaw + ', ' + tilt)
          for (const x of [-width, width])
            for (const z of [-depth, depth]) {
              for (const y of [base, 0.4]) {
                const [a, b] = camera.project(x, y, z)
                edge = Math.max(edge, Math.abs(a - 50), Math.abs(b - 50))
              }
            }
        }
      }
      expect(edge).toBeLessThan(50)
    },
  )

  it('passes both poles and wraps back without flipping or drifting', () => {
    const start = { yaw: 35, tilt: 48 }
    const under = turnDeck(start, 0, -0.8)
    expect(under.tilt).toBeLessThan(0)
    const around = turnDeck(under, 360 / 145, 0)
    expect(around).toEqual(under)
    expect(turnDeck(around, 0, 0.8)).toEqual(start)
    expect(turnDeck(start, 0, 360 / 125)).toEqual(start)
    expect(wrapAngle(-179 - 179)).toBe(2)
  })

  it('puts a pointer on the same part at every playable angle', () => {
    for (const yaw of [-170, -46, 0, 35, 135, 180])
      for (const tilt of [12, 32, 90, 128, 164]) {
        const camera = projectDeck({ yaw, tilt }, 'Silver')
        const [left, top] = camera.project(3.52, 0.94, -2.04)
        const [x, z] = camera.unproject(left / 100, top / 100, 0.94)
        expect(x).toBeCloseTo(3.52)
        expect(z).toBeCloseTo(-2.04)
      }
  })
})
