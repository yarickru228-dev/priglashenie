// Живой макет в экране телефона: страница приглашения в iframe, уменьшенная до ширины экрана.
// Только на большом экране с мышью и не на слабом устройстве: внутри крутится графика.

import * as React from "react"

import { cn } from "@/lib/utils"

const WIDTH = 390
const HEIGHT = 844

export function canPreview() {
  const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } }
  return (
    window.matchMedia("(min-width: 900px) and (hover: hover) and (pointer: fine)").matches &&
    (nav.deviceMemory ?? 8) >= 4 &&
    !nav.connection?.saveData
  )
}

export function LivePreview({ src }: { src: string }) {
  const boxRef = React.useRef<HTMLSpanElement>(null)
  const [scale, setScale] = React.useState(0)
  const [ready, setReady] = React.useState(false)

  React.useEffect(() => {
    const box = boxRef.current
    if (!box) return
    // ширина без учёта 3D-поворота телефона
    const ro = new ResizeObserver(() => setScale(box.clientWidth / WIDTH))
    ro.observe(box)
    return () => ro.disconnect()
  }, [])

  return (
    <span ref={boxRef} aria-hidden="true" className="pointer-events-none absolute inset-0 block overflow-hidden">
      {scale > 0 ? (
        <iframe
          src={src}
          title=""
          tabIndex={-1}
          inert
          // шрифты и графика внутри догружаются чуть позже события load
          onLoad={() => window.setTimeout(() => setReady(true), 700)}
          className={cn("absolute top-0 left-0 max-w-none origin-top-left border-0 transition-opacity duration-700", ready ? "opacity-100" : "opacity-0")}
          style={{ width: WIDTH, height: HEIGHT, transform: `scale(${scale})` }}
        />
      ) : null}
    </span>
  )
}
