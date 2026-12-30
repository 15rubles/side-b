import { useLayoutEffect, useRef, useState, type HTMLAttributes, type PointerEvent } from 'react'

export function advanceDisc(speed: number, rpm: number, seconds: number) {
  const target = rpm * 6
  const rate = target ? 8 : 3.5
  const decay = Math.exp(-rate * seconds)
  return {
    speed: target + (speed - target) * decay,
    degrees: target * seconds + ((speed - target) * (1 - decay)) / rate,
  }
}

export function turnDelta(from: number, to: number) {
  return ((to - from + 540) % 360) - 180
}

function pointerAngle(e: PointerEvent<HTMLDivElement>) {
  const box = e.currentTarget.getBoundingClientRect()
  const x = e.clientX - box.left - box.width / 2
  const y = e.clientY - box.top - box.height / 2
  return Math.hypot(x, y) < box.width * 0.08 ? null : (Math.atan2(y, x) * 180) / Math.PI
}

type Grab = {
  id: number
  x: number
  y: number
  angle: number | null
  time: number
  moved: boolean
}

export function useDiscMotion(productId: number, rpm: number) {
  const discRef = useRef<HTMLDivElement>(null)
  const grab = useRef<Grab | null>(null)
  const rotation = useRef(0)
  const speed = useRef(0)
  const [running, setRunning] = useState(false)
  const [dragging, setDragging] = useState(false)

  function rotate(delta: number) {
    rotation.current = (rotation.current + delta) % 360
    discRef.current?.style.setProperty('--rotation', rotation.current + 'deg')
  }

  function cancelGrab(element = discRef.current) {
    const held = grab.current
    if (!held) return
    grab.current = null
    speed.current = 0
    setDragging(false)
    if (element?.hasPointerCapture(held.id)) element.releasePointerCapture(held.id)
  }

  function toggle() {
    setRunning((wasRunning) => !wasRunning)
  }

  useLayoutEffect(() => {
    const disc = discRef.current
    rotation.current = 0
    speed.current = 0
    rotate(0)
    setRunning(!window.matchMedia('(prefers-reduced-motion: reduce)').matches)
    const onBlur = () => cancelGrab(disc)
    window.addEventListener('blur', onBlur)
    return () => {
      window.removeEventListener('blur', onBlur)
      cancelGrab(disc)
    }
  }, [productId])

  useLayoutEffect(() => {
    if (dragging || (!running && !speed.current)) return
    let last = performance.now()
    let frame = requestAnimationFrame(tick)
    function tick(now: number) {
      const elapsed = Math.min(0.1, Math.max(0, now - last) / 1000)
      last = now
      const next = advanceDisc(speed.current, running ? rpm : 0, elapsed)
      rotate(next.degrees)
      speed.current = next.speed
      if (!running && Math.abs(next.speed) < 0.5) {
        speed.current = 0
        return
      }
      frame = requestAnimationFrame(tick)
    }
    return () => cancelAnimationFrame(frame)
  }, [productId, running, dragging, rpm])

  const discProps: HTMLAttributes<HTMLDivElement> = {
    role: 'button',
    tabIndex: 0,
    'aria-label': 'Spin disc',
    'aria-pressed': running,
    'aria-keyshortcuts': 'Space Enter ArrowLeft ArrowRight',
    onPointerDown(e) {
      if (grab.current || !e.isPrimary || e.button !== 0) return
      e.currentTarget.setPointerCapture(e.pointerId)
      grab.current = {
        id: e.pointerId,
        x: e.clientX,
        y: e.clientY,
        angle: pointerAngle(e),
        time: e.timeStamp,
        moved: false,
      }
      speed.current = 0
      setDragging(true)
    },
    onPointerMove(e) {
      const held = grab.current
      if (!held || held.id !== e.pointerId) return
      if (!held.moved && Math.hypot(e.clientX - held.x, e.clientY - held.y) < 5) return
      held.moved = true
      const angle = pointerAngle(e)
      if (held.angle !== null && angle !== null) {
        const delta = turnDelta(held.angle, angle)
        const velocity = (delta * 1000) / Math.max(8, e.timeStamp - held.time)
        speed.current = Math.max(-1080, Math.min(1080, velocity))
        rotate(delta)
      } else speed.current = 0
      held.angle = angle
      held.time = e.timeStamp
    },
    onPointerUp(e) {
      const held = grab.current
      if (!held || held.id !== e.pointerId) return
      grab.current = null
      setDragging(false)
      if (!held.moved) toggle()
      if (e.timeStamp - held.time > 90) speed.current = 0
    },
    onPointerCancel(e) {
      if (grab.current?.id === e.pointerId) cancelGrab()
    },
    onLostPointerCapture(e) {
      if (grab.current?.id === e.pointerId) cancelGrab()
    },
    onClick(e) {
      if (e.detail === 0) toggle()
    },
    onKeyDown(e) {
      if (grab.current) return
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        e.preventDefault()
        rotate(e.key === 'ArrowLeft' ? -15 : 15)
      } else if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault()
        if (!e.repeat) toggle()
      }
    },
  }

  return { discRef, discProps, running, dragging, toggle }
}
