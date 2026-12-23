// Большое слово, которое выезжает по буквам из-под маски (из компонента «Elias»).

import * as React from "react"
import { m } from "motion/react"

import { reveal } from "./timing"

/*
 * Разбиение на буквы теряет кернинг между ними, поэтому каждую пару измеряем после загрузки шрифта
 * и возвращаем отступом: собранное слово выглядит так же, как обычная строка.
 */
function measureKerning(element: HTMLElement, text: string): number[] {
  const context = document.createElement("canvas").getContext("2d")
  if (!context) return []
  const style = getComputedStyle(element)
  context.font = `${style.fontWeight} 100px ${style.fontFamily}`
  const width = (value: string) => context.measureText(value).width
  return [...text].map((letter, i) => {
    const next = text[i + 1]
    return next ? (width(letter + next) - width(letter) - width(next)) / 100 : 0
  })
}

type Props = {
  text: string
  delay: number
  /** С какого края маски входит буква. */
  from: "below" | "above"
  /** Последняя буква первой: строку набирают справа. */
  reverse?: boolean
  started: boolean
  reduced: boolean
}

export function MaskedWord({ text, delay, from, reverse = false, started, reduced }: Props) {
  const [kerning, setKerning] = React.useState<number[]>([])
  const ref = React.useRef<HTMLSpanElement>(null)
  const letters = [...text]
  const offset = from === "below" ? "105%" : "-105%"

  React.useEffect(() => {
    let active = true
    document.fonts.ready.then(() => {
      if (active && ref.current) setKerning(measureKerning(ref.current, text))
    })
    return () => {
      active = false
    }
  }, [text])

  return (
    <span ref={ref} className="hx-letters">
      {letters.map((letter, i) => {
        const order = reverse ? letters.length - 1 - i : i
        return (
          <span key={`${letter}-${i}`} className="hx-mask" style={kerning[i] ? { marginRight: `${kerning[i]}em` } : undefined}>
            <m.span
              className="hx-letter"
              initial={reduced ? false : { transform: `translateY(${offset})` }}
              animate={started ? { transform: "translateY(0%)" } : undefined}
              transition={reveal(reduced, delay + order * 0.055, 1.05)}
            >
              {letter}
            </m.span>
          </span>
        )
      })}
    </span>
  )
}
