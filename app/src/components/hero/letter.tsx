// «Письмо в завтра» из компонента «Elias», переделанное в письмо от пары: бумага в линейку, пером пишется
// строка за строкой, ставится чернильный штемпель, лист уходит в конверт с сургучом, потом приезжает следующий.
// Под мышью письмо замирает, за пределами экрана ждёт.

import * as React from "react"
import { AnimatePresence, m } from "motion/react"

import { DELAYS, EASE, reveal } from "./timing"

export type Letter = { eyebrow: string; greeting: string; messages: string[]; sign: string }

type Props = { letter: Letter; started: boolean; onScreen: boolean; reduced: boolean }

type Stage = "typing" | "pressing" | "sealing"

// секунды
const TIMING = { arrive: 0.9, perCharacter: 0.055, pause: 0.3, beforeSeal: 1.4, press: 1.3, sealHold: 4.4 }

const today = (month: "short" | "long") => new Date().toLocaleDateString("ru-RU", { day: "numeric", month })

/** Перо вместо мигающей каретки. Обёртка пустая и строчная: внутри слова из-за неё строка не переносится. */
function Pen() {
  return (
    <span className="hx-pen">
      <svg viewBox="0 0 24 68" focusable="false">
        <path className="hx-pen__barrel" d="M6.6 40 7.8 6.5C8 3.6 9.8 2 12 2s4 1.6 4.2 4.5L17.4 40Z" />
        <path className="hx-pen__light" d="M9.6 8v29" />
        <path className="hx-pen__clip" d="M15.8 7.5h2.4v19" />
        <path className="hx-pen__grip" d="M7.2 42h9.6l-.9 8.5H8.1Z" />
        <path className="hx-pen__gold" d="M6.4 39.4h11.2v3H6.4ZM8.1 50.5h7.8L12 66.5Z" />
        <path className="hx-pen__slit" d="M12 55v10.5" />
        <circle className="hx-pen__hole" cx="12" cy="54.6" r="1.1" />
      </svg>
    </span>
  )
}

/** Чернильный штемпель: прижимается, когда письмо дописано. */
function InkStamp({ pressed }: { pressed: boolean }) {
  const ring = React.useId()
  return (
    <svg className={pressed ? "hx-inkstamp is-pressed" : "hx-inkstamp"} viewBox="0 0 100 100" focusable="false">
      <defs>
        <path id={ring} d="M50 50m-36 0a36 36 0 1 1 72 0a36 36 0 1 1-72 0" />
      </defs>
      <circle cx="50" cy="50" r="46" />
      <circle cx="50" cy="50" r="27" />
      <text>
        <textPath href={`#${ring}`} textLength="224">
          с любовью · с любовью ·
        </textPath>
      </text>
      <text className="hx-inkstamp__amp" x="50" y="61" textAnchor="middle">
        &amp;
      </text>
    </svg>
  )
}

/** Конверт с обратной стороны: лист опускается в карман, клапан закрывается, ставятся сургуч и отметка. */
function Envelope({ date, reduced }: { date: string; reduced: boolean }) {
  const timing = (delay: number, duration: number) => (reduced ? { duration: 0 } : { delay, duration, ease: EASE })

  return (
    <span className="hx-envelope">
      <m.span
        className="hx-envelope__letter"
        initial={{ transform: "translateY(-78%)" }}
        animate={{ transform: "translateY(6%)" }}
        transition={timing(0.2, 1.05)}
      />
      <span className="hx-envelope__side hx-envelope__left" />
      <span className="hx-envelope__side hx-envelope__right" />
      <span className="hx-envelope__bottom" />
      <m.span
        className="hx-envelope__flap"
        initial={{ transform: "rotateX(180deg)", opacity: 0 }}
        animate={{ transform: "rotateX(0deg)", opacity: 1 }}
        transition={timing(1.2, 0.95)}
      >
        <span />
      </m.span>
      <m.span
        className="hx-envelope__seal"
        initial={{ transform: "scale(2.2)", opacity: 0 }}
        animate={{ transform: "scale(1)", opacity: 1 }}
        transition={timing(2.25, 0.55)}
      >
        &amp;
      </m.span>
      <m.span
        className="hx-envelope__postmark"
        initial={{ transform: "scale(1.7) rotate(-34deg)", opacity: 0 }}
        animate={{ transform: "scale(1) rotate(-12deg)", opacity: 1 }}
        transition={timing(2.75, 0.55)}
      >
        <span>Отправлено</span>
        <span>{date}</span>
      </m.span>
    </span>
  )
}

