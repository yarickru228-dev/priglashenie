// Общие тайминги и хук медиазапроса первого экрана.
// Кривая и порядок появления взяты из компонента Portfolio Hero «Elias» (21st.dev, @clevision).

import * as React from "react"

/** Одна длинная мягкая кривая на все появления, чтобы они читались как одна сцена. */
export const EASE = [0.16, 1, 0.3, 1] as const

/** Задержки появления в секундах, считаются с момента, когда заставка открылась. */
export const DELAYS = { first: 0.1, last: 0.25, couple: 0.4, phones: 0.6, intro: 0.8, letter: 1.1 }

/** Один выход на сцену: общая кривая с задержкой, а при «меньше движения» сразу готовый вид. */
export function reveal(reduced: boolean, delay: number, duration = 1) {
  return reduced ? { duration: 0 } : { delay, duration, ease: EASE }
}

/** Совпадает ли медиазапрос сейчас; обновляется, когда меняется окно или устройство. */
export function useMediaQuery(query: string): boolean {
  const subscribe = React.useCallback(
    (onChange: () => void) => {
      const list = window.matchMedia(query)
      list.addEventListener("change", onChange)
      return () => list.removeEventListener("change", onChange)
    },
    [query],
  )
  return React.useSyncExternalStore(
    subscribe,
    () => window.matchMedia(query).matches,
    () => false,
  )
}
