// Карусель из айфонов. Движение (петля, пружина, бросок, клавиши, кнопки) взято из компонента
// 3d-curved-carousel (Blank by Craftwork). В оригинале карточки рисуются в WebGL как картинки.
// Здесь на месте картинок живые айфоны из HTML, поэтому «линзу» делаем 3D-поворотом:
// чем дальше телефон от центра, тем сильнее он развёрнут к центру, вытянут по высоте и затемнён.
// Экран телефона остаётся обычным HTML: позже на него можно поставить скриншот или iframe макета.

import * as React from "react"
import { ChevronLeft, ChevronRight } from "lucide-react"

import { LivePreview, canPreview } from "@/components/live-preview"
import { IPhoneFrame } from "@/components/ui/iphone-frame"
import { cn } from "@/lib/utils"
import { offsetOf, pad2, REDUCED_MOTION, restFor, springStep, wrap } from "@/lib/motion"

export type PhoneSlide = {
  id: string
  num: number
  title: string
  points: string[]
  badge?: string
  href: string
  screen: React.ReactNode
}

type Props = {
  slides: PhoneSlide[]
  /** Насколько сильно линза гнёт крайние телефоны. 0 даёт плоский ряд. */
  bend?: number
  label?: string
}

/** Высота айфона к ширине (146,6 на 71,6 мм). */
const RATIO = 146.6 / 71.6

/** Просвет между соседними телефонами в долях ширины телефона (0,16 это примерно 45 px при 1440). */
const GAP = 0.16

/** Пришли из макета плавным переходом (assets/js/transit.js): карусель сразу стоит на нём. */
function startIndex(slides: PhoneSlide[]) {
  const num = Number(document.documentElement.dataset.startMaket)
  return Math.max(0, slides.findIndex((s) => s.num === num))
}

