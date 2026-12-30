/*!
 * Конверт с печатью и объёмной открыткой: переделка Sealed Popup Letter (kedhareswer), лицензия MIT
 * по странице компонента https://21st.dev/@kedhareswer/components/sealed-popup-letter
 * Полный текст: app/invite/THIRD-PARTY.md. Что изменено: вместо подписки на рассылку приглашение на свадьбу,
 * наши бумага, печать и сад из гравюр Редуте, русские подписи, стили в файле (страница запрещает <style>).
 */
import { useCallback, useEffect, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from 'react'
import { Signature, type Outlines } from './Signature'

/** Секунды от нажатия на печать до раскрытой открытки. */
export const END = 4.3
/** Насколько нижняя половина отклонена к зрителю: 0 висит, 90 лежит. */
const FOLD_OPEN = 54
/** Высота половины открытки в долях её ширины. */
const RATIO = 0.68

const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x)
const inOut = (x: number) => {
  x = clamp01(x)
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2
}
const out3 = (x: number) => 1 - Math.pow(1 - clamp01(x), 3)
// бумага встаёт чуть дальше вертикали и садится на место
const spring = (x: number) => {
  x = clamp01(x)
  const c = 1.25
  return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2)
}

/** Все движущиеся части открытия как прогресс 0..1 в момент t. */
function pose(t: number) {
  return {
    crack: out3(t / 0.3),
    flap: inOut((t - 0.15) / 0.6),
    slide: inOut((t - 0.95) / 1.05),
    exit: inOut((t - 1.95) / 0.8),
    tip: inOut((t - 2.4) / 0.65),
    open: inOut((t - 2.9) / 0.62),
    pop: [0, 1, 2].map((i) => Math.min(spring((t - 3.05 - i * 0.09) / 0.6), inOut((t - 2.9) / 0.62))),
    copy: out3((t - 3.4) / 0.55),
  }
}

const fold = (open: number) => 180 - (180 - FOLD_OPEN) * open

/** Ширина открытки: раскрытая целиком должна помещаться в кадр. */
const cardWidth = (cw: number, ch: number) => Math.max(220, Math.min(ch * 0.56, cw * 0.9, 480))

// Рваный край между двумя точками, одинаковый при каждой отрисовке.
function tornEdge(x0: number, y0: number, x1: number, y1: number, n: number, amp: number, seed: number) {
  const points: string[] = []
  let s = seed
  const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647
  const dx = x1 - x0
  const dy = y1 - y0
  const len = Math.hypot(dx, dy) || 1
  for (let i = 1; i < n; i++) {
    const f = i / n
    const j = (rnd() - 0.5) * 2 * amp
    points.push(`${(x0 + dx * f - (dy / len) * j).toFixed(1)}px ${(y0 + dy * f + (dx / len) * j).toFixed(1)}px`)
  }
  return points
}

const LAYERS = [
  { src: 'm1-pop-far.webp', w: 1400, h: 560, s: 0.03, wf: 1.0 },
  { src: 'm1-pop-mid.webp', w: 1400, h: 430, s: 0.13, wf: 0.98 },
  { src: 'm1-pop-near.webp', w: 1500, h: 300, s: 0.25, wf: 0.98 },
]

export type LetterProps = {
  /** Папка с картинками. */
  assets: string
  names: Outlines
  date: string
  time: string
  place: string
  onStart: () => void
  onOpened: () => void
}

