import { useId, type HTMLAttributes, type Ref } from 'react'
import { art, type Product } from '../shared/data'
import './deck-surface.css'

type Props = {
  product: Product
  running: boolean
  dragging: boolean
  discRef: Ref<HTMLDivElement>
  discProps: HTMLAttributes<HTMLDivElement>
}

function Tonearm() {
  const id = useId()
  const chrome = `url(#${id}-chrome)`
  const steel = `url(#${id}-steel)`
  const black = `url(#${id}-black)`
  const shaft = 'M441 127V190C441 216 462 222 461 246S446 276 432 296'
  return (
    <g>
      <defs>
        <linearGradient id={`${id}-chrome`}>
          <stop stopColor="#343430" />
          <stop offset=".13" stopColor="#93918d" />
          <stop offset=".3" stopColor="#fffefa" />
          <stop offset=".46" stopColor="#dedcd8" />
          <stop offset=".65" stopColor="#545350" />
          <stop offset=".84" stopColor="#242424" />
          <stop offset="1" stopColor="#a5a4a1" />
        </linearGradient>
        <linearGradient id={`${id}-steel`} x2=".58" y2="1">
          <stop stopColor="white" />
          <stop offset=".4" stopColor="#cfcec9" />
          <stop offset=".7" stopColor="#686865" />
          <stop offset=".94" stopColor="#242322" />
          <stop offset="1" stopColor="#82817e" />
        </linearGradient>
        <linearGradient id={`${id}-black`}>
          <stop stopColor="#101011" />
          <stop offset=".34" stopColor="#565758" />
          <stop offset=".77" stopColor="#0d0d0e" />
          <stop offset="1" stopColor="#323335" />
        </linearGradient>
      </defs>
      <g transform="translate(441 110)">
        <circle r="54" cy="3" fill="#272521" opacity=".6" />
        <circle r="54" fill={steel} stroke="#75746f" />
        <circle r="48" fill="#18181a" stroke="#111" strokeWidth="4" />
        <circle r="42" stroke="#989898" strokeWidth="5" strokeDasharray="1 4" fill={black} />
        <circle r="34" fill={steel} stroke="#0f0e0e" strokeWidth="3" />
        <circle r="27" fill={black} stroke="#373837" strokeWidth="2" />
        <path d="M26 39l6 9" stroke="#ff5025" strokeWidth="3" />
        <path d="M-37 32l-7 23q-1 5 4 6l9 1 6-24Z" fill={black} />
        <circle cx="-35" cy="52" r="4" fill={steel} />
      </g>
      <g transform="translate(461 246)">
        <circle cy="2" r="14" fill="#292927" />
        <circle r="12" fill={steel} stroke="#a09f98" />
        <rect x="-13" y="-6" width="26" height="13" rx="3" fill={black} />
        <rect x="-13" y="-6" width="5" height="12" rx="2" fill="#222" stroke="#696863" />
        <rect x="8" y="-6" width="5" height="12" rx="2" fill="#222" stroke="#696863" />
      </g>
      <g className="sb-tonearm">
        <rect x="435" y="19" width="12" height="137" rx="4" fill={chrome} />
        <rect x="420" y="26" width="42" height="41" rx="5" fill={black} stroke="#17171a" />
        <rect x="420" y="29" width="42" height="25" rx="2" fill={chrome} />
        <path d="M422 62h39" stroke="#dededd" strokeDasharray="1 4" strokeWidth="6" />
        <path d="M441 58v7" stroke="#fa5027" strokeWidth="2" />
        <path d={shaft} stroke="#282828" strokeWidth="11" fill="none" />
        <path d={shaft} stroke="#8f908d" strokeWidth="9" fill="none" />
        <path d={shaft} stroke="#f8f8f5" strokeWidth="4.5" fill="none" transform="translate(-1.6)" />
        <path d={shaft} stroke="#525252" strokeWidth="2" fill="none" transform="translate(2.4)" />
        <rect x="418" y="100" width="46" height="20" rx="5" fill={chrome} stroke="#282725" />
        <rect x="427" y="86" width="28" height="48" rx="7" fill={black} />
        <circle cx="441" cy="110" r="11" fill={steel} stroke="#111" strokeWidth="2" />
        <circle cx="441" cy="110" r="7" fill={chrome} stroke="#575757" />
        <path d="M437 106l8 8" stroke="#272726" strokeWidth="2" />
        <g transform="translate(432 296) rotate(32)">
          <rect x="-7" y="-12" width="14" height="21" rx="2" fill={black} />
          <rect x="-7" y="-7" width="14" height="4" fill={chrome} />
          <path d="M6 13h22l4-5 3 2-5 8H6Z" fill={steel} stroke="#343431" />
          <rect x="-7" y="24" width="14" height="14" rx="2" fill="#8c2116" />
          <rect x="-7" y="27" width="14" height="9" rx="1" fill="#ff4820" />
          <path d="M-6 4H6l4 8v18h-20V12Z" fill={black} stroke="#191918" />
          <path d="M-6 6H6l2 6v12H-8V12Z" fill="#252523" />
          <circle cx="-5" cy="19" r="2.3" fill={steel} />
          <circle cx="5" cy="19" r="2.3" fill={steel} />
          <path d="M-2 13H2" stroke="#eee" strokeWidth="2" />
        </g>
      </g>
    </g>
  )
}

