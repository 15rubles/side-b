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
import { recording, wireMixer } from './recordAudio'
import { initialSettings } from './hardware'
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
  useLayoutEffect(() => {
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

const finishes = ['Console', 'Walnut', 'Graphite', 'Silver'] as const
export type Finish = (typeof finishes)[number]

function savedFinish(): Finish {
  try {
    const saved = localStorage.getItem('side-b-finish')
    return finishes.find((value) => value === saved) ?? 'Console'
  } catch {
    return 'Console'
  }
}

function PlayerDialog({ product, dismiss }: { product: Product; dismiss: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const audio = useRef<HTMLAudioElement>(null)
  const chooser = useRef<HTMLInputElement>(null)
  const selected = useRef(false)
  const pending = useRef<File | null>(null)
  const key = product.productId + '/' + product.imageUrl
  const [finish, setFinish] = useState(savedFinish)
  const [notice, setNotice] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [settings, setSettings] = useState(initialSettings)
  const fast = !!settings.speed
  const { volume, pitch } = settings
  const setVolume = (volume: number) => setSettings((current) => ({ ...current, volume }))
  const mixer = useRef<ReturnType<typeof wireMixer> | null>(null)
  const [cueing, setCueing] = useState(false)
  const [position, setPosition] = useState(0.08)
  const [running, setRunning] = useState(false)
  const [duration, setDuration] = useState(0)
  const [time, setTime] = useState(0)
  const [error, setError] = useState('')
  const cd = product.categoryId === 2
  const speeds = cd ? ['1×', '2×'] : ['33⅓', '45']
  const baseRpm = cd ? 36 : 100 / 3
  const rate = (fast ? (cd ? 2 : 1.35) : 1) * (1 + pitch * 0.18)
  const { title, artist } = info(product)
  const progress = duration ? time / duration : position

  function moveNeedle(amount: number) {
    if (duration) seek(duration * amount)
    else setPosition(amount)
    setRunning(true)
  }

  useEffect(
    () => () => {
      void mixer.current?.context.close()
    },
    [],
  )
  useLayoutEffect(() => {
    if (!file || typeof AudioContext === 'undefined') return
    const mix = (mixer.current ??= wireMixer(audio.current!))
    mix.bass.gain.setTargetAtTime(settings.bass * 12, mix.context.currentTime, 0.02)
    mix.treble.gain.setTargetAtTime(settings.treble * 12, mix.context.currentTime, 0.02)
    mix.balance.pan.setTargetAtTime(settings.balance, mix.context.currentTime, 0.02)
  }, [file, settings])

  useEffect(() => {
    let active = true
    recording(key)
      .then((saved) => {
        if (active && !selected.current && saved) setFile(saved)
      })
      .catch(() => {
        if (active) setNotice('Files will only play in this session.')
      })
    return () => {
      active = false
    }
  }, [key])

  function chooseFinish(value: Finish) {
    setFinish(value)
    try {
      localStorage.setItem('side-b-finish', value)
    } catch {
      return
    }
  }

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
    if (!file) return
    const src = URL.createObjectURL(file)
    media.src = src
    media.preservesPitch = false
    return () => {
      media.pause()
      media.removeAttribute('src')
      media.load()
      URL.revokeObjectURL(src)
    }
  }, [file])

  useLayoutEffect(() => {
    const media = audio.current!
    media.volume = volume
    media.playbackRate = rate
  }, [volume, rate, file])

  useLayoutEffect(() => {
    const media = audio.current!
    if (!file || !running || motion.dragging || cueing) {
      media.pause()
      return
    }
    let cancelled = false
    void mixer.current?.context.resume()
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
  }, [running, motion.dragging, file, cueing])

  function selectSource(next: File | null) {
    selected.current = true
    pending.current = next
    setNotice('')
    if (!next) recording(key, null).catch(() => setNotice('Could not remove saved audio.'))
    setTime(0)
    setDuration(0)
    setError('')
    setFile(next)
    setRunning(next !== null)
  }

  return (
    <dialog
      ref={dialog}
      className="player-panel"
      data-finish={finish}
      aria-labelledby="player-title"
      onCancel={dismiss}
    >
      <div className="player-inner">
        <audio
          ref={audio}
          preload="metadata"
          onLoadedMetadata={(event) => {
            setDuration(Number.isFinite(event.currentTarget.duration) ? event.currentTarget.duration : 0)
            if (file && file === pending.current) {
              pending.current = null
              recording(key, file).catch(() => setNotice('Audio could not be saved in this browser.'))
            }
          }}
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
          <div className="deck-finishes" role="group" aria-label="Deck finish">
            {finishes.map((value) => (
              <button
                key={value}
                type="button"
                data-swatch={value}
                aria-label={value}
                aria-pressed={finish === value}
                title={value}
                onClick={() => chooseFinish(value)}
              >
                <i aria-hidden="true" />
                <span>{value}</span>
              </button>
            ))}
          </div>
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
            <DeckSurface
              product={product}
              finish={finish}
              running={running}
              progress={progress}
              hasAudio={!!file}
              settings={settings}
              setSettings={setSettings}
              moveNeedle={moveNeedle}
              setCueing={setCueing}
              toggle={toggle}
              {...motion}
            />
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
                  onClick={() => setSettings((current) => ({ ...current, speed: index }))}
                >
                  {speed}
                </button>
              ))}
            </div>
          </div>
          <div className="player-info" data-audio={!!file}>
            <div className="player-album">
              <Cover file={product.imageUrl} />
              <div>
                <h2 id="player-title" title={title}>
                  {title}
                </h2>
                <p>{artist}</p>
              </div>
            </div>
            <div
              className="album-external"
              onClick={() => {
                if (file) setRunning(false)
              }}
            >
              <TrackLink product={product} placement="detail" />
            </div>
            <div className="player-transport">
              <div className="source-line">
                {file ? (
                  <span className="source-title" role="status" title={file.name}>
                    {error || file.name}
                  </span>
                ) : (
                  <button
                    className="spin-only"
                    onClick={toggle}
                    aria-label={running ? 'Stop spinning' : 'Start spinning'}
                  >
                    {running ? (
                      <Pause size={15} fill="currentColor" />
                    ) : (
                      <Play size={15} fill="currentColor" />
                    )}
                    {running ? 'Stop disc' : 'Spin disc'}
                  </button>
                )}
                {file && (
                  <button
                    aria-label="Remove saved audio"
                    title="Remove audio from this browser"
                    onClick={() => selectSource(null)}
                  >
                    <Undo2 size={17} />
                  </button>
                )}
                <button
                  aria-label="Choose local audio"
                  title="Attach a recording to this album in this browser only"
                  onClick={() => chooser.current?.click()}
                >
                  <FileAudio size={17} />
                  <span>{file ? 'Replace' : 'Attach audio'}</span>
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
              {notice && <small role="status">{notice}</small>}
              {file && (
                <>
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
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </dialog>
  )
}
