import {
  createContext,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type DragEvent,
  type PropsWithChildren,
} from 'react'
import { Disc3, Hand, Pause, Play } from 'lucide-react'
import { useLocation } from 'react-router-dom'
import { info, type Product } from '../shared/data'
import { Cover } from '../shared/store'
import { DeckSurface } from './DeckSurface'
import { useDiscMotion } from './useDiscMotion'
import { TrackLink } from './TrackLink'
import './player.css'

const Player = createContext<{
  load: (product: Product) => void
  hold: (product: Product | null) => void
}>(null!)

const isDisc = (product: Product) => product.categoryId === 1 || product.categoryId === 2
const dragType = 'application/x-side-b-record'

export function useSleeve() {
  const { hold } = useContext(Player)
  return (product: Product) =>
    isDisc(product)
      ? {
          draggable: true,
          title: product.categoryId === 1 ? 'Drag to the turntable' : 'Drag to the CD player',
          onDragStart(event: DragEvent<HTMLElement>) {
            event.dataTransfer.clearData()
            event.dataTransfer.effectAllowed = 'copy'
            event.dataTransfer.setData(dragType, String(product.productId))
            hold(product)
          },
          onDragEnd: () => hold(null),
        }
      : {}
}

export function SpinButton({ product }: { product: Product }) {
  const { load } = useContext(Player)
  if (!isDisc(product)) return null
  const label = 'Spin ' + product.name
  return (
    <button
      type="button"
      className="spin-button"
      aria-label={label}
      aria-haspopup="dialog"
      title={label}
      onClick={() => load(product)}
    >
      <Disc3 size={18} aria-hidden="true" />
      Spin
    </button>
  )
}

export function PlayerProvider({ children }: PropsWithChildren) {
  const [loaded, load] = useState<Product | null>(null)
  const [held, hold] = useState<Product | null>(null)
  const location = useLocation()
  useEffect(() => {
    load(null)
    hold(null)
  }, [location.key])
  return (
    <Player.Provider value={{ load, hold }}>
      {children}
      {held && (
        <div
          className="deck-drop"
          onDragOver={(event) => {
            if (!event.dataTransfer.types.includes(dragType)) return
            event.preventDefault()
            event.dataTransfer.dropEffect = 'copy'
          }}
          onDrop={(event) => {
            event.preventDefault()
            if (event.dataTransfer.getData(dragType) === String(held.productId)) load(held)
            hold(null)
          }}
        >
          <Disc3 size={30} />
          Drop on the {held.categoryId === 1 ? 'turntable' : 'CD player'}
        </div>
      )}
      {loaded && <PlayerDialog product={loaded} dismiss={() => load(null)} />}
    </Player.Provider>
  )
}

function PlayerDialog({ product, dismiss }: { product: Product; dismiss: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [fast, setFast] = useState(false)
  const cd = product.categoryId === 2
  const speeds = cd ? ['1×', '2×'] : ['33⅓', '45']
  const rpm = cd ? (fast ? 72 : 36) : fast ? 45 : 100 / 3
  const { discRef, discProps, running, dragging, toggle } = useDiscMotion(product.productId, rpm)
  const { title, artist } = info(product)

  useLayoutEffect(() => {
    const panel = dialog.current!
    panel.showModal()
    return () => panel.close()
  }, [])

  return (
    <dialog
      ref={dialog}
      className="player-panel"
      aria-labelledby="player-title"
      onCancel={dismiss}
      onClick={(event) => {
        if (event.target === event.currentTarget) dismiss()
      }}
    >
      <div className="player-inner">
        <div className="between player-header">
          <div className="row">
            <img src="/side-b.svg" alt="Side B" width="27" height="27" />
            <span className="eyebrow">{cd ? 'CD player' : 'Turntable'}</span>
          </div>
          <button className="eject-button" onClick={dismiss} aria-label="Eject and close player">
            <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
              <path d="M8 1 1 10h14ZM1 12h14v2H1z" />
            </svg>
            Eject
          </button>
        </div>
        <div className="player-body">
          <div className="player-machine">
            <DeckSurface
              product={product}
              running={running}
              dragging={dragging}
              discRef={discRef}
              discProps={discProps}
            />
          </div>
          <div className="player-info">
            <div className="player-album">
              <Cover file={product.imageUrl} />
              <div>
                <h2 id="player-title">{title}</h2>
                <p>{artist}</p>
              </div>
            </div>
            <div className="between player-controls">
              <button
                className="motor"
                aria-label={running ? 'Pause rotation' : 'Start rotation'}
                onClick={toggle}
              >
                {running ? (
                  <Pause size={18} fill="currentColor" />
                ) : (
                  <Play size={18} fill="currentColor" />
                )}
                {running ? 'Pause' : 'Spin'}
              </button>
              <div
                className="player-speed"
                role="group"
                aria-label={cd ? 'Spin speed' : 'Revolutions per minute'}
              >
                {!cd && <span>RPM</span>}
                {speeds.map((speed, index) => (
                  <button
                    key={speed}
                    aria-pressed={fast === (index === 1)}
                    onClick={() => setFast(index === 1)}
                  >
                    {speed}
                  </button>
                ))}
              </div>
            </div>
            <p className="player-help">
              <Hand size={16} /> Drag the disc to spin it by hand.
            </p>
            <TrackLink product={product} placement="detail" />
          </div>
        </div>
      </div>
    </dialog>
  )
}