function OpticalDrive() {
  return (
    <g>
      <rect x="404" y="46" width="74" height="276" rx="12" fill="#fff" opacity=".58" />
      <rect x="404" y="44" width="74" height="276" rx="12" fill="#636361" />
      <rect x="407" y="48" width="68" height="268" rx="10" fill="#1e1f1e" />
      <path d="M412 61h58M412 298h58" stroke="#070808" strokeWidth="7" />
      <g stroke="#505251" strokeWidth="2">
        {Array.from({ length: 25 }, (_, i) => (
          <path key={i} d={`M421 ${81 + i * 8}h40`} />
        ))}
      </g>
      <path d="M426 67v226M456 67v226" stroke="#797875" strokeWidth="5" />
      <path d="M425 67v226M455 67v226" stroke="#ebebe9" strokeWidth="1.75" />
      <g className="sb-pickup">
        <rect x="415" y="237" width="52" height="41" rx="5" fill="#111" />
        <rect x="416" y="235" width="50" height="40" rx="4" fill="#575859" stroke="#898989" />
        <circle cx="441" cy="255" r="16" fill="#161715" stroke="#979893" />
        <circle cx="441" cy="255" r="11" fill="#0c0809" stroke="#555659" strokeWidth="2" />
        <circle className="sb-light" cx="441" cy="255" r="6" />
        <path d="M434 253q3-8 11-4" stroke="#fffc" strokeWidth="2" fill="none" />
      </g>
    </g>
  )
}

export function DeckSurface({ product, running, dragging, discRef, discProps }: Props) {
  const cd = product.categoryId === 2
  return (
    <div className="sb-deck" data-running={running} data-dragging={dragging} data-cd={cd}>
      <div className="sb-platter">
        <div {...discProps} ref={discRef} className={`sb-record ${discProps.className ?? ''}`}>
          <div className="sb-strobe" aria-hidden="true" />
          <div className="sb-drop" aria-hidden="true" key={product.productId}>
            <div className="sb-medium" />
            <div className="sb-rotor">
              <img
                alt=""
                draggable={false}
                src={art(product.imageUrl)}
                onError={(event) => {
                  if (!event.currentTarget.src.endsWith('/side-b.svg'))
                    event.currentTarget.src = '/side-b.svg'
                }}
              />
            </div>
          </div>
          <span className="sb-spindle" aria-hidden="true" />
        </div>
      </div>
      <svg viewBox="0 0 520 400" className="sb-hardware" aria-hidden="true">
        {[
          [16, 16],
          [504, 16],
          [16, 384],
          [504, 384],
        ].map(([x, y]) => (
          <g key={x + '-' + y} transform={`translate(${x} ${y})`}>
            <circle cy="1" r="4" fill="#fff" />
            <circle r="4" fill="#55544e" />
            <circle cy=".3" r="3.3" fill="#aeafa9" />
            <path d="M-1.8-1.8l3.6 3.6m0-3.6-3.6 3.6" stroke="#373734" strokeWidth="1.25" />
          </g>
        ))}
        <g fill="#282826" fontFamily="Arial, sans-serif">
          <text x="31" y="40" fontWeight="900" fontSize="17" letterSpacing="-1">
            SIDE B
          </text>
          <path d="M32 47h35" stroke="#fa5027" strokeWidth="3" />
          <text x="442" y="359" textAnchor="middle" fontWeight="700" fontSize="11" letterSpacing="2">
            {cd ? 'SB • CD' : 'SB • LP'}
          </text>
          <text x="442" y="372" textAnchor="middle" fontSize="7.4" letterSpacing="1">
            {cd ? 'OPTICAL DRIVE' : 'DIRECT DRIVE'}
          </text>
        </g>
        <circle cx="43" cy="354" r="7" fill="#464540" stroke="#fff9" />
        <circle className="sb-light" cx="43" cy="354" r="4.5" />
        {cd ? <OpticalDrive /> : <Tonearm />}
      </svg>
    </div>
  )
}
