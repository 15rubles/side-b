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
import { Disc3, FileAudio, RotateCcw, Pause, Play, Volume2, VolumeX, X, Undo2 } from 'lucide-react'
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

function clock(seconds: number) {
  return Math.floor(seconds / 60) + ':' + String(Math.floor(seconds % 60)).padStart(2, '0')
}

function PlayerDialog({ product, dismiss }: { product: Product; dismiss: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const audio = useRef<HTMLAudioElement>(null)
  const chooser = useRef<HTMLInputElement>(null)
  const [file, setFile] = useState<File | null>(null)
  const [fast, setFast] = useState(false)
  const [running, setRunning] = useState(false)
  const [volume, setVolume] = useState(0.48)
  const [duration, setDuration] = useState(0)
  const [time, setTime] = useState(0)
  const [error, setError] = useState('')
  const cd = product.categoryId === 2
  const speeds = cd ? ['1×', '2×'] : ['33⅓', '45']
  const baseRpm = cd ? 36 : 100 / 3
  const rate = fast ? (cd ? 2 : 1.35) : 1
  const { title, artist } = info(product)
  const progress = duration ? time / duration : 0

  function seek(value: number) {
    const media = audio.current
    if (!media || !duration) return
    const next = Math.max(0, Math.min(duration, value))
    media.currentTime = next
    setTime(next)
  }
  function toggle() {
    setError('')
    setRunning((playing) => !playing)
  }
  const motion = useDiscMotion(baseRpm * rate, running, toggle, (degrees) => {
    seek((audio.current?.currentTime || 0) + degrees / (baseRpm * 6))
  })

  useLayoutEffect(() => {
    const panel = dialog.current!
    panel.showModal()
    setRunning(!window.matchMedia('(prefers-reduced-motion: reduce)').matches)
    return () => panel.close()
  }, [])

  useLayoutEffect(() => {
    const media = audio.current!
    const src = file ? URL.createObjectURL(file) : '/night-shift.mp3'
    media.src = src
    media.preservesPitch = false
    return () => {
      media.pause()
      media.removeAttribute('src')
      media.load()
      if (file) URL.revokeObjectURL(src)
    }
  }, [file])

  useLayoutEffect(() => {
    const media = audio.current!
    media.volume = volume
    media.playbackRate = rate
  }, [volume, rate, file])

  useLayoutEffect(() => {
    const media = audio.current!
    if (!running || motion.dragging) {
      media.pause()
      return
    }
    let cancelled = false
    media.play().catch((reason: DOMException) => {
      if (cancelled) return
      setRunning(false)
      setError(
        reason.name === 'NotAllowedError'
          ? 'Press play to start audio.'
          : 'Audio unavailable. Choose another file.',
      )
    })
    return () => {
      cancelled = true
    }
  }, [running, motion.dragging, file])

  function selectSource(next: File | null) {
    setTime(0)
    setDuration(0)
    setError('')
    setFile(next)
    setRunning(true)
  }

  return (
    <dialog ref={dialog} className="player-panel" aria-labelledby="player-title" onCancel={dismiss}>
      <div className="player-inner">
        <audio
          ref={audio}
          preload="metadata"
          onLoadedMetadata={(event) =>
            setDuration(Number.isFinite(event.currentTarget.duration) ? event.currentTarget.duration : 0)
          }
          onTimeUpdate={(event) => setTime(event.currentTarget.currentTime)}
          onEnded={() => setRunning(false)}
          onError={() => {
            if (audio.current?.getAttribute('src')) {
              setRunning(false)
              setError('Audio unavailable. Choose another file.')
            }
          }}
        />
        <div className="player-header">
          <div className="brand">
            <img src="/side-b.svg" alt="" width="30" height="30" />
            SIDE B
          </div>
          <span className="eyebrow">{cd ? 'CD player' : 'Turntable'}</span>
          <button
            className="eject-button"
            onClick={dismiss}
            aria-label="Eject and close player"
            title="Close (Esc)"
          >
            <X size={22} />
          </button>
        </div>
        <div className="player-body">
          <div className="player-machine">
            <DeckSurface product={product} running={running} progress={progress} {...motion} />
            <div
              className="player-speed"
              role="group"
              aria-label={cd ? 'Spin speed' : 'Revolutions per minute'}
            >
              <span>{cd ? 'Speed' : 'RPM'}</span>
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
          <div className="player-info">
            <div className="player-album">
              <Cover file={product.imageUrl} />
              <div>
                <h2 id="player-title" title={title}>
                  {title}
                </h2>
                <p>{artist}</p>
              </div>
            </div>
            <div className="player-transport">
              <div className="source-line">
                <span className="source-title" role="status">
                  {error || file?.name || 'Night Shift · Original demo'}
                </span>
                {file && (
                  <button
                    aria-label="Return to original demo"
                    title="Return to original demo"
                    onClick={() => selectSource(null)}
                  >
                    <Undo2 size={17} />
                  </button>
                )}
                <button
                  aria-label="Choose local audio"
                  title="Play an audio file from this device"
                  onClick={() => chooser.current?.click()}
                >
                  <FileAudio size={17} />
                  <span>Open file</span>
                </button>
                <input
                  hidden
                  type="file"
                  ref={chooser}
                  accept="audio/*"
                  onChange={(event) => {
                    const next = event.currentTarget.files?.[0]
                    if (next) selectSource(next)
                    event.currentTarget.value = ''
                  }}
                />
              </div>
              <input
                type="range"
                className="seek"
                aria-label="Seek"
                min="0"
                max={duration || 1}
                step="0.01"
                value={Math.min(duration, time)}
                disabled={!duration}
                aria-valuetext={clock(time)}
                onChange={(event) => seek(event.currentTarget.valueAsNumber)}
                style={{ backgroundSize: progress * 100 + '% 3px' }}
              />
              <div className="player-time">
                <span>{clock(time)}</span>
                <span>{clock(duration)}</span>
              </div>
              <div className="player-controls">
                <button className="motor" aria-label={running ? 'Pause' : 'Play'} onClick={toggle}>
                  {running ? (
                    <Pause size={22} fill="currentColor" />
                  ) : (
                    <Play size={22} fill="currentColor" />
                  )}
                </button>
                <button
                  aria-label="Restart audio"
                  title="Restart"
                  onClick={() => {
                    seek(0)
                    setRunning(true)
                  }}
                >
                  <RotateCcw size={19} />
                </button>
                <button
                  className="player-mute"
                  aria-label={volume ? 'Mute' : 'Unmute'}
                  onClick={() => setVolume(volume ? 0 : 0.48)}
                >
                  {volume ? <Volume2 size={20} /> : <VolumeX size={20} />}
                </button>
                <input
                  type="range"
                  aria-label="Volume"
                  min="0"
                  max="1"
                  step="0.01"
                  value={volume}
                  onChange={(event) => setVolume(event.currentTarget.valueAsNumber)}
                  style={{ backgroundSize: volume * 100 + '% 3px' }}
                />
              </div>
            </div>
            <div className="album-external" onClick={() => setRunning(false)}>
              <TrackLink product={product} placement="detail" />
            </div>
          </div>
        </div>
      </div>
    </dialog>
  )
}
