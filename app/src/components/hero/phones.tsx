// Прямоугольная карточка с одним айфоном, как карточка книги в компоненте «Elias»:
// на компьютере макеты сменяют друг друга (старый уезжает влево, новый приезжает справа), телефон стоит
// чуть боком и поворачивается за мышью, нажатие листает. На телефоне это неподвижная картинка одного макета:
// так попросил заказчик. Стрелка под карточкой ведёт к вариантам.

import * as React from "react"
import { AnimatePresence, m, useMotionValue, useSpring, useTransform } from "motion/react"
import { ArrowUpRight } from "lucide-react"

import { MaketScreen } from "@/components/maket-screen"
import { IPhoneFrame } from "@/components/ui/iphone-frame"
import { wrap } from "@/lib/motion"

import { DELAYS, reveal, useMediaQuery } from "./timing"

export type Design = { num: number; title: string }

type Props = { designs: Design[]; started: boolean; onScreen: boolean; reduced: boolean }

const TURN = { stiffness: 160, damping: 20, mass: 0.7 }
const REST = { rotateY: -20, rotateX: 5 }
const CYCLE = 3000

export function HeroPhones({ designs, started, onScreen, reduced }: Props) {
  const n = designs.length
  const fine = useMediaQuery("(hover: hover) and (pointer: fine)")
  const touch = useMediaQuery("(hover: none) and (pointer: coarse)")
  const still = useMediaQuery("(max-width: 899px), (max-height: 499px) and (pointer: coarse)")
  const frameRef = React.useRef<HTMLButtonElement>(null)
  const [index, setIndex] = React.useState(0)
  // мышь и клавиатура отдельно: щелчок мышью не должен снимать паузу под курсором
  const [hover, setHover] = React.useState(false)
  const [focus, setFocus] = React.useState(false)
  const held = hover || focus
  // после первой смены телефон просто приезжает сбоку, без входа «со страницы»
  const [cycled, setCycled] = React.useState(false)

  const turn = fine && !reduced
  const pointerX = useMotionValue(0)
  const pointerY = useMotionValue(0)
  const springX = useSpring(pointerX, TURN)
  const springY = useSpring(pointerY, TURN)
  const rotateY = useTransform(springX, (v) => REST.rotateY + v * 16)
  const rotateX = useTransform(springY, (v) => REST.rotateX - v * 7)

  const next = React.useCallback(() => {
    setCycled(true)
    setIndex((i) => wrap(i + 1, n))
  }, [n])

  // листается по кругу; под мышью и в фокусе кадр стоит, на телефоне не листается совсем
  React.useEffect(() => {
    if (!started || reduced || still || !onScreen || held || n < 2) return
    const timer = window.setTimeout(next, CYCLE)
    return () => window.clearTimeout(timer)
  }, [index, started, reduced, still, onScreen, held, n, next])

  // на большом сенсорном экране карточка поворачивается от прокрутки: внизу смотрит в одну сторону, наверху в другую
  React.useEffect(() => {
    const el = frameRef.current
    if (!touch || still || reduced || !el) return
    let frame = 0
    const update = () => {
      frame = 0
      const rect = el.getBoundingClientRect()
      const half = window.innerHeight / 2
      const v = Math.max(-1, Math.min(1, (rect.top + rect.height / 2 - half) / half))
      pointerX.set(v)
      pointerY.set(v * 0.8)
    }
    const onScroll = () => {
      if (!frame) frame = window.requestAnimationFrame(update)
    }
    update()
    window.addEventListener("scroll", onScroll, { passive: true })
    return () => {
      window.removeEventListener("scroll", onScroll)
      window.cancelAnimationFrame(frame)
    }
  }, [touch, still, reduced, n, pointerX, pointerY])

  if (n === 0) return null
  const design = designs[index]
  const opening = {
    initial: reduced ? false : { clipPath: "inset(0% 0% 100% 0%)" },
    animate: started ? { clipPath: "inset(0% 0% 0% 0%)" } : undefined,
    transition: reveal(reduced, DELAYS.phones, 1.05),
  } as const
  const stage = (
    <span aria-hidden="true" className="hx-book__stage">
      <span className="hx-book__shadow" />
      <AnimatePresence initial={false}>
        <m.span
          key={design.num}
          className="hx-book__slot"
          initial={{ transform: "translateX(100%)" }}
          animate={{ transform: "translateX(0%)" }}
          exit={{ transform: "translateX(-100%)" }}
          transition={reduced ? { duration: 0 } : { duration: 0.9, ease: [0.65, 0, 0.35, 1] }}
        >
          <m.span
            className="hx-device"
            style={{ rotateY, rotateX }}
            initial={reduced || cycled ? false : { y: "18%", opacity: 0 }}
            animate={started ? { y: "0%", opacity: 1 } : undefined}
            transition={reveal(reduced, DELAYS.phones + 0.35, 1.1)}
          >
            <IPhoneFrame className="w-full">
              <MaketScreen n={design.num} />
            </IPhoneFrame>
          </m.span>
        </m.span>
      </AnimatePresence>
    </span>
  )

  return (
    <figure className="hx-book pv">
      {still ? (
        <m.div key="still" className="hx-book__frame" role="img" aria-label={`Макет ${design.num} из ${n}, ${design.title}`} {...opening}>
          {stage}
        </m.div>
      ) : (
      <m.button
        key="turning"
        ref={frameRef}
        type="button"
        className="hx-book__frame"
        aria-label={`Макет ${design.num} из ${n}, ${design.title}. Показать следующий`}
        {...opening}
        onClick={next}
        onPointerEnter={(e) => e.pointerType === "mouse" && setHover(true)}
        onPointerMove={(e) => {
          if (!turn) return
          const rect = e.currentTarget.getBoundingClientRect()
          pointerX.set(((e.clientX - rect.left) / rect.width) * 2 - 1)
          pointerY.set(((e.clientY - rect.top) / rect.height) * 2 - 1)
        }}
        onPointerLeave={(e) => {
          setHover(false)
          if (e.pointerType !== "mouse") return
          pointerX.set(0)
          pointerY.set(0)
        }}
        onFocus={(e) => setFocus(e.currentTarget.matches(":focus-visible"))}
        onBlur={() => setFocus(false)}
      >
        {stage}
      </m.button>
      )}

      <m.figcaption
        className="hx-book__caption"
        initial={reduced ? false : { opacity: 0, x: -12 }}
        animate={started ? { opacity: 1, x: 0 } : undefined}
        transition={reveal(reduced, DELAYS.phones + 0.45, 0.8)}
      >
        <m.span
          key={design.num}
          className="hx-book__text"
          initial={reduced || !cycled ? false : { opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <span className="hx-book__label">{design.title}</span>
          <span className="hx-book__count">
            Макет {design.num} <i aria-hidden="true">/</i> {n}
          </span>
        </m.span>
        <a className="hx-book__go" href="#variants" aria-label="Все варианты дизайна">
          <ArrowUpRight aria-hidden="true" strokeWidth={2} />
        </a>
      </m.figcaption>
    </figure>
  )
}
