// Чернильные эффекты первого экрана из компонента «Elias»: фильтры для «лупы», заставка и курсор.

import * as React from "react"
import { animate, m, useMotionValue, useSpring, useTransform } from "motion/react"

import { EASE } from "./timing"

/*
 * hx-duotone переводит картинку в два тона (чернила и бронза на цвете страницы),
 * hx-outline оставляет от буквы только полоску в 2 px внутри контура.
 */
export function InkFilters() {
  return (
    <svg width="0" height="0" aria-hidden="true" focusable="false" className="hx-filters">
      <filter id="hx-duotone" colorInterpolationFilters="sRGB">
        <feColorMatrix
          type="matrix"
          values="0.2126 0.7152 0.0722 0 0  0.2126 0.7152 0.0722 0 0  0.2126 0.7152 0.0722 0 0  0 0 0 1 0"
        />
        <feComponentTransfer>
          <feFuncR type="table" tableValues="0.20 0.20 0.20 0.20 0.26 0.42 0.62 0.83 0.996" />
          <feFuncG type="table" tableValues="0.20 0.20 0.20 0.20 0.23 0.32 0.45 0.70 0.992" />
          <feFuncB type="table" tableValues="0.20 0.20 0.20 0.20 0.21 0.24 0.31 0.57 0.988" />
        </feComponentTransfer>
      </filter>
      <filter id="hx-outline">
        <feMorphology in="SourceAlpha" operator="erode" radius="2" result="inside" />
        <feComposite in="SourceGraphic" in2="inside" operator="out" />
      </filter>
    </svg>
  )
}

/* ---------- заставка ---------- */

// медленно, быстро, медленно: для движений через весь экран
const SWEEP = [0.76, 0, 0.24, 1] as const
const SPLASH = { drawAt: 0.1, drawDuration: 0.75, floodAt: 0.7, floodDuration: 0.65, openAt: 1.4, openDuration: 0.85, fontTimeout: 1.2 }
const FLOOD = { from: 70, to: 760 }

type SplashProps = { first: string; last: string; label: string; onOpen: () => void }

/**
 * Страница чернил: слово рисуется контуром, круг света проносится и заливает буквы,
 * потом из центра открывается окно на первый экран. Любая клавиша или нажатие пропускают заставку.
 */
export function InkSplash({ first, last, label, onOpen }: SplashProps) {
  const [tracing, setTracing] = React.useState(false)
  const [done, setDone] = React.useState(false)
  const opened = React.useRef(false)
  const wipeId = React.useId()
  const floodId = React.useId()
  const hole = useMotionValue(0)
  const rootRef = React.useRef<HTMLDivElement>(null)
  // окно из центра: прямоугольник заставки с круглой дырой. Обрезка заметно дешевле маски.
  const clipPath = useTransform(hole, (r) => {
    const el = rootRef.current
    if (!el || r <= 0) return "none"
    const w = el.offsetWidth
    const h = el.offsetHeight
    return `path(evenodd, "M0 0H${w}V${h}H0Z M${w / 2 - r} ${h / 2}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z")`
  })

  const open = React.useCallback(() => {
    if (opened.current) return
    opened.current = true
    onOpen()
    const radius = Math.hypot(window.innerWidth, window.innerHeight) / 2 + 24
    animate(hole, radius, { duration: SPLASH.openDuration, ease: SWEEP }).then(() => setDone(true))
  }, [hole, onOpen])

  // ждём шрифт, чтобы контур повторял настоящие буквы, но не дольше fontTimeout
  React.useEffect(() => {
    let active = true
    const timeout = new Promise((resolve) => window.setTimeout(resolve, SPLASH.fontTimeout * 1000))
    Promise.race([document.fonts.ready, timeout]).then(() => {
      if (active) setTracing(true)
    })
    return () => {
      active = false
    }
  }, [])

  React.useEffect(() => {
    if (!tracing) return
    const timer = window.setTimeout(open, SPLASH.openAt * 1000)
    return () => window.clearTimeout(timer)
  }, [tracing, open])

  // пока заставка закрывает страницу, она не прокручивается
  React.useEffect(() => {
    if (done) return
    // в пробном режиме (boot.js) прокручивается body, поэтому запираем и его
    const inner = document.documentElement.classList.contains("scroll-inner")
    const locked = (inner ? [document.documentElement, document.body] : [document.documentElement]).map((el) => ({ el, previous: el.style.overflow }))
    for (const { el } of locked) el.style.overflow = "hidden"
    window.addEventListener("keydown", open)
    return () => {
      for (const { el, previous } of locked) el.style.overflow = previous
      window.removeEventListener("keydown", open)
    }
  }, [done, open])

  if (done) return null

  const words = (
    <>
      <text x={500} y={265} fontSize={300} className="hx-splash__first">
        {first}
      </text>
      <text x={500} y={492} fontSize={236} className="hx-splash__last">
        {last}
      </text>
    </>
  )

  return (
    <m.div ref={rootRef} aria-hidden="true" className="hx-splash" style={{ clipPath }} onPointerDown={open}>
      <m.p
        className="hx-splash__label"
        initial={{ opacity: 0 }}
        animate={tracing ? { opacity: 1 } : undefined}
        transition={{ delay: 0.2, duration: 0.8 }}
      >
        {label}
      </m.p>
      <svg viewBox="0 30 1000 510" className="hx-splash__name">
        <defs>
          <clipPath id={wipeId}>
            {/* перо: шторка слева направо, за ней остаются контуры */}
            <m.rect
              x={0}
              y={0}
              width={1000}
              height={560}
              style={{ originX: 0 }}
              initial={{ scaleX: 0 }}
              animate={tracing ? { scaleX: 1 } : undefined}
              transition={{ delay: SPLASH.drawAt, duration: SPLASH.drawDuration, ease: EASE }}
            />
          </clipPath>
          <clipPath id={floodId}>
            {/* свет: въезжает слева и растёт, пока не зальёт все буквы */}
            <m.circle
              cx={0}
              cy={270}
              r={FLOOD.from}
              initial={{ x: -260, scale: 1 }}
              animate={tracing ? { x: 500, scale: FLOOD.to / FLOOD.from } : undefined}
              transition={{ delay: SPLASH.floodAt, duration: SPLASH.floodDuration, ease: SWEEP }}
            />
          </clipPath>
        </defs>
        <g clipPath={`url(#${wipeId})`} className="hx-splash__outline" textAnchor="middle">
          {words}
        </g>
        <g clipPath={`url(#${floodId})`} textAnchor="middle">
          {words}
        </g>
      </svg>
    </m.div>
  )
}

