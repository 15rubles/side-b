import type { Finish } from './Player'

export const modes = {
  power: 'Start / stop',
  speed: 'Speed',
  volume: 'Volume',
  pitch: 'Pitch',
  bass: 'Bass',
  treble: 'Treble',
  balance: 'Balance',
  cue: 'Lift / lower arm',
  needle: 'Tonearm',
}
export type Part = keyof typeof modes
export type Settings = {
  volume: number
  pitch: number
  bass: number
  treble: number
  balance: number
  speed: number
}
export const initialSettings: Settings = {
  volume: 0.48,
  pitch: 0,
  bass: 0,
  treble: 0,
  balance: 0,
  speed: 0,
}
export const clamp = (n: number, lo = -1, hi = 1) => Math.max(lo, Math.min(hi, n))
export const normalView = { yaw: -16, tilt: 39 }
export const consoleView = { yaw: 35, tilt: 48 }
export const defaultView = (finish: Finish) => (finish === 'Console' ? consoleView : normalView)
export type View = typeof normalView
const radians = Math.PI / 180
export const wrapAngle = (angle: number) => (((angle % 360) + 540) % 360) - 180

export function turnDeck(start: View, dx: number, dy: number): View {
  return { yaw: wrapAngle(start.yaw - dx * 145), tilt: wrapAngle(start.tilt + dy * 125) }
}

export function projectDeck(view: View, finish: Finish) {
  const pitch = view.tilt * radians
  const yaw = view.yaw * radians
  const sx = Math.sin(yaw),
    cx = Math.cos(yaw),
    sy = Math.sin(pitch),
    cy = Math.cos(pitch)
  const zoom = finish === 'Console' ? 0.79 : 0.95
  function project(x: number, y: number, z: number) {
    return [
      50 + (100 * zoom * (x * cx - z * sx)) / 12.4,
      50 - (100 * zoom * ((y + 0.175) * cy - (x * sx + z * cx) * sy)) / 12.4,
    ]
  }
  function unproject(left: number, top: number, y: number) {
    const horizontal = ((left - 0.5) * 12.4) / zoom
    const depth = (((top - 0.5) * 12.4) / zoom + (y + 0.175) * cy) / sy
    return [horizontal * cx + depth * sx, depth * cx - horizontal * sx]
  }
  return { pitch, yaw, zoom, project, unproject }
}

export function positionControls(
  stage: HTMLElement,
  view: View,
  finish: Finish,
  cd: boolean,
  arm: number,
  progress: number,
  pitch: number,
  drop: number,
) {
  const camera = projectDeck(view, finish)
  const { project, zoom } = camera
  const disc = stage.querySelector<HTMLElement>('.disc-grip')!
  const elevation = Math.sin(camera.pitch)
  stage.dataset.playable = String(elevation > 0.16)
  disc.hidden = elevation <= 0
  const radius = cd ? 2.99 : 3.32
  const [left, top] = project(-1.03, 0.5 + drop, 0)
  Object.assign(disc.style, {
    left: left + '%',
    top: top + '%',
    width: ((radius * zoom) / 6.2) * 100 + '%',
    height: ((radius * zoom * Math.max(0, elevation)) / 6.2) * 100 + '%',
  })
  disc.style.setProperty('--label-size', ((cd ? 1.32 : 1.08) / radius) * 100 + '%')
  disc.style.setProperty('--tilt', String(Math.max(0, elevation)))
  disc.style.setProperty('--yaw', camera.yaw + 'rad')
  const angle = 0.05 - arm * (0.431 + 0.324 * progress)
  const positions: Record<Part, number[]> = {
    speed: [-4.27, 0.23, 2.91, 0.93],
    volume: [3.25, 0.23, 2.93, 1],
    power: [4.27, 0.14, 3.02, 0.74],
    bass: [5.36, 0.33, -1.58, 0.81],
    treble: [5.36, 0.33, -0.58, 0.81],
    balance: [5.36, 0.33, 0.42, 0.81],
    pitch: [4.39, 0.24, 1.39 - pitch * 1.22, 0.63],
    cue: [3.56, 0.74, 0.35, 0.62],
    needle: cd
      ? [3.56, 0.52, 1.06 - arm * (0.48 + progress * 2.56), 1.16]
      : [
          3.52 - 0.67 * Math.cos(angle) + 4.92 * Math.sin(angle),
          0.94,
          -2.04 + 0.67 * Math.sin(angle) + 4.92 * Math.cos(angle),
          0.88,
        ],
  }
  if (finish === 'Console') {
    positions.volume = [5.36, 0.41, -2.92, 1.15]
    positions.speed = [5.36, 0.41, 2.78, 1.15]
    positions.power = [5.36, 0.33, 1.43, 0.82]
  }
  stage.querySelectorAll<HTMLButtonElement>('[data-part]').forEach((button) => {
    const part = button.dataset.part as Part
    const [x, y, z, size] = positions[part]
    const [px, py] = project(x, y, z)
    button.hidden =
      elevation <= 0.16 || (finish !== 'Console' && ['bass', 'treble', 'balance'].includes(part))
    Object.assign(button.style, {
      left: px + '%',
      top: py + '%',
      width: ((size * zoom) / 12.4) * 100 + '%',
    })
  })
  const segments = (name: string, coords: number[][]) => {
    const path = stage.querySelector<HTMLElement>('[data-grab="' + name + '"]')
    if (!path) return
    const [[x, y], [a, b]] = coords
    const dx = a - x,
      dy = b - y
    Object.assign(path.style, {
      left: x + '%',
      top: y + '%',
      width: Math.hypot(dx, dy) + '%',
      transform: 'translateY(-50%) rotate(' + Math.atan2(dy, dx) + 'rad)',
    })
  }
  segments('pitch', [project(4.39, 0.12, 0.15), project(4.39, 0.12, 2.61)])
  if (cd) segments('needle', [project(3.56, 0.3, -1.94), project(3.56, 0.3, 1.19)])
  else
    segments('needle', [
      project(3.52, 1.07, -2.04),
      project(positions.needle[0], 0.94, positions.needle[2]),
    ])
  return camera
}
