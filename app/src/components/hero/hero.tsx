// Первый экран. Сцена из компонента Portfolio Hero «Elias» (21st.dev, @clevision):
// заставка, большое слово за фигурами, «чернильная лупа» и курсор-капля. Вместо писателя здесь пара,
// вместо книг айфоны с макетами, вместо «письма в завтра» письмо от пары.
// Слои сзади вперёд: большое слово, пара, затем заголовок, карточка с айфоном и письмо.

import * as React from "react"
import {
  animate,
  domAnimation,
  LazyMotion,
  m,
  useMotionValue,
  useSpring,
  useTransform,
} from "motion/react"

import { REDUCED_MOTION } from "@/lib/motion"

import { InkCursor, InkFilters, InkSplash } from "./ink"
import { HeroLetter, type Letter } from "./letter"
import { MaskedWord } from "./masked-word"
import { HeroPhones, type Design } from "./phones"
import { DELAYS, EASE, reveal, useMediaQuery } from "./timing"
import "./hero.css"

export type HeroData = {
  words: [string, string]
  title: string
  sub: string
  cta: { label: string; href: string }
  couple: { src: string; alt: string; width: number; height: number }
  letter: Letter
}

const DEPTH_SPRING = { stiffness: 50, damping: 18, mass: 0.9 }
const SPOT_SPRING = { stiffness: 380, damping: 36, mass: 0.6 }
const SPOT_RADIUS = 72
const LIFT = 60 // на касании круг идёт выше пальца, чтобы тот его не закрывал
const UI = ".hx-intro, .hx-book, .hx-pad" // над текстом, телефоном и письмом «лупа» закрывается