export function HeroLetter({ letter, started, onScreen, reduced }: Props) {
  const [index, setIndex] = React.useState(0)
  const [typed, setTyped] = React.useState(0)
  const [stage, setStage] = React.useState<Stage>("typing")
  const [held, setHeld] = React.useState(false)
  // сколько уже отстоял текущий шаг: после паузы он доигрывает остаток, а не начинает заново
  const waited = React.useRef({ step: "", ms: 0 })

  const total = letter.messages.length
  const message = letter.messages[index] ?? ""
  const shown = reduced ? message : message.slice(0, typed)
  const finished = shown.length === message.length
  const swap = reduced ? { duration: 0 } : { duration: 0.75, ease: EASE }

  React.useEffect(() => {
    if (!started || reduced || !onScreen || held || !message) return

    let delay: number
    let step: () => void

    if (stage === "typing" && typed < message.length) {
      const previous = message[typed - 1] ?? ""
      delay = typed === 0 ? TIMING.arrive : TIMING.perCharacter + (/[,.!?:]/.test(previous) ? TIMING.pause : 0)
      step = () => setTyped((c) => c + 1)
    } else if (stage === "typing") {
      delay = TIMING.beforeSeal
      step = () => setStage("pressing")
    } else if (stage === "pressing") {
      delay = TIMING.press
      step = () => setStage("sealing")
    } else {
      delay = TIMING.sealHold
      step = () => {
        setIndex((i) => (i + 1) % total)
        setTyped(0)
        setStage("typing")
      }
    }

    const key = `${index}:${stage}:${typed}`
    const done = waited.current.step === key ? waited.current.ms : 0
    const begun = performance.now() - done
    const timer = window.setTimeout(step, Math.max(0, delay * 1000 - done))

    return () => {
      waited.current = { step: key, ms: performance.now() - begun }
      window.clearTimeout(timer)
    }
  }, [started, reduced, onScreen, held, index, stage, typed, message, total])

  if (total === 0) return null

  return (
    <m.section
      className="hx-pad"
      aria-label={letter.eyebrow}
      initial={reduced ? false : { clipPath: "inset(0% 0% 0% 100%)" }}
      animate={started ? { clipPath: "inset(-10% -10% -10% -10%)" } : undefined}
      transition={reveal(reduced, DELAYS.letter, 1.15)}
      onPointerEnter={(e) => e.pointerType === "mouse" && setHeld(true)}
      onPointerLeave={() => setHeld(false)}
    >
      {/* экранный диктор читает письма целиком, а не по буквам */}
      <p className="hx-sr">
        {letter.greeting} {letter.messages.join(" ")} {letter.sign}
      </p>

      <div aria-hidden="true" className="hx-pad__inner">
        <AnimatePresence mode="wait" initial={false}>
          {stage !== "sealing" ? (
            <m.div
              key={`sheet-${index}`}
              className="hx-sheet"
              initial={{ opacity: 0, transform: "translateY(28px) rotate(-1.4deg)" }}
              animate={{ opacity: 1, transform: "translateY(0px) rotate(-1.4deg)" }}
              exit={{ opacity: 0, transform: "translateY(16px) rotate(-1.4deg)" }}
              transition={swap}
            >
              <span className="hx-sheet__under" />
              <div className="hx-paper">
                <div className="hx-paper__head">
                  <p className="hx-paper__label">{letter.eyebrow}</p>
                  <p className="hx-paper__date">{today("long")}</p>
                </div>
                <div className="hx-paper__body">
                  <p className="hx-paper__greeting">{letter.greeting}</p>
                  <p className="hx-paper__text">
                    {shown}
                    {!finished && !reduced ? <Pen /> : null}
                    {/* ненаписанный остаток невидим, но занимает место: слова не прыгают на новую строку */}
                    <span className="hx-paper__rest">{message.slice(shown.length)}</span>
                  </p>
                  <p className={finished ? "hx-paper__sign is-written" : "hx-paper__sign"}>{letter.sign}</p>
                </div>
                <p className="hx-paper__count">
                  Письмо {index + 1} из {total}
                </p>
                <InkStamp pressed={stage === "pressing" || reduced} />
              </div>
            </m.div>
          ) : (
            <m.div
              key={`envelope-${index}`}
              className="hx-sealed"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0, x: "70%", rotate: 8 }}
              transition={reduced ? { duration: 0 } : { duration: 0.9, ease: [0.6, 0, 0.35, 1] }}
            >
              <p className="hx-sealed__label">Отправляем · {today("short")}</p>
              <Envelope date={today("short")} reduced={reduced} />
            </m.div>
          )}
        </AnimatePresence>
      </div>
    </m.section>
  )
}
