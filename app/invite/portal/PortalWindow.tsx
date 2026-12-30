/*!
 * «Вход через букву»: переделка Sticky Portal Reveal, MIT License, Copyright (c) 2026 ReactHive.
 * https://21st.dev/@reacthive/components/sticky-portal-reveal · полный текст: app/invite/THIRD-PARTY.md
 * Что изменено: русское слово, окно точно по середине штриха буквы, снимок и тексты берутся со страницы,
 * прокрутка считается и там, где листается body (айфон).
 */
import { useEffect, useRef } from 'react'

type Props = {
  /** Секция: по её высоте считается, насколько пролистали. */
  section: HTMLElement
  /** Снимок, который виден в окне буквы. */
  photo: HTMLImageElement
  word: string
  /** Номер буквы с окном, с нуля. Нужна замкнутая, вроде О. */
  letter: number
  before: string
  after: string
}

const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v))
const smooth = (t: number) => t * t * (3 - 2 * t)
const RAYS = 180
const WEIGHT = 700

/**
 * Форма окна: из середины буквы во все стороны идут лучи, каждый находит край просвета и внешний край штриха.
 * Вырез проходит ровно между ними, а буква, нарисованная поверх, подрезает его точно по своему контуру.
 * Всё в долях кегля от начала буквы на базовой линии.
 */
function counterOf(ch: string, family: string) {
  const S = 400
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = S * 2
  const g = canvas.getContext('2d', { willReadFrequently: true })!
  g.font = `${WEIGHT} ${S}px ${family}`
  g.fillText(ch, S * 0.5, S * 1.4)
  const { data } = g.getImageData(0, 0, S * 2, S * 2)
  const ink = (x: number, y: number) => data[(Math.round(y) * S * 2 + Math.round(x)) * 4 + 3] > 127
  let left = S * 2
  let top = S * 2
  let right = 0
  let bottom = 0
  for (let y = 0; y < S * 2; y++)
    for (let x = 0; x < S * 2; x++)
      if (ink(x, y)) {
        left = Math.min(left, x)
        right = Math.max(right, x)
        top = Math.min(top, y)
        bottom = Math.max(bottom, y)
      }
  const cx = (left + right) / 2
  const cy = (top + bottom) / 2
  const inner: number[] = []
  const ring: [number, number][] = []
  for (let i = 0; i < RAYS; i++) {
    const a = (i / RAYS) * Math.PI * 2
    const cos = Math.cos(a)
    const sin = Math.sin(a)
    let r = 0
    while (r < S && !ink(cx + cos * r, cy + sin * r)) r += 0.5
    const edge = r
    while (r < S && ink(cx + cos * r, cy + sin * r)) r += 0.5
    inner.push(edge / S)
    const mid = (edge + r) / 2
    ring.push([(cx + cos * mid - S * 0.5) / S, (cy + sin * mid - S * 1.4) / S])
  }
  return { cx: (cx - S * 0.5) / S, cy: (cy - S * 1.4) / S, ring, inner }
}

type Mark = { font: string; x: number; y: number; cx: number; cy: number; ring: [number, number][]; full: number }