/* ---------- курсор-капля ---------- */

type Mode = "dot" | "link"

const TRAIL = { stiffness: 420, damping: 34, mass: 0.5 }

function modeFor(target: EventTarget | null): Mode {
  if (!(target instanceof Element)) return "dot"
  if (target.closest("a, button")) return "link"
  return "dot"
}

/** Бронзовая капля с ободком цвета страницы; над ссылкой и кнопкой раскрывается в кольцо. */
export function InkCursor() {
  const [mode, setMode] = React.useState<Mode>("dot")
  const rootRef = React.useRef<HTMLDivElement>(null)
  const modeRef = React.useRef<Mode>("dot")
  const x = useMotionValue(-100)
  const y = useMotionValue(-100)
  const visible = useMotionValue(0)
  const trailX = useSpring(x, TRAIL)
  const trailY = useSpring(y, TRAIL)

  React.useEffect(() => {
    const hero = rootRef.current?.parentElement
    if (!hero) return
    let last: { x: number; y: number } | null = null
    const place = () => {
      if (!last) return
      const rect = hero.getBoundingClientRect()
      x.set(last.x - rect.left)
      y.set(last.y - rect.top)
    }
    const move = (e: PointerEvent) => {
      const next = modeFor(e.target)
      last = { x: e.clientX, y: e.clientY }
      place()
      visible.set(1)
      if (next !== modeRef.current) {
        modeRef.current = next
        setMode(next)
      }
    }
    const leave = () => {
      last = null
      visible.set(0)
    }
    hero.addEventListener("pointermove", move, { passive: true })
    hero.addEventListener("pointerleave", leave)
    // при прокрутке колесом мышь стоит на месте, а блок уезжает: капля остаётся под стрелкой
    document.addEventListener("scroll", place, { passive: true, capture: true })
    return () => {
      hero.removeEventListener("pointermove", move)
      hero.removeEventListener("pointerleave", leave)
      document.removeEventListener("scroll", place, true)
    }
  }, [x, y, visible])

  return (
    <div ref={rootRef} aria-hidden="true" className="hx-cursor">
      <m.div className="hx-cursor__at" style={{ x: trailX, y: trailY, opacity: visible }}>
        <m.div
          className="hx-cursor__ring"
          initial={{ scale: 0.2, opacity: 0 }}
          animate={mode === "link" ? { scale: 1, opacity: 1 } : { scale: 0.2, opacity: 0 }}
          transition={{ duration: 0.35, ease: EASE }}
        />
      </m.div>
      <m.div className="hx-cursor__at" style={{ x, y, opacity: visible }}>
        <m.div
          className="hx-cursor__dot"
          animate={{ scale: mode === "link" ? 0.5 : 1 }}
          transition={{ duration: 0.3, ease: EASE }}
        />
      </m.div>
    </div>
  )
}
