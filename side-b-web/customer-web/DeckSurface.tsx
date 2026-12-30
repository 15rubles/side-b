import { useEffect, useLayoutEffect, useRef, useState, type RefObject, type HTMLAttributes } from 'react'
import { Box, Scan } from 'lucide-react'
import { art, type Product } from '../shared/data'
import { positionControls, defaultView } from './hardware'
import { useHardware, type HardwareProps } from './useHardware'
import './deck-surface.css'

function Pressing({ product }: { product: Product }) {
  return (
    <svg className="paper" viewBox="0 0 200 200" aria-hidden="true">
      <circle cx="100" cy="100" r="99" fill="#e6c790" stroke="#684625" strokeWidth="2" />
      <circle cx="100" cy="100" r="94" fill="none" stroke="#392514" strokeWidth="2.3" />
      <g stroke="#4a321f" strokeWidth="1.2">
        {Array.from({ length: 18 }, (_, i) => (
          <path key={i} transform={'rotate(' + i * 20 + ' 100 100)'} d="M90 91L100 6" />
        ))}
      </g>
      <circle cx="100" cy="100" r="17" fill="#e8ca94" stroke="#522c10" />
      <text
        x="54"
        y="111"
        fontFamily="Georgia"
        fontWeight="bold"
        fontSize="47"
        fill="#221709"
        textAnchor="middle"
      >
        A
      </text>
      <text x="146" y="101" textAnchor="middle" fontSize="9" fontWeight="800" fill="#281b0a">
        SB {product.productId}
      </text>
      {Array.from({ length: 86 }, (_, i) => (
        <circle
          key={i}
          cx={94 + (i % 13)}
          cy={5 + (i % 4)}
          r={0.35 + (i % 9) * 0.17}
          fill="#312314"
          opacity=".66"
          transform={'rotate(' + i * 137 + ' 100 100)'}
        />
      ))}
    </svg>
  )
}

type Props = HardwareProps & {
  product: Product
  hasAudio: boolean
  dragging: boolean
  discRef: RefObject<HTMLDivElement | null>
  discProps: HTMLAttributes<HTMLDivElement>
}

export function DeckSurface(props: Props) {
  const { product, finish, hasAudio, running, dragging, progress, discRef, discProps, settings } = props
  const canvas = useRef<HTMLCanvasElement>(null)
  const [mode, setMode] = useState<'loading' | 'ready' | 'fallback'>('loading')
  const cd = product.categoryId === 2
  const { view, overhead, buttons, stageProps, feedback, switchView } = useHardware(
    props,
    cd,
    mode === 'ready',
  )
  const pose = useRef({ running, progress, view, finish, settings })
  const cover = art(product.imageUrl)
  useLayoutEffect(() => {
    pose.current = { running, progress, view, finish, settings }
    if (mode === 'fallback')
      positionControls(
        canvas.current!.parentElement!,
        overhead ? { yaw: 0, tilt: 90 } : defaultView(finish),
        finish,
        cd,
        1,
        0.19,
        0,
        0,
      )
  }, [running, progress, view, finish, settings, mode, cd, overhead])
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
          model!.draw(t, p.running, p.progress, p.view, p.finish, p.settings)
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
        {...stageProps}
      >
        <div ref={discRef} {...discProps} className="disc-grip">
          <div className="press-label">
            {finish === 'Console' && !cd ? (
              <Pressing product={product} />
            ) : (
              <img src={cover} alt="" draggable={false} />
            )}
          </div>
        </div>
        {mode === 'fallback' && (
          <img
            className="deck-static"
            alt=""
            draggable={false}
            src={
              '/' +
              (finish === 'Silver' ? '' : finish.toLowerCase() + '-') +
              (cd ? 'cd' : 'vinyl') +
              (overhead ? '-top' : '') +
              '.webp'
            }
          />
        )}
        <canvas ref={canvas} aria-hidden="true" />
        <span data-grab="pitch" aria-hidden="true" />
        <span data-grab="needle" aria-hidden="true" />
        {buttons.map((button) => (
          <button key={button['data-part']} type="button" className="deck-part" {...button} />
        ))}
        {feedback && <output className="deck-readout">{feedback}</output>}
      </div>
      {mode !== 'loading' && (
        <button
          className="deck-view"
          aria-label="Overhead view"
          aria-pressed={overhead}
          onClick={switchView}
        >
          {overhead ? <Box size={16} /> : <Scan size={16} />}
          {overhead ? '3D view' : 'Top view'}
        </button>
      )}
      <span className="deck-instruction">
        {hasAudio
          ? 'Drag the disc to seek'
          : mode === 'fallback'
            ? 'Drag to spin by hand'
            : 'Drag the deck or turn a dial'}
      </span>
    </>
  )
}
