import { useEffect, useLayoutEffect, useRef, useState, type RefObject, type HTMLAttributes } from 'react'
import { Box, Scan } from 'lucide-react'
import { art, type Product } from '../shared/data'
import './deck-surface.css'

type Props = {
  product: Product
  running: boolean
  dragging: boolean
  progress: number
  discRef: RefObject<HTMLDivElement | null>
  discProps: HTMLAttributes<HTMLDivElement>
}

export function DeckSurface({ product, running, dragging, progress, discRef, discProps }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const [overhead, setOverhead] = useState(false)
  const [mode, setMode] = useState<'loading' | 'ready' | 'fallback'>('loading')
  const pose = useRef({ running, progress, overhead })
  const cd = product.categoryId === 2
  const cover = art(product.imageUrl)
  useLayoutEffect(() => {
    pose.current = { running, progress, overhead }
  }, [running, progress, overhead])
  useEffect(() => {
    const el = canvas.current!
    const target = discRef.current!
    let disposed = false
    let id = 0
    let model: ReturnType<typeof import('./deckModel').createDeck>
    function fail() {
      if (disposed) return
      cancelAnimationFrame(id)
      target.style.removeProperty('left')
      target.style.removeProperty('top')
      target.style.removeProperty('width')
      target.style.removeProperty('height')
      target.style.removeProperty('--tilt')
      target.style.removeProperty('--yaw')
      setMode('fallback')
    }
    el.addEventListener('webglcontextlost', fail)
    import('./deckModel')
      .then(({ createDeck }) => {
        if (disposed) return
        model = createDeck(el, target, cd)
        if (!model) {
          fail()
          return
        }
        function frame(t: number) {
          const p = pose.current
          model!.draw(t, p.running, p.progress, p.overhead)
          id = requestAnimationFrame(frame)
        }
        frame(performance.now())
        setMode('ready')
      })
      .catch(fail)
    return () => {
      disposed = true
      cancelAnimationFrame(id)
      el.removeEventListener('webglcontextlost', fail)
      model?.dispose()
    }
  }, [cd, discRef])

  return (
    <>
      <div
        className="deck-stage"
        data-mode={mode}
        data-cd={cd}
        data-dragging={dragging}
        data-top={overhead}
      >
        {mode === 'fallback' && (
          <img
            className="deck-static"
            alt=""
            draggable={false}
            src={'/' + (cd ? 'cd' : 'vinyl') + (overhead ? '-top' : '') + '.webp'}
          />
        )}
        <canvas ref={canvas} aria-hidden="true" />
        <div ref={discRef} {...discProps} className="disc-grip">
          <div className="press-label">
            <img src={cover} alt="" draggable={false} />
          </div>
        </div>
      </div>
      {mode !== 'loading' && (
        <button
          className="deck-view"
          aria-label="Overhead view"
          aria-pressed={overhead}
          onClick={() => setOverhead(!overhead)}
        >
          {overhead ? <Box size={16} /> : <Scan size={16} />}
          {overhead ? '3D view' : 'Top view'}
        </button>
      )}
      <span className="deck-instruction">Drag the disc to seek</span>
    </>
  )
}