export function SealedLetter({ assets, names, date, time, place, onStart, onOpened }: LetterProps) {
  const rootRef = useRef<HTMLDivElement>(null)
  const worldRef = useRef<HTMLDivElement>(null)
  const envRef = useRef<HTMLDivElement>(null)
  const flapRef = useRef<HTMLDivElement>(null)
  const sealLoRef = useRef<HTMLDivElement>(null)
  const cardRef = useRef<HTMLDivElement>(null)
  const lidRef = useRef<HTMLDivElement>(null)
  const shadowRef = useRef<HTMLDivElement>(null)
  const shadowCardRef = useRef<HTMLDivElement>(null)
  const shadowLidRef = useRef<HTMLDivElement>(null)
  const copyRef = useRef<HTMLDivElement>(null)
  const layerRefs = useRef<(HTMLDivElement | null)[]>([])

  const [size, setSize] = useState({ cw: 0, ch: 0 })
  const [opened, setOpened] = useState(false)
  const [written, setWritten] = useState(false)
  const done = useRef(onOpened)
  done.current = onOpened

  // всё, что читает кадр, живёт здесь и не перерисовывает дерево
  const live = useRef({
    t: 0, dir: 0, rate: 1, dirty: true,
    yaw: 0, pitch: 0, yawT: 0, pitchT: 0, hx: 0, hy: 0,
    drag: null as null | { id: number; x: number; y: number },
    size: { cw: 0, ch: 0 },
    written: false, reported: false,
  })

  useEffect(() => {
    const el = rootRef.current
    if (!el) return
    const measure = () => {
      const next = { cw: el.clientWidth, ch: el.clientHeight }
      live.current.size = next
      live.current.dirty = true
      setSize((prev) => (prev.cw === next.cw && prev.ch === next.ch ? prev : next))
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    // браузер может прокрутить обрезанный блок к кнопке в фокусе: внутри прокручивать нечего
    const pin = (e: Event) => {
      const t = e.target as HTMLElement
      if (t.scrollTop || t.scrollLeft) {
        t.scrollTop = 0
        t.scrollLeft = 0
      }
    }
    el.addEventListener('scroll', pin, true)
    return () => {
      ro.disconnect()
      el.removeEventListener('scroll', pin, true)
    }
  }, [])

  const W = cardWidth(size.cw || 390, size.ch || 760)
  const h = W * RATIO
  const EW = W * 1.08
  const EH = h + W * 0.1

  useEffect(() => {
    let raf = 0
    let last = performance.now()
    const L = live.current

    const draw = () => {
      const { cw, ch } = L.size
      if (!cw || !ch) return
      const W = cardWidth(cw, ch)
      const h = W * RATIO
      const EH = h + W * 0.1
      const p = pose(L.t)
      const phi = fold(p.open)
      const rad = (FOLD_OPEN * Math.PI) / 180
      const oy = -Math.min(26, ch * 0.035)

      const world = worldRef.current
      if (world) {
        const pitch = L.pitch - 4
        world.style.transform = `translate3d(0,${oy.toFixed(2)}px,0) rotateX(${pitch.toFixed(3)}deg) rotateY(${L.yaw.toFixed(3)}deg)`
      }

      // конверт чуть опускается под открыткой и уезжает вниз (пока ждёт, его покачивает CSS)
      const envY0 = h * 0.12
      const envY = envY0 + p.slide * W * 0.3 + p.exit * (ch * 0.5 + W * 0.9)
      const env = envRef.current
      if (env) {
        env.style.transform = `translate3d(0,${envY.toFixed(2)}px,0)`
        env.style.setProperty('--spl-env-o', (1 - clamp01((p.exit - 0.45) / 0.5)).toFixed(3))
      }
      if (flapRef.current) {
        flapRef.current.style.transform = `translate3d(0,${(-EH / 2).toFixed(2)}px,${(4 - 6 * p.flap).toFixed(2)}px) rotateX(${(178 * p.flap).toFixed(2)}deg)`
      }
      if (sealLoRef.current) {
        sealLoRef.current.style.transform = `translate3d(0,${(p.crack * W * 0.012).toFixed(2)}px,4.6px) rotate(${(p.crack * 5).toFixed(2)}deg)`
      }

      // открытка висит на сгибе в кармане, выезжает вверх, встаёт по центру и раскрывается
      const cardPre = envY0 + p.slide * W * 0.3 - EH / 2 + W * 0.04 - p.slide * h * 0.97
      const mid = -h * 0.5
      const settled = h * 0.5 - h * Math.cos(rad) * 0.5 + h * 0.02
      const cardY = cardPre + (mid - cardPre) * p.exit + (settled - mid) * (0.55 * p.tip + 0.45 * p.open)
      const cardT = `translate3d(0,${cardY.toFixed(2)}px,${(p.exit * W * 0.05).toFixed(2)}px) rotateX(${(-FOLD_OPEN * (1 - p.tip)).toFixed(3)}deg)`
      if (cardRef.current) cardRef.current.style.transform = cardT
      const lidT = `rotateX(${(FOLD_OPEN - phi).toFixed(3)}deg) translateZ(-1.5px)`
      if (lidRef.current) lidRef.current.style.transform = lidT

      // сад стоит на нижней половине, каждый слой на своей глубине
      LAYERS.forEach((layer, i) => {
        const el = layerRefs.current[i]
        if (!el) return
        const k = p.pop[i]
        const s = layer.s * h
        el.style.transform = `translate3d(0,${(s * Math.cos(rad)).toFixed(2)}px,${(0.6 + i * 0.3 + s * Math.sin(rad)).toFixed(2)}px) rotateX(${(-(1 - k) * (180 - FOLD_OPEN)).toFixed(3)}deg)`
        el.style.opacity = clamp01(k / 0.08).toFixed(3)
      })

      // тень открытки на стене
      const shadow = shadowRef.current
      if (shadow) {
        shadow.style.transform = `translate3d(${(W * 0.06).toFixed(2)}px,${(W * 0.1).toFixed(2)}px,${(-W * 0.2).toFixed(2)}px) scale3d(1,1,0.02)`
        shadow.style.opacity = (0.8 * Math.max(p.exit, 0.55 * p.slide)).toFixed(3)
      }
      if (shadowCardRef.current) shadowCardRef.current.style.transform = cardT
      if (shadowLidRef.current) shadowLidRef.current.style.transform = lidT

      if (copyRef.current) {
        copyRef.current.style.opacity = p.copy.toFixed(3)
        copyRef.current.style.transform = `translateY(${((1 - p.copy) * 8).toFixed(2)}px)`
      }
      rootRef.current?.style.setProperty('--spl-crease', (0.3 * p.open).toFixed(3))
    }

    const tick = () => {
      raf = requestAnimationFrame(tick)
      const now = performance.now()
      const dt = Math.min(0.1, (now - last) / 1000)
      last = now
      // пока ничего не меняется, кадр не пересчитывается: покачивание делает CSS
      const moving =
        L.dirty || L.dir !== 0 || L.drag !== null ||
        Math.abs(L.yawT + L.hx * 5 - L.yaw) > 0.02 || Math.abs(L.pitchT - L.hy * 4 - L.pitch) > 0.02
      if (L.dir) {
        L.t = Math.min(END, L.t + dt * L.rate)
        if (!L.written && L.t > 3.3) {
          L.written = true
          setWritten(true)
        }
        if (L.t >= END) L.dir = 0
      }
      if (!L.reported && L.t >= END - 0.2) {
        L.reported = true
        done.current()
      }
      const k = (rate: number) => 1 - Math.exp(-rate * dt)
      if (L.drag) {
        L.yaw += (L.yawT - L.yaw) * k(10)
        L.pitch += (L.pitchT - L.pitch) * k(10)
      } else {
        L.yaw += (L.yawT + L.hx * 5 - L.yaw) * k(5)
        L.pitch += (L.pitchT - L.hy * 4 - L.pitch) * k(5)
      }
      if (moving) {
        draw()
        L.dirty = !L.size.cw
      }
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [])

  const play = useCallback(() => {
    if (live.current.dir || live.current.t > 0) return
    live.current.dir = 1
    setOpened(true)
    onStart()
  }, [onStart])

  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    const L = live.current
    if (L.dir && L.t > 0.4) L.rate = 2.4 // нетерпеливое касание ускоряет открытие
    if ((e.target as HTMLElement).closest('button') || e.button !== 0) return
    L.drag = { id: e.pointerId, x: e.clientX, y: e.clientY }
    e.currentTarget.setPointerCapture?.(e.pointerId)
  }
  const onPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const L = live.current
    if (e.pointerType === 'mouse') {
      L.hx = (e.clientX / window.innerWidth - 0.5) * 2
      L.hy = (e.clientY / window.innerHeight - 0.5) * 2
    }
    if (!L.drag || L.drag.id !== e.pointerId) return
    L.yawT = Math.max(-28, Math.min(28, L.yawT + (e.clientX - L.drag.x) * 0.25))
    L.pitchT = Math.max(-14, Math.min(14, L.pitchT - (e.clientY - L.drag.y) * 0.16))
    L.drag.x = e.clientX
    L.drag.y = e.clientY
  }
  const onPointerUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    const L = live.current
    if (L.drag?.id === e.pointerId) {
      L.drag = null
      L.yawT = 0
      L.pitchT = 0
    }
  }

  const flapPoly = (inset: number) => {
    const tipY = EH * 0.6 - inset
    const points = ['0px 0px', `${EW.toFixed(1)}px 0px`]
    points.push(...tornEdge(EW - inset, inset * 0.3, EW / 2, tipY, 26, W * 0.0025, 7))
    points.push(`${(EW / 2).toFixed(1)}px ${tipY.toFixed(1)}px`)
    points.push(...tornEdge(EW / 2, tipY, inset, inset * 0.3, 26, W * 0.0025, 19))
    return `polygon(${points.join(',')})`
  }
  const pocketPoly = `polygon(0px 0px,${(EW / 2).toFixed(1)}px ${(EH * 0.5).toFixed(1)}px,${EW.toFixed(1)}px 0px,${EW.toFixed(1)}px ${EH.toFixed(1)}px,0px ${EH.toFixed(1)}px)`
  const sealD = W * 0.22
  const sealY = -EH / 2 + EH * 0.56
  const crack = (top: boolean) => {
    const line = [
      `0px ${(sealD * 0.46).toFixed(1)}px`,
      ...tornEdge(0, sealD * 0.46, sealD, sealD * 0.54, 9, sealD * 0.05, 31),
      `${sealD.toFixed(1)}px ${(sealD * 0.54).toFixed(1)}px`,
    ]
    return top
      ? `polygon(0px 0px,${sealD.toFixed(1)}px 0px,${line.slice().reverse().join(',')})`
      : `polygon(${line.join(',')},${sealD.toFixed(1)}px ${sealD.toFixed(1)}px,0px ${sealD.toFixed(1)}px)`
  }

  const img = (file: string) => assets + file
  const sheet = (bleed: 'top' | 'bottom') => (
    <img className="spl-sheet" src={img('m1-card.webp')} alt="" draggable={false} style={{ width: W, height: h * 1.1, top: bleed === 'top' ? -h * 0.1 : 0 }} />
  )
  const paper = <img className="spl-fill" src={img('m1-paper-rose.webp')} alt="" draggable={false} />
  const liner = <img className="spl-fill" src={img('m1-inner.webp')} alt="" draggable={false} />
  const seal = <img src={img('m1-seal.webp')} alt="" draggable={false} style={{ width: sealD, height: sealD }} />
  const faceEnv = { opacity: 'var(--spl-env-o)' } as unknown as CSSProperties
  const vars = { '--spl-u': `${(W / 100).toFixed(3)}px`, '--spl-blur': `${Math.round(W * 0.04)}px` } as CSSProperties

  return (
    <div ref={rootRef} className={`spl-root${opened ? ' is-open' : ''}`} style={vars}>
      <div
        className="spl-stage"
        style={{ perspective: `${Math.round(W * 4.4)}px` }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
      >
        <div ref={worldRef} className="spl-world">
          <div ref={shadowRef} className="spl-g" aria-hidden="true">
            <div ref={shadowCardRef} className="spl-g">
              <div ref={shadowLidRef} className="spl-g">
                <div className="spl-shadow" style={{ left: -W / 2, top: -h, width: W, height: h }} />
              </div>
              <div className="spl-g" style={{ transform: `rotateX(${FOLD_OPEN}deg)` }}>
                <div className="spl-shadow" style={{ left: -W / 2, top: 0, width: W, height: h }} />
              </div>
            </div>
          </div>

          {/* конверт */}
          <div ref={envRef} className="spl-g">
            <div className="spl-shadow" aria-hidden="true" style={{ ...faceEnv, left: -EW / 2 + W * 0.05, top: -EH / 2 + W * 0.06, width: EW, height: EH, transform: `translateZ(${(-W * 0.3).toFixed(1)}px)` }} />
            <div className="spl-face" aria-hidden="true" style={{ ...faceEnv, left: -EW / 2, top: -EH / 2, width: EW, height: EH, transform: 'translateZ(-2px)' }}>
              {liner}
              <div className="spl-shade spl-shade--inside" />
            </div>
            <div className="spl-face" aria-hidden="true" style={{ ...faceEnv, left: -EW / 2, top: -EH / 2, width: EW, height: EH, transform: 'translateZ(3px)', clipPath: pocketPoly }}>
              {paper}
              <div
                className="spl-shade"
                style={{
                  background:
                    `linear-gradient(${Math.round((Math.atan2(EH, EW / 2) * 180) / Math.PI)}deg,transparent 49.6%,rgba(92,40,48,.14) 50%,rgba(255,250,246,.3) 50.6%,transparent 52%),` +
                    `linear-gradient(-${Math.round((Math.atan2(EH, EW / 2) * 180) / Math.PI)}deg,transparent 49.6%,rgba(92,40,48,.14) 50%,rgba(255,250,246,.3) 50.6%,transparent 52%),` +
                    'radial-gradient(90% 70% at 35% 25%,rgba(255,248,240,.3),transparent 70%),linear-gradient(180deg,transparent 60%,rgba(92,40,48,.14))',
                }}
              />
            </div>
            <div ref={flapRef} className="spl-g">
              <div className="spl-face" aria-hidden="true" style={{ ...faceEnv, left: -EW / 2, top: 0, width: EW, height: EH * 0.62 }}>
                <div className="spl-foil" style={{ clipPath: flapPoly(0) }} />
                <div style={{ position: 'absolute', inset: 0, clipPath: flapPoly(W * 0.007) }}>
                  {paper}
                  <div className="spl-shade spl-shade--flap" />
                </div>
                <div style={{ position: 'absolute', left: EW / 2 - sealD / 2, top: EH * 0.56 - sealD / 2, width: sealD, height: sealD, clipPath: crack(true) }}>
                  <div className="spl-wax">{seal}</div>
                </div>
              </div>
              <div className="spl-face" aria-hidden="true" style={{ ...faceEnv, left: -EW / 2, top: 0, width: EW, height: EH * 0.62, transform: 'rotateY(180deg)', clipPath: flapPoly(0) }}>
                {liner}
                <div className="spl-shade spl-shade--lining" />
              </div>
            </div>
            <div ref={sealLoRef} className="spl-g" style={{ left: -sealD / 2, top: sealY - sealD / 2 }}>
              <div className="spl-face" aria-hidden="true" style={{ ...faceEnv, left: 0, top: 0, width: sealD, height: sealD, clipPath: crack(false) }}>
                {seal}
              </div>
            </div>
            <button
              type="button"
              className="spl-seal-btn"
              aria-label="Сломать печать и открыть письмо"
              disabled={opened}
              onClick={play}
              style={{ left: -sealD * 0.55, top: sealY - sealD * 0.55, width: sealD * 1.1, height: sealD * 1.1 }}
            />
          </div>

          {/* открытка, начало координат на сгибе */}
          <div ref={cardRef} className="spl-g">
            <div ref={lidRef} className="spl-g">
              {/* внутри верхней половины: небо с приглашением */}
              <div className="spl-face" style={{ left: -W / 2, top: -h, width: W, height: h }}>
                {sheet('bottom')}
                <div className="spl-shade spl-shade--sky" />
                <div ref={copyRef} className="spl-copy" style={{ opacity: 0 }}>
                  <p className="spl-pre">Приглашаем вас на свадьбу</p>
                  <Signature data={names} play={written} className="spl-names" />
                  <p className="spl-date">
                    {date}, в&nbsp;{time}
                  </p>
                  <p className="spl-place">{place}</p>
                </div>
              </div>
              {/* снаружи: обложка открытки, пока она закрыта */}
              <div className="spl-face" aria-hidden="true" style={{ left: -W / 2, top: -h, width: W, height: h, transform: 'rotateX(180deg)' }}>
                {sheet('top')}
                <div className="spl-cover">
                  <Signature data={names} play className="spl-cover-names" />
                  <span>{date}</span>
                </div>
              </div>
            </div>

            {LAYERS.map((layer, i) => {
              const lw = W * layer.wf
              const lh = (lw * layer.h) / layer.w
              return (
                <div
                  key={layer.src}
                  ref={(el) => {
                    layerRefs.current[i] = el
                  }}
                  className="spl-face spl-pop"
                  aria-hidden="true"
                  style={{ left: -lw / 2, top: -lh, width: lw, height: lh, opacity: 0 }}
                >
                  <img src={img(layer.src)} alt="" draggable={false} style={{ width: lw, height: lh }} />
                </div>
              )
            })}

            {/* нижняя половина: лежит к зрителю */}
            <div className="spl-g" style={{ transform: `rotateX(${FOLD_OPEN}deg)` }}>
              <div className="spl-face" style={{ left: -W / 2, top: 0, width: W, height: h }}>
                {sheet('top')}
                <div className="spl-shade spl-shade--floor" />
                <p className="spl-floor">Ждём вас!</p>
              </div>
              <div className="spl-face" aria-hidden="true" style={{ left: -W / 2, top: 0, width: W, height: h, transform: 'rotateX(180deg)' }}>
                {sheet('bottom')}
              </div>
            </div>
          </div>
        </div>
      </div>
      <p className="spl-hint" aria-live="polite">
        {opened ? 'Потяните открытку, чтобы рассмотреть сад' : 'Нажмите на печать'}
      </p>
    </div>
  )
}