export function PortalWindow({ section, photo, word, letter, before, after }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const beforeRef = useRef<HTMLParagraphElement>(null)
  const afterRef = useRef<HTMLParagraphElement>(null)
  const hintRef = useRef<HTMLParagraphElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current!
    const g = canvas.getContext('2d')!
    const style = getComputedStyle(canvas)
    const family = style.fontFamily
    const ground = style.getPropertyValue('--portal-ground').trim() || '#f5eeda'
    const ink = style.getPropertyValue('--portal-ink').trim() || '#27341f'
    let size = { w: 0, h: 0, dpr: 1 }
    let mark: Mark | null = null
    let shape: ReturnType<typeof counterOf> | null = null
    let p = 0
    let frame = 0
    let running = false
    let visible = false
    let then = 0
    let drawn = ''

    const progress = () => {
      const box = section.getBoundingClientRect()
      return clamp(-box.top / Math.max(1, box.height - size.h))
    }

    const measure = () => {
      const w = canvas.clientWidth
      const h = canvas.clientHeight
      if (!w || !h) return
      const dpr = Math.min(2, window.devicePixelRatio || 1)
      size = { w, h, dpr }
      canvas.width = Math.round(w * dpr)
      canvas.height = Math.round(h * dpr)
      g.font = `${WEIGHT} 100px ${family}`
      const probe = g.measureText(word)
      const fit = Math.min(((w * (w < 640 ? 0.88 : 0.6)) / (probe.actualBoundingBoxLeft + probe.actualBoundingBoxRight)) * 100, h * 0.34)
      const font = `${WEIGHT} ${fit}px ${family}`
      g.font = font
      const whole = g.measureText(word)
      const x = w / 2 - (whole.actualBoundingBoxRight - whole.actualBoundingBoxLeft) / 2
      const y = h / 2 + (whole.actualBoundingBoxAscent - whole.actualBoundingBoxDescent) / 2
      const lx = x + g.measureText(word.slice(0, letter)).width
      shape ??= counterOf(word[letter], family)
      const { inner } = shape
      // во сколько раз вырасти, чтобы все углы экрана оказались внутри просвета
      const full = Math.max(
        ...[[-w, -h], [w, -h], [w, h], [-w, h]].map(([dx, dy]) => {
          const a = (Math.atan2(dy, dx) + Math.PI * 2) % (Math.PI * 2)
          const i = Math.round((a / (Math.PI * 2)) * RAYS) % RAYS
          const near = Math.min(inner[(i + RAYS - 1) % RAYS], inner[i], inner[(i + 1) % RAYS])
          return Math.hypot(dx, dy) / 2 / (near * fit)
        }),
      ) * 1.05
      mark = {
        font,
        x,
        y,
        cx: lx + shape.cx * fit,
        cy: y + shape.cy * fit,
        ring: shape.ring.map(([rx, ry]) => [lx + rx * fit, y + ry * fit]),
        full,
      }
      const gap = fit * 0.12
      beforeRef.current!.style.top = `${y - whole.actualBoundingBoxAscent - gap}px`
      afterRef.current!.style.top = `${y + whole.actualBoundingBoxDescent + gap}px`
      drawn = ''
      p = progress()
      apply()
    }

    const draw = (k: number) => {
      if (!mark) return
      const { w, h, dpr } = size
      const key = `${k.toFixed(5)}|${w}|${h}`
      if (key === drawn) return
      drawn = key
      g.setTransform(1, 0, 0, 1, 0, 0)
      g.clearRect(0, 0, canvas.width, canvas.height)
      if (k >= 1) return
      const s = mark.full ** (k * 0.7 + smooth(k) * 0.3)
      const m = smooth(clamp(k * 1.25))
      const tx = mark.cx + (w / 2 - mark.cx) * m
      const ty = mark.cy + (h / 2 - mark.cy) * m
      g.setTransform(dpr, 0, 0, dpr, 0, 0)
      g.fillStyle = ground
      g.fillRect(0, 0, w, h)
      g.setTransform(dpr * s, 0, 0, dpr * s, dpr * (tx - mark.cx * s), dpr * (ty - mark.cy * s))
      g.globalCompositeOperation = 'destination-out'
      g.beginPath()
      mark.ring.forEach(([rx, ry], i) => (i ? g.lineTo(rx, ry) : g.moveTo(rx, ry)))
      g.closePath()
      g.fill()
      g.globalCompositeOperation = 'source-over'
      g.font = mark.font
      g.fillStyle = ink
      g.fillText(word, mark.x, mark.y)
    }

    function apply() {
      const k = clamp(p / 0.82)
      draw(k)
      // снимок сидит чуть глубже слова: подплывает и отъезжает, пока ныряем
      const e = k * 0.6 + smooth(k) * 0.4
      photo.style.transform = `translate3d(0, ${((1 - e) * size.h * 0.07).toFixed(1)}px, 0) scale(${(1.3 - 0.3 * e).toFixed(4)})`
      const rest = 1 - clamp(p / 0.16)
      beforeRef.current!.style.opacity = rest.toFixed(3)
      beforeRef.current!.style.transform = `translate3d(0, calc(-100% - ${((1 - rest) * 48).toFixed(1)}px), 0)`
      afterRef.current!.style.opacity = rest.toFixed(3)
      afterRef.current!.style.transform = `translate3d(0, ${((1 - rest) * 48).toFixed(1)}px, 0)`
      hintRef.current!.style.opacity = (1 - clamp(p / 0.06)).toFixed(3)
      if (p > 0.84) section.classList.add('is-arrived')
      else if (p < 0.76) section.classList.remove('is-arrived')
    }

    function tick(now: number) {
      const dt = Math.min(0.05, (now - then) / 1000)
      then = now
      const target = progress()
      p = Math.abs(target - p) > 0.5 ? target : p + (target - p) * (1 - Math.exp(-dt * 8))
      if (Math.abs(target - p) < 0.0004) p = target
      apply()
      running = visible && p !== target
      if (running) frame = requestAnimationFrame(tick)
    }

    const wake = () => {
      if (running || !visible || !mark) return
      running = true
      then = performance.now()
      frame = requestAnimationFrame(tick)
    }

    const io = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting
        wake()
      },
      { rootMargin: '25% 0px' },
    )
    io.observe(section)
    // на айфоне листается body: ловим прокрутку откуда угодно
    document.addEventListener('scroll', wake, { capture: true, passive: true })
    const ro = new ResizeObserver(() => measure())
    ro.observe(canvas)
    // пока шрифт не пришёл, буква другая: меряем заново, как только загрузится
    document.fonts.load(`${WEIGHT} 100px ${family}`, word).then(() => {
      shape = null
      measure()
    })
    return () => {
      cancelAnimationFrame(frame)
      document.removeEventListener('scroll', wake, { capture: true })
      io.disconnect()
      ro.disconnect()
    }
  }, [section, photo, word, letter])

  return (
    <>
      <canvas ref={canvasRef} className="portal__canvas" aria-hidden="true" />
      <p ref={beforeRef} className="portal__before">
        {before} <span className="sr-only">{word.toLowerCase()}</span>
      </p>
      <p ref={afterRef} className="portal__after">
        {after}
      </p>
      <p ref={hintRef} className="portal__hint" aria-hidden="true">
        Листайте дальше
      </p>
    </>
  )
}
