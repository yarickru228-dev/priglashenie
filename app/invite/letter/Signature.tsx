/*!
 * Имена «от руки»: приём из Signature (Componentry), https://github.com/harshjdhv/componentry
 * MIT License, Copyright (c) 2026 Harsh Jadhav. Полный текст: app/invite/THIRD-PARTY.md
 */
import { useId, type CSSProperties } from 'react'

export type Outlines = { text: string; box: number[]; glyphs: string[] }

// Обводка каждой буквы рисуется по очереди; под широкой обводкой-маской проступает заливка.
// Контуры посчитаны заранее (app/tools/glyphs.py), шрифт в браузере не разбирается.
export function Signature({ data, play, className = '' }: { data: Outlines; play: boolean; className?: string }) {
  const mask = 'sign-' + useId().replace(/:/g, '')
  const [x, y, w, h] = data.box
  const pad = 12
  const view = [x - pad, y - pad, w + pad * 2, h + pad * 2].join(' ')
  const order = (i: number) => ({ '--i': i }) as CSSProperties
  return (
    <svg className={`sign ${play ? 'is-on' : ''} ${className}`} viewBox={view} role="img" aria-label={data.text}>
      <defs>
        <mask id={mask} maskUnits="userSpaceOnUse" x={x - pad} y={y - pad} width={w + pad * 2} height={h + pad * 2}>
          {data.glyphs.map((d, i) => (
            <path key={i} d={d} pathLength={1} className="sign__brush" style={order(i)} />
          ))}
        </mask>
      </defs>
      {data.glyphs.map((d, i) => (
        <path key={i} d={d} pathLength={1} className="sign__pen" style={order(i)} />
      ))}
      <g mask={`url(#${mask})`}>
        {data.glyphs.map((d, i) => (
          <path key={i} d={d} className="sign__ink" />
        ))}
      </g>
    </svg>
  )
}