export function PhoneCarousel({ slides, bend = 0.55, label = "Варианты дизайна" }: Props) {
  const n = slides.length
  const rootRef = React.useRef<HTMLDivElement>(null)
  const stageRef = React.useRef<HTMLDivElement>(null)
  const itemRefs = React.useRef<(HTMLDivElement | null)[]>([])
  const [start] = React.useState(() => startIndex(slides))
  const [index, setIndex] = React.useState(start)
  const api = React.useRef({ go: (_d: number) => {}, to: (_i: number) => {} })
  // на большом экране средний телефон, постояв, показывает живой макет поверх картинки
  const [onStage, setOnStage] = React.useState(false)
  const [live, setLive] = React.useState(-1)

  React.useEffect(() => {
    const stage = stageRef.current
    if (!stage || !canPreview()) return
    const io = new IntersectionObserver(([entry]) => setOnStage(entry.isIntersecting), { threshold: 0.4 })
    io.observe(stage)
    return () => io.disconnect()
  }, [])

  React.useEffect(() => {
    setLive(-1)
    if (!onStage) return
    const timer = window.setTimeout(() => setLive(index), 900)
    return () => window.clearTimeout(timer)
  }, [index, onStage])

  React.useEffect(() => {
    const stage = stageRef.current
    const root = rootRef.current
    if (!stage || !root || n === 0) return
    const items = itemRefs.current

    let W = 1, H = 1, pw = 200, step = 190
    let pos = start, vel = 0, target = start
    let dragging = false, dragX = 0, dragPos = 0, lastX = 0, lastT = 0, flick = 0, dragDist = 0
    let downSlide = -1
    let raf = 0, last = 0, visible = false, current = start, disposed = false

    const resize = () => {
      W = Math.max(1, stage.clientWidth)
      H = Math.max(1, stage.clientHeight)
      pw = Math.round(Math.min(W < 640 ? W * 0.56 : W * 0.24, (H * 0.8) / RATIO))
      step = pw * (1 + GAP)
      stage.style.setProperty("--pw", pw + "px")
      stage.style.setProperty("--ph", Math.round(pw * RATIO) + "px")
      apply() // телефоны встают на места сразу, ещё до того как блок появится на экране
      kick()
    }

    const apply = () => {
      for (let i = 0; i < n; i++) {
        const el = items[i]
        if (!el) continue
        const d = offsetOf(i, pos, n)
        const a = Math.abs(d)
        const x = d * step
        if (Math.abs(x) > W * 0.5 + pw) {
          el.style.visibility = "hidden"
          continue
        }
        const turn = -Math.max(-2.5, Math.min(2.5, d)) * bend * 36
        const depth = -Math.min(a, 3) * pw * 0.3
        const stretch = 1 + bend * 0.075 * Math.min(a, 2.5) * Math.min(a, 2.5)
        const push = Math.max(-1, Math.min(1, vel * 0.12)) * 0.03
        el.style.visibility = "visible"
        el.style.zIndex = String(100 - Math.round(a * 10))
        el.style.transform =
          "translate3d(" + x.toFixed(1) + "px,0px," + depth.toFixed(1) + "px) " +
          "rotateY(" + turn.toFixed(2) + "deg) scale(1," + (stretch + push * a).toFixed(4) + ")"
        el.style.setProperty("--dim", Math.min(0.42, a * 0.22).toFixed(3))
      }
    }

    const frame = (now: number) => {
      raf = 0
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60
      last = now
      if (!dragging) {
        if (REDUCED_MOTION) {
          pos = target
          vel = 0
        } else [pos, vel] = springStep(pos, vel, target, dt)
      }
      const idx = wrap(Math.round(pos), n)
      if (idx !== current) {
        current = idx
        setIndex(idx)
      }
      apply()
      const settled = !dragging && Math.abs(target - pos) < 0.0005 && Math.abs(vel) < 0.001
      if (settled) {
        pos = target
        vel = 0
        apply()
        last = 0
      } else if (visible) raf = requestAnimationFrame(frame)
    }

    function kick() {
      if (!raf && !disposed && visible) raf = requestAnimationFrame(frame)
    }

    api.current.go = (dir) => {
      target = Math.round(target) + dir
      kick()
    }
    api.current.to = (i) => {
      const base = Math.round(target)
      target = base + Math.round(offsetOf(i, base, n))
      kick()
    }

    const onDown = (e: PointerEvent) => {
      if (e.button !== 0) return
      dragging = true
      dragX = lastX = e.clientX
      lastT = e.timeStamp
      dragPos = pos
      flick = 0
      dragDist = 0
      const hit = (e.target as HTMLElement | null)?.closest<HTMLElement>("[data-slide]")
      downSlide = hit ? Number(hit.dataset.slide) : -1
      stage.setPointerCapture(e.pointerId)
      kick()
    }
    const onMove = (e: PointerEvent) => {
      if (!dragging) return
      const dts = Math.max(1, e.timeStamp - lastT) / 1000
      dragDist = Math.max(dragDist, Math.abs(e.clientX - dragX))
      // пока палец не ушёл вбок, это может быть обычная прокрутка страницы: телефоны не трогаем
      if (dragDist < 6) return
      flick = flick * 0.6 + (-(e.clientX - lastX) / step / dts) * 0.4
      vel = flick
      lastX = e.clientX
      lastT = e.timeStamp
      pos = dragPos - (e.clientX - dragX) / step
      kick()
    }
    const onUp = () => {
      if (!dragging) return
      dragging = false
      if (dragDist < 6 && downSlide >= 0) {
        // обычный тап по боковому телефону: переходим к нему
        pos = Math.round(pos)
        api.current.to(downSlide)
        vel = 0
        return
      }
      target = restFor(pos, flick)
      vel = flick
      kick()
    }
    // Браузер забрал жест себе (палец повёл страницу вверх или вниз): это не тап и не бросок,
    // телефоны возвращаются туда, где были. Иначе прокрутка мимо бокового телефона переключала макет.
    const onCancel = () => {
      if (!dragging) return
      dragging = false
      target = Math.round(dragPos)
      vel = 0
      kick()
    }
    stage.addEventListener("pointerdown", onDown)
    stage.addEventListener("pointermove", onMove)
    stage.addEventListener("pointerup", onUp)
    stage.addEventListener("pointercancel", onCancel)

    // На айфоне косой свайп тащит страницу по своей вертикальной части, и карусель прыгает вверх-вниз:
    // touch-action: pan-y этого не останавливает. По первому заметному движению решаем, куда пошёл палец.
    // Вбок: прокрутку страницы отменяем до конца касания. Вверх или вниз: не вмешиваемся.
    let touchX = 0, touchY = 0
    let axis: "x" | "y" | null = null
    const onTouchStart = (e: TouchEvent) => {
      touchX = e.touches[0].clientX
      touchY = e.touches[0].clientY
      axis = e.touches.length > 1 ? "y" : null // два пальца: это увеличение, не трогаем
    }
    const onTouchMove = (e: TouchEvent) => {
      if (!axis) {
        const dx = Math.abs(e.touches[0].clientX - touchX)
        const dy = Math.abs(e.touches[0].clientY - touchY)
        if (Math.max(dx, dy) < 3) return
        axis = dx > dy ? "x" : "y"
      }
      if (axis === "x" && e.cancelable) e.preventDefault()
    }
    stage.addEventListener("touchstart", onTouchStart, { passive: true })
    stage.addEventListener("touchmove", onTouchMove, { passive: false })

    const ro = new ResizeObserver(resize)
    ro.observe(stage)
    const io = new IntersectionObserver(
      (entries) => {
        visible = entries[0].isIntersecting
        if (visible) kick()
      },
      { threshold: 0 },
    )
    io.observe(root)
    resize()

    return () => {
      disposed = true
      cancelAnimationFrame(raf)
      ro.disconnect()
      io.disconnect()
      stage.removeEventListener("pointerdown", onDown)
      stage.removeEventListener("pointermove", onMove)
      stage.removeEventListener("pointerup", onUp)
      stage.removeEventListener("pointercancel", onCancel)
      stage.removeEventListener("touchstart", onTouchStart)
      stage.removeEventListener("touchmove", onTouchMove)
    }
  }, [n, bend, start])

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowRight") api.current.go(1)
    else if (e.key === "ArrowLeft") api.current.go(-1)
    else return
    e.preventDefault()
  }

  const current = slides[index] ?? slides[0]
  if (!current) return null

  return (
    <div
      ref={rootRef}
      className="pv relative outline-none focus-visible:outline-2 focus-visible:outline-offset-8 focus-visible:outline-[var(--dark)]"
      tabIndex={0}
      role="region"
      aria-roledescription="карусель"
      aria-label={label}
      onKeyDown={onKeyDown}
    >
      {/* Сцена на всю ширину окна. Перспектива даёт глубину, а touch-action оставляет вертикальную прокрутку странице. */}
      <div
        ref={stageRef}
        className="relative h-[clamp(500px,56vw,700px)] w-screen cursor-grab touch-pan-y select-none overflow-x-clip [margin-left:calc(50%-50vw)] [perspective:1500px] active:cursor-grabbing"
      >
        {slides.map((s, i) => (
          <div
            key={s.id}
            ref={(el) => {
              itemRefs.current[i] = el
            }}
            data-slide={i}
            role="group"
            aria-roledescription="слайд"
            aria-label={`Макет ${s.num}, ${i + 1} из ${n}`}
            className="invisible absolute top-[calc(50%-var(--ph,400px)/2)] left-[calc(50%-var(--pw,200px)/2)] w-[var(--pw,200px)] will-change-transform"
          >
            <IPhoneFrame className="w-full">
              {s.screen}
              {live === i ? <LivePreview src={s.href + "?preview=1"} /> : null}
              <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-black [opacity:var(--dim,0)]" />
            </IPhoneFrame>
          </div>
        ))}
      </div>

      <p className="sr-only" aria-live="polite">
        Макет {current.num}: {current.title}
      </p>

      {/* Кнопки и счётчик */}
      <div className="mt-2 flex items-center justify-center gap-5">
        <ArrowButton label="Предыдущий макет" onClick={() => api.current.go(-1)}>
          <ChevronLeft className="size-5" strokeWidth={1.6} />
        </ArrowButton>
        <div className="flex min-w-36 flex-col items-center gap-2">
          <span className="text-xs tracking-[.18em] text-[var(--ink)] tabular-nums">
            {pad2(index + 1)} <i className="opacity-45 not-italic">/ {pad2(n)}</i>
          </span>
          <span aria-hidden="true" className="h-0.5 w-32 overflow-hidden rounded-full bg-[var(--line)]">
            <span
              className="block h-full w-full origin-left bg-[var(--dark)] transition-transform duration-700 ease-[cubic-bezier(.2,.9,.1,1)]"
              style={{ transform: "scaleX(" + (index + 1) / n + ")" }}
            />
          </span>
        </div>
        <ArrowButton label="Следующий макет" onClick={() => api.current.go(1)}>
          <ChevronRight className="size-5" strokeWidth={1.6} />
        </ArrowButton>
      </div>

      {/* Описание выбранного макета. Все описания лежат в одной ячейке сетки, поэтому высота блока не прыгает. */}
      <div className="variant-info mx-auto mt-10 grid max-w-2xl justify-items-center">
        {slides.map((s, i) => {
          const active = i === index
          return (
            <div
              key={s.id}
              id={s.id}
              aria-hidden={!active}
              inert={!active}
              className={cn(
                "col-start-1 row-start-1 grid w-full justify-items-center text-center transition-[opacity,transform,visibility] duration-500 ease-[cubic-bezier(.2,.7,.2,1)]",
                active ? "visible translate-y-0 opacity-100" : "pointer-events-none invisible translate-y-2 opacity-0",
              )}
            >
              <p className="card__num script">макет {s.num}</p>
              <h3 className="card__title caps">{s.title}</h3>
              {s.badge ? (
                <span className="mb-4 inline-block rounded-full border border-[var(--accent-deep)] bg-[var(--accent)] px-4 py-1.5 text-[.6875rem] leading-tight font-semibold tracking-[.03em]">
                  {s.badge}
                </span>
              ) : null}
              <ul className="card__list w-full text-left">
                {s.points.map((p, k) => (
                  <li key={k}>{p}</li>
                ))}
              </ul>
              <div className="card__actions justify-center">
                <a className="btn btn--sm btn--ghost" href={s.href}>
                  Посмотреть
                </a>
                <button className="btn btn--sm" type="button" data-order-maket={s.num}>
                  Заказать
                </button>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

function ArrowButton({ label, onClick, children }: { label: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className="grid size-11 cursor-pointer place-items-center rounded-full border border-[var(--line)] bg-white/70 text-[var(--dark)] transition duration-300 hover:bg-[var(--dark)] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-[var(--dark)] active:scale-95"
    >
      {children}
    </button>
  )
}
