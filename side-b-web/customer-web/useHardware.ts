import { useRef, useState, type Dispatch, type SetStateAction, type PointerEvent } from 'react'
import { clamp, modes, defaultView, projectDeck, type Part, type Settings, type View } from './hardware'
import { turnDelta } from './useDiscMotion'
import type { Finish } from './Player'

export type HardwareProps = {
  running: boolean
  finish: Finish
  settings: Settings
  setSettings: Dispatch<SetStateAction<Settings>>
  toggle: () => void
  moveNeedle: (amount: number) => void
  setCueing: (value: boolean) => void
  progress: number
}

type Grip = {
  part: Part | 'body'
  id: number
  x: number
  y: number
  centerX: number
  centerY: number
  angle: number | null
  start: number
  drift: number
  moved: boolean
  view: View
  shaft: boolean
}

export function useHardware(props: HardwareProps, cd: boolean, ready: boolean) {
  const { settings, setSettings, running, finish, moveNeedle, toggle, progress, setCueing } = props
  const normalView = defaultView(finish)
  const [angle, setView] = useState<View | null>(null)
  const view = angle ?? normalView
  const [hint, show] = useState<Part | 'body' | null>(null)
  const grip = useRef<Grip | null>(null)
  const previous = useRef(0.48)
  const overhead = view.tilt === 90
  const title = (part: Part) => (part === 'needle' && cd ? 'Pickup' : modes[part])
  function value(part: Part | 'body') {
    if (part === 'needle') return progress
    if (part === 'cue' || part === 'power' || part === 'body') return 0
    return settings[part]
  }
  function change(part: Part, next: number) {
    if (part === 'needle') {
      moveNeedle(clamp(next, 0))
      return
    }
    if (part === 'cue' || part === 'power') return
    const normalized = part === 'speed' ? Number(next >= 0.5) : clamp(next, part === 'volume' ? 0 : -1)
    setSettings((current) => ({ ...current, [part]: normalized }))
  }
  function activate(part: Part) {
    if (part === 'power' || part === 'cue' || part === 'needle') toggle()
    else if (part === 'speed') change(part, 1 - settings.speed)
    else if (part === 'volume') {
      if (settings.volume) previous.current = settings.volume
      change(part, settings.volume ? 0 : previous.current)
    } else if (finish === 'Console' && part !== 'pitch') {
      change(part, settings[part] > 0 ? -0.8 : settings[part] < 0 ? 0 : 0.8)
    } else change(part, 0)
  }
  function display(part: Part | 'body') {
    const n = value(part)
    const signed = (v: number) => (v > 0 ? '+' : '') + v
    switch (part) {
      case 'body':
        return 'Drag to rotate · Double-click to reset'
      case 'volume':
        return 'Volume  ' + Math.round(n * 100) + '%'
      case 'speed':
        return cd ? (n ? '2×' : '1×') : n ? '45 RPM' : '33⅓ RPM'
      case 'pitch':
        return 'Pitch  ' + signed(Math.round(n * 180) / 10) + '%'
      case 'bass':
      case 'treble':
        return title(part) + '  ' + signed(Math.round(n * 120) / 10) + ' dB'
      case 'balance':
        return (
          'Balance  ' +
          (Math.abs(n) < 0.01 ? 'Center' : (n > 0 ? 'R ' : 'L ') + Math.round(Math.abs(n) * 100))
        )
      case 'needle':
        return title(part) + '  ' + Math.round(n * 100) + '%'
      case 'cue':
        return running ? 'Lift arm' : 'Lower arm'
      case 'power':
        return running ? 'Stop' : 'Start'
    }
  }
  function down(e: PointerEvent<HTMLDivElement>) {
    if (grip.current || e.button !== 0 || !e.isPrimary) return
    const target = e.target as HTMLElement
    if (target.closest('.disc-grip')) return
    const part = (target.dataset.part || target.dataset.grab) as Part | undefined
    if (!part && !ready) return
    const rect = target.getBoundingClientRect()
    const centerX = rect.x + rect.width / 2,
      centerY = rect.y + rect.height / 2
    const x = e.clientX - centerX,
      y = e.clientY - centerY
    grip.current = {
      part: part ?? 'body',
      shaft: !!target.dataset.grab,
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      view,
      centerX,
      centerY,
      angle: Math.hypot(x, y) > rect.width * 0.19 ? (Math.atan2(y, x) * 180) / Math.PI : null,
      start: value(part ?? 'body'),
      drift: 0,
      moved: false,
    }
    e.currentTarget.setPointerCapture(e.pointerId)
    show(part ?? 'body')
    if (target.dataset.grab === 'pitch' || (cd && target.dataset.grab === 'needle')) {
      grip.current.moved = true
      move(e)
    }
  }
  function move(e: PointerEvent<HTMLDivElement>) {
    const g = grip.current
    if (!g || g.id !== e.pointerId) return
    const dx = e.clientX - g.x,
      dy = e.clientY - g.y
    if (!g.moved && Math.hypot(dx, dy) < 3) return
    const { part } = g
    if (!g.moved && part === 'needle') setCueing(true)
    g.moved = true
    const b = e.currentTarget.getBoundingClientRect()
    if (part === 'body') {
      setView({
        yaw: g.view.yaw - (dx / b.width) * 270,
        tilt: clamp(g.view.tilt + (dy / b.height) * 100, 18, 89.9),
      })
      return
    }
    if (part === 'pitch' || part === 'needle') {
      const [x, z] = projectDeck(view, finish).unproject(
        (e.clientX - b.left) / b.width,
        (e.clientY - b.top) / b.height,
        part === 'pitch' ? 0.24 : cd ? 0.52 : 0.94,
      )
      if (part === 'pitch') change(part, (1.39 - z) / 1.22)
      else if (cd) change(part, (0.58 - z) / 2.56)
      else if (g.shaft) {
        const [startX, startZ] = projectDeck(view, finish).unproject(
          (g.x - b.left) / b.width,
          (g.y - b.top) / b.height,
          0.94,
        )
        const delta = Math.atan2(startX - 3.52, startZ + 2.04) - Math.atan2(x - 3.52, z + 2.04)
        change(part, g.start + delta / 0.324)
      } else change(part, (3.06 - Math.hypot(x + 1.03, z)) / 1.55)
      return
    }
    if (part === 'power' || part === 'cue') return
    let amount = (dx - dy) / Math.max(80, b.width * 0.22)
    if (g.angle !== null) {
      const angle = (Math.atan2(e.clientY - g.centerY, e.clientX - g.centerX) * 180) / Math.PI
      g.drift += turnDelta(g.angle, angle)
      g.angle = angle
      amount = g.drift / 270
    }
    change(part, g.start + amount * (part === 'volume' ? 1 : part === 'speed' ? 5 : 2))
  }
  function up(e: PointerEvent<HTMLDivElement>, cancelled = false) {
    const g = grip.current
    if (!g || e.pointerId !== g.id) return
    grip.current = null
    if (g.part === 'needle' && g.moved) setCueing(false)
    if (!cancelled && g.part !== 'body' && (!g.moved || g.part === 'power' || g.part === 'cue'))
      activate(g.part)
    show(null)
  }
  const stageProps = {
    onPointerDown: down,
    onPointerMove: move,
    onPointerUp: (e: PointerEvent<HTMLDivElement>) => up(e),
    onPointerCancel: (e: PointerEvent<HTMLDivElement>) => up(e, true),
    onLostPointerCapture: (e: PointerEvent<HTMLDivElement>) => up(e, true),
    onDoubleClick: (e: React.MouseEvent<HTMLDivElement>) => {
      if (e.target === e.currentTarget) setView(null)
    },
  }
  const buttons = (Object.keys(modes) as Part[])
    .filter((part) => part !== 'cue' || !cd)
    .map((part) => ({
      'data-part': part,
      'aria-label': title(part),
      onPointerEnter: () => {
        if (!grip.current) show(part)
      },
      onPointerLeave: () => {
        if (!grip.current) show(null)
      },
      onFocus: () => show(part),
      onBlur: () => {
        if (!grip.current) show(null)
      },
      onClick: (e: React.MouseEvent) => {
        if (!e.detail) activate(part)
      },
      onKeyDown: (e: React.KeyboardEvent) => {
        const step = ['ArrowUp', 'ArrowRight'].includes(e.key)
          ? 1
          : ['ArrowDown', 'ArrowLeft'].includes(e.key)
            ? -1
            : 0
        if (!step) return
        e.preventDefault()
        change(part, value(part) + step * (part === 'speed' ? 1 : 0.05))
      },
      onWheel: (e: React.WheelEvent) => {
        if (e.deltaY) change(part, value(part) - Math.sign(e.deltaY) * (part === 'speed' ? 1 : 0.04))
      },
    }))
  return {
    stageProps,
    buttons,
    view,
    overhead,
    feedback: hint && display(hint),
    switchView: () => setView(overhead ? null : { yaw: 0, tilt: 90 }),
  }
}