export function Hero({ data, designs }: { data: HeroData; designs: Design[] }) {
  const reduced = REDUCED_MOTION
  const fine = useMediaQuery("(hover: hover) and (pointer: fine)")
  const wide = useMediaQuery("(min-width: 1024px) and (min-aspect-ratio: 5/4)")
  const touch = useMediaQuery("(hover: none) and (pointer: coarse)")

  // пришли из приглашения к вариантам или форме: заставку не показываем (класс ставит assets/js/transit.js)
  const [skip] = React.useState(() => document.documentElement.classList.contains("no-splash"))
  const [opened, setOpened] = React.useState(skip)
  const [spotReady, setSpotReady] = React.useState(false)
  const [onScreen, setOnScreen] = React.useState(true)

  const rootRef = React.useRef<HTMLDivElement>(null)
  const canvasRef = React.useRef<HTMLDivElement>(null)
  const artRef = React.useRef<HTMLDivElement>(null)
  const spotOpen = React.useRef(false)
  const swept = React.useRef(false)
  const sweep = React.useRef<{ stop: () => void }[]>([])

  // выход на сцену ждёт заставку; при «меньше движения» заставки нет
  const started = opened || reduced
  const depth = fine && wide && !reduced
  // на телефоне и планшете «лупа» ходит за пальцем, а глубину даёт прокрутка
  const swipe = touch && !reduced
  const spot = (depth || swipe) && spotReady
  const cursor = fine && !reduced

  const pointerX = useMotionValue(0)
  const pointerY = useMotionValue(0)
  const depthX = useSpring(pointerX, DEPTH_SPRING)
  const depthY = useSpring(pointerY, DEPTH_SPRING)
  const firstX = useTransform(depthX, (v) => v * -6)
  const firstY = useTransform(depthY, (v) => v * -2.4)
  const lastX = useTransform(depthX, (v) => v * -9)
  const lastY = useTransform(depthY, (v) => v * -2.7)
  // пара движется только вбок, чтобы нижний край не отрывался от низа блока
  const coupleX = useTransform(depthX, (v) => v * 14)

  // центр и радиус «лупы» отдаются CSS-маскам переменными
  const spotX = useMotionValue(0)
  const spotY = useMotionValue(0)
  const spotR = useMotionValue(0)
  const spotCX = useSpring(spotX, SPOT_SPRING)
  const spotCY = useSpring(spotY, SPOT_SPRING)
  // круг едет к курсору, а его содержимое на столько же в обратную сторону и поэтому стоит на месте
  const lensX = useTransform(spotCX, (v) => v - SPOT_RADIUS)
  const lensY = useTransform(spotCY, (v) => v - SPOT_RADIUS)
  const worldX = useTransform(spotCX, (v) => SPOT_RADIUS - v)
  const worldY = useTransform(spotCY, (v) => SPOT_RADIUS - v)
  // обрезка по радиусу нужна, только пока круг открывается и закрывается
  const lensClip = useTransform(spotR, (r) => (r > SPOT_RADIUS - 0.5 ? "none" : `circle(${r}px at 50% 50%)`))

  React.useEffect(() => {
    if (!started) return
    const timer = window.setTimeout(() => setSpotReady(true), 2100)
    return () => window.clearTimeout(timer)
  }, [started])

  React.useEffect(() => {
    const el = rootRef.current
    if (!el) return
    let visible = true
    const update = () => setOnScreen(visible && !document.hidden)
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      update()
    })
    io.observe(el)
    document.addEventListener("visibilitychange", update)
    return () => {
      io.disconnect()
      document.removeEventListener("visibilitychange", update)
    }
  }, [])

  const open = React.useCallback(() => setOpened(true), [])

  // круг встаёт в точку (x, y); при первом появлении не летит издалека, а раскрывается на месте
  const showSpot = React.useCallback(
    (x: number, y: number) => {
      if (!spotOpen.current) {
        spotOpen.current = true
        if (spotR.get() < 1) {
          spotX.jump(x)
          spotY.jump(y)
          spotCX.jump(x)
          spotCY.jump(y)
        }
        animate(spotR, SPOT_RADIUS, { duration: 0.6, ease: EASE })
      }
      spotX.set(x)
      spotY.set(y)
    },
    [spotR, spotX, spotY, spotCX, spotCY],
  )

  const hideSpot = React.useCallback(() => {
    if (!spotOpen.current) return
    spotOpen.current = false
    animate(spotR, 0, { duration: 0.45, ease: EASE })
  }, [spotR])

  const onPointerMove = (e: React.PointerEvent) => {
    if (!depth) return
    pointerX.set((e.clientX / window.innerWidth) * 2 - 1)
    pointerY.set((e.clientY / window.innerHeight) * 2 - 1)
    if (!spot || !canvasRef.current) return
    const rect = canvasRef.current.getBoundingClientRect()
    if ((e.target as Element).closest(UI)) hideSpot()
    else showSpot(e.clientX - rect.left, e.clientY - rect.top)
  }

  const onPointerLeave = (e: React.PointerEvent) => {
    // на касании браузер «уводит» палец, как только начинается прокрутка: это не уход мыши
    if (e.pointerType !== "mouse") return
    pointerX.set(0)
    pointerY.set(0)
    hideSpot()
  }

  const onTouch = (e: React.TouchEvent) => {
    // в колонке «лупа» лежит в блоке с именем, на широком экране в самом холсте
    const box = (wide ? canvasRef : artRef).current
    if (!swipe || !spot || !box) return
    sweep.current.forEach((a) => a.stop())
    const finger = e.touches[0]
    const rect = box.getBoundingClientRect()
    const y = finger.clientY - rect.top - LIFT
    if ((e.target as Element).closest(UI) || y < -SPOT_RADIUS || y > rect.height) hideSpot()
    else showSpot(finger.clientX - rect.left, y)
  }

  // один раз после выхода на сцену «лупа» сама проходит по имени: так видно, что её можно вести пальцем
  React.useEffect(() => {
    const box = (wide ? canvasRef : artRef).current
    if (!swipe || !spot || swept.current || !box) return
    swept.current = true
    const { width, height } = box.getBoundingClientRect()
    showSpot(width * 0.16, height * 0.2)
    const path = { duration: 2.8, delay: 0.3, ease: [0.45, 0, 0.25, 1] as const }
    sweep.current = [
      animate(spotX, width * 0.84, path),
      animate(spotY, height * 0.82, { ...path, onComplete: hideSpot }),
    ]
  }, [swipe, spot, wide, spotX, spotY, showSpot, hideSpot])

  // на касании слои чуть расходятся по мере прокрутки, как от движения мыши на компьютере
  React.useEffect(() => {
    if (!swipe) return
    let frame = 0
    const update = () => {
      frame = 0
      pointerX.set(Math.min(1, Math.max(window.scrollY, document.body.scrollTop) / (window.innerHeight * 0.8)))
    }
    const onScroll = () => {
      if (!frame) frame = window.requestAnimationFrame(update)
    }
    document.addEventListener("scroll", onScroll, { passive: true, capture: true })
    return () => {
      document.removeEventListener("scroll", onScroll, true)
      window.cancelAnimationFrame(frame)
    }
  }, [swipe, pointerX])

  const [first, last] = data.words
  const rise = (delay: number) => ({
    initial: reduced ? (false as const) : { opacity: 0, y: 22 },
    animate: started ? { opacity: 1, y: 0 } : undefined,
    transition: reveal(reduced, delay),
  })

  return (
    <LazyMotion features={domAnimation}>
      <div ref={rootRef} className={cursor ? "hx hx-has-cursor" : "hx"} onPointerMove={onPointerMove} onPointerLeave={onPointerLeave}>
        <InkFilters />
        {cursor ? <InkCursor /> : null}
        {reduced || skip ? null : <InkSplash first={first} last={last} label="Электронные приглашения на свадьбу" onOpen={open} />}

        <div ref={canvasRef} className="hx-canvas" onTouchStart={onTouch} onTouchMove={onTouch} onTouchEnd={swipe ? hideSpot : undefined} onTouchCancel={swipe ? hideSpot : undefined}>
          <div className="hx-stage">
            <div ref={artRef} className="hx-art">
              <div aria-hidden="true" className="hx-layer hx-layer--name hx-layer--base">
                <m.span className="hx-word hx-word--first" style={{ x: firstX, y: firstY }}>
                  <MaskedWord text={first} delay={DELAYS.first} from="below" started={started} reduced={reduced} />
                </m.span>
                <m.span className="hx-word hx-word--last" style={{ x: lastX, y: lastY }}>
                  <MaskedWord text={last} delay={DELAYS.last} from="above" reverse started={started} reduced={reduced} />
                </m.span>
              </div>

              <div className="hx-layer hx-layer--couple hx-layer--base">
                <m.img
                  src={data.couple.src}
                  alt={data.couple.alt}
                  width={data.couple.width}
                  height={data.couple.height}
                  fetchPriority="high"
                  decoding="async"
                  className="hx-couple"
                  style={{ x: coupleX, originY: 1 }}
                  initial={reduced ? false : { clipPath: "inset(100% 0% 0% 0%)", scale: 1.06 }}
                  animate={started ? { clipPath: "inset(0% 0% 0% 0%)", scale: 1 } : undefined}
                  transition={reveal(reduced, DELAYS.couple, 1.3)}
                />
              </div>

              {spot ? (
                <m.div aria-hidden="true" className="hx-lens" style={{ x: lensX, y: lensY, clipPath: lensClip }}>
                  <m.div className="hx-lens__world" style={{ x: worldX, y: worldY }}>
                    <div className="hx-layer hx-layer--name hx-layer--ink">
                      <m.span className="hx-word hx-word--first" style={{ x: firstX, y: firstY }}>
                        {first}
                      </m.span>
                      <m.span className="hx-word hx-word--last" style={{ x: lastX, y: lastY }}>
                        {last}
                      </m.span>
                    </div>
                    <div className="hx-layer hx-layer--couple hx-layer--ink">
                      <m.img src={data.couple.src} alt="" decoding="async" className="hx-couple" style={{ x: coupleX }} />
                    </div>
                  </m.div>
                </m.div>
              ) : null}
            </div>

            <div className="hx-intro">
              <m.h1 id="hero-title" className="hx-title" {...rise(DELAYS.intro)}>
                {data.title}
              </m.h1>
              <m.p className="hx-sub" {...rise(DELAYS.intro + 0.12)}>
                {data.sub}
              </m.p>
              <m.div {...rise(DELAYS.intro + 0.24)}>
                <a className="btn" href={data.cta.href}>
                  {data.cta.label}
                </a>
              </m.div>
            </div>

            <HeroPhones designs={designs} started={started} onScreen={onScreen} reduced={reduced} />
            <HeroLetter letter={data.letter} started={started} onScreen={onScreen} reduced={reduced} />
          </div>
        </div>
      </div>
    </LazyMotion>
  )
}
