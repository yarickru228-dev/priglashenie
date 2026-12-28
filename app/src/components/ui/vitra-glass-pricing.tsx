/**
 * Стеклянные карточки тарифов по «Vitra — Glass Pricing Section» (Code and Chill, codeandchill.store):
 * код компонента и картинку прислал заказчик. Переделано под этот сайт: тарифы и цены берутся из index.html,
 * вместо «в месяц / в год» переключатель «Срочный заказ», фото заменяет вечерняя картинка самого блока,
 * кнопки заполняют форму заявки. Стили вынесены в файл: политика безопасности сайта не разрешает <style>.
 * Из оригинала убрано то, что тормозило прокрутку и мешало спокойной кнопке: «водяное» искажение, размытие
 * backdrop-filter, блик и фотография за курсором.
 */
import * as React from "react"
import { ArrowRight, Check } from "lucide-react"
import { domAnimation, LazyMotion, m, useSpring } from "motion/react"

import { MaketScreen } from "@/components/maket-screen"
import { IPhoneFrame } from "@/components/ui/iphone-frame"
import { REDUCED_MOTION } from "@/lib/motion"
import "./vitra-glass-pricing.css"

export type PlanData = {
  code: string
  tag: string
  name: string
  lead: string
  sub: string
  features: string[]
  term: string
  price: number
  /** Доплата за срочность и за сколько дней тогда будет готово. */
  urgentAdd: number
  urgentDays: number
}

export type ExtrasData = { name: string; rows: { text: string; price: string }[] }

export type PromoData = {
  tag: string
  name: string
  sub: string
  features: string[]
  term: string
  price: number
  code: string
  maket: number
}

export type PricingData = { plans: PlanData[]; extras: ExtrasData | null; promo: PromoData | null }

/** Что выбрано: обрабатывает assets/js/landing.js (заполняет форму заявки и прокручивает к ней). */
type Order = { tariff: string; maket?: number; urgentDays?: number }

function sendOrder(detail: Order) {
  document.dispatchEvent(new CustomEvent("order:pick", { detail }))
}

const DIGITS = ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9"]
const rub = new Intl.NumberFormat("ru-RU")
const delay = (seconds: number) => ({ "--vt-d": `${seconds}s` }) as React.CSSProperties
const days = (n: number) => (n === 1 ? "1 день" : `${n} дня`)

function useMedia(query: string) {
  const [match, setMatch] = React.useState(() => window.matchMedia(query).matches)
  React.useEffect(() => {
    const list = window.matchMedia(query)
    const update = () => setMatch(list.matches)
    update()
    list.addEventListener("change", update)
    return () => list.removeEventListener("change", update)
  }, [query])
  return match
}

/* ───────────── цена: цифры крутятся, как в счётчике ───────────── */

function Price({ value, live }: { value: number; live: boolean }) {
  let wheel = 0
  return (
    <span className="vt-price" aria-hidden="true">
      {Array.from(rub.format(value)).map((char, i) => {
        if (!/\d/.test(char)) return <span key={i} className="vt-price__gap">{char}</span>
        const wait = 0.06 * wheel++
        return (
          <span key={i} className="vt-odo">
            <span
              className="vt-odo__col"
              style={{ transform: `translateY(${-(live ? Number(char) : 0) * 10}%)`, transitionDelay: `${wait}s` }}
            >
              {DIGITS.map((n) => (
                <span key={n}>{n}</span>
              ))}
            </span>
          </span>
        )
      })}
      <span className="vt-price__gap">{"\u00a0₽"}</span>
    </span>
  )
}

/* ───────────── кнопка: надпись и стрелка на месте, «выбираем», «выбрано» ───────────── */

type Phase = "idle" | "busy" | "done"

function CtaButton({
  label,
  about,
  doneLabel,
  selected = false,
  reduce,
  onConfirm,
}: {
  label: string
  /** О чём кнопка: дописывается для экранного диктора («Заказать: тариф Базовый»). */
  about: string
  doneLabel: string
  selected?: boolean
  reduce: boolean
  onConfirm: () => void
}) {
  const [phase, setPhase] = React.useState<Phase>("idle")
  const confirm = React.useRef(onConfirm)
  confirm.current = onConfirm

  React.useEffect(() => {
    if (phase === "idle") return
    const timer = window.setTimeout(
      () => {
        if (phase === "busy") {
          setPhase("done")
          confirm.current()
        } else setPhase("idle")
      },
      phase === "busy" ? (reduce ? 120 : 600) : 1800
    )
    return () => window.clearTimeout(timer)
  }, [phase, reduce])

  // два одинаковых слоя: тёмный и белый. Белый открывается слева направо и перекрашивает кнопку, ничего не двигая
  const face = (
    <>
      <span className="vt-label">{label}</span>
      <span className="vt-chip">
        <ArrowRight size={14} strokeWidth={2} />
      </span>
    </>
  )

  return (
    <button
      type="button"
      className={`vt-cta${selected ? " is-on" : ""} is-${phase}`}
      aria-busy={phase === "busy"}
      aria-disabled={phase !== "idle"}
      onClick={() => {
        if (phase === "idle") setPhase("busy")
      }}
    >
      <span className="vt-cta__body" aria-hidden="true">
        <span className="vt-face">{face}</span>
        <span className="vt-face vt-face--on">{face}</span>
        <span className="vt-spin" />
        <span className="vt-done">
          <Check size={14} strokeWidth={2.4} /> {doneLabel}
        </span>
      </span>
      <span className="vt-sr">
        {label}: {about}
      </span>
    </button>
  )
}

/* ───────────── оболочка карточки: кант по краю и блики ───────────── */

function Rim() {
  return (
    <div className="vt-rim" aria-hidden="true">
      <i />
    </div>
  )
}

function Feats({ items, from }: { items: string[]; from: number }) {
  return (
    <ul className="vt-feats">
      {items.map((item, i) => (
        <li key={item} className="vt-feat" style={delay(from + i * 0.05)}>
          <span className="vt-feat__ic" aria-hidden="true">
            <Check size={12} strokeWidth={2.2} />
          </span>
          <span>{item}</span>
        </li>
      ))}
    </ul>
  )
}

/* ───────────── карточка тарифа: наклоняется за курсором ───────────── */

function PlanCard({
  plan,
  index,
  urgent,
  live,
  ready,
  selected,
  sweep,
  fine,
  reduce,
  onSelect,
}: {
  plan: PlanData
  index: number
  urgent: boolean
  live: boolean
  ready: boolean
  selected: boolean
  sweep: number
  fine: boolean
  reduce: boolean
  onSelect: (plan: PlanData) => void
}) {
  const rx = useSpring(0, { stiffness: 120, damping: 20 })
  const ry = useSpring(0, { stiffness: 120, damping: 20 })
  const canTilt = fine && !reduce && ready
  const id = `vt-plan-${plan.code}`

  const move = (e: React.PointerEvent<HTMLElement>) => {
    if (!canTilt) return
    const r = e.currentTarget.getBoundingClientRect()
    // карточки высокие и с длинным текстом, поэтому наклон мягче, чем в оригинале
    ry.set(((e.clientX - r.left) / r.width - 0.5) * 8)
    rx.set((0.5 - (e.clientY - r.top) / r.height) * 5)
  }
  const leave = () => {
    rx.set(0)
    ry.set(0)
  }
  const price = plan.price + (urgent ? plan.urgentAdd : 0)
  const meta = urgent ? `Срочно, за ${days(plan.urgentDays)}: +${rub.format(plan.urgentAdd)} ₽` : plan.term

  return (
    <article
      className={`vt-slot${index === 1 ? " is-main" : ""}${selected ? " is-selected" : ""}`}
      aria-labelledby={id}
      onPointerMove={move}
      onPointerLeave={leave}
    >
      <div className="vt-lift" style={delay(0.1 + index * 0.12)}>
        <m.div
          className="vt-card vt-fade"
          style={{ rotateX: rx, rotateY: ry, transformPerspective: 1100, ...delay(0.1 + index * 0.12) }}
        >
          <Rim />
          <div className="vt-sheen" aria-hidden="true" />
          {sweep > 0 && !reduce ? (
            <div key={sweep} className="vt-sweep" aria-hidden="true" style={{ animationDelay: `${index * 0.09}s` }} />
          ) : null}

          <span className="vt-tag vt-pop" style={delay(0.9 + index * 0.08)}>
            {plan.tag}
          </span>

          <header className="vt-head">
            <p className="vt-amount">
              <Price value={price} live={live} />
              <span className="vt-sr">{rub.format(price)} рублей</span>
            </p>
            <h3 className="vt-name vt-up" id={id} style={delay(0.6 + index * 0.08)}>
              {plan.name}
            </h3>
            <p className={urgent ? "vt-meta is-urgent vt-up" : "vt-meta vt-up"} style={delay(0.66 + index * 0.08)}>
              <span key={meta}>{meta}</span>
            </p>
            <p className="vt-lead vt-up" style={delay(0.72 + index * 0.08)}>
              {plan.lead}
            </p>
          </header>

          <hr className="vt-rule" style={delay(0.7 + index * 0.08)} />

          <p className="vt-sub">{plan.sub}</p>
          <Feats items={plan.features} from={0.75 + index * 0.1} />

          <CtaButton
            label="Заказать"
            about={`тариф «${plan.name}»`}
            doneLabel="Тариф выбран"
            selected={selected}
            reduce={reduce}
            onConfirm={() => onSelect(plan)}
          />
        </m.div>
      </div>
    </article>
  )
}

/* ───────────── весь блок ───────────── */

export function VitraPricing({ data }: { data: PricingData }) {
  const reduce = REDUCED_MOTION
  const fine = useMedia("(hover: hover) and (pointer: fine)")
  const root = React.useRef<HTMLDivElement>(null)
  const row = React.useRef<HTMLDivElement>(null)

  const [urgent, setUrgent] = React.useState(false)
  const [seen, setSeen] = React.useState(false)
  const [onScreen, setOnScreen] = React.useState(false)
  const [live, setLive] = React.useState(false)
  const [ready, setReady] = React.useState(false)
  const [sweep, setSweep] = React.useState(0)
  const [message, setMessage] = React.useState("")
  const [selected, setSelected] = React.useState(data.plans[1]?.code ?? data.plans[0]?.code ?? "")

  // тёмное оформление блока включается вместе с карточками: без скрипта блок остаётся светлым
  React.useLayoutEffect(() => {
    const section = root.current?.closest("section")
    section?.classList.add("is-glass")
    return () => section?.classList.remove("is-glass")
  }, [])

  // появление один раз, когда карточки показались; кант крутится, только пока блок на экране
  React.useEffect(() => {
    const el = row.current
    if (!el || !("IntersectionObserver" in window)) {
      setSeen(true)
      setOnScreen(true)
      return
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        setOnScreen(entry.isIntersecting)
        if (entry.intersectionRatio >= 0.12) setSeen(true)
      },
      { threshold: [0, 0.12] }
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  React.useEffect(() => {
    if (!seen) return
    if (reduce) {
      setLive(true)
      setReady(true)
      return
    }
    // наклон включается, когда карточки закончили появляться
    const a = window.setTimeout(() => setLive(true), 450)
    const b = window.setTimeout(() => setReady(true), 1700)
    return () => {
      window.clearTimeout(a)
      window.clearTimeout(b)
    }
  }, [seen, reduce])

  // на телефоне тарифы листаются пальцем: открываем на среднем
  React.useLayoutEffect(() => {
    const el = row.current
    if (!el || el.scrollWidth <= el.clientWidth) return
    const middle = el.children[1] as HTMLElement | undefined
    if (middle) el.scrollLeft = middle.offsetLeft - (el.clientWidth - middle.offsetWidth) / 2
  }, [])

  const toggle = () => {
    const next = !urgent
    setUrgent(next)
    setSweep((n) => n + 1)
    setMessage(next ? "Показаны цены со срочным изготовлением." : "Показаны цены с обычным сроком.")
  }

  const select = React.useCallback(
    (plan: PlanData) => {
      setSelected(plan.code)
      setMessage(`Выбран тариф «${plan.name}».`)
      sendOrder({ tariff: plan.code, urgentDays: urgent ? plan.urgentDays : 0 })
    },
    [urgent]
  )

  const promo = data.promo

  return (
    <LazyMotion features={domAnimation} strict>
      <div ref={root} className={`vt pv${seen ? " is-in" : ""}${onScreen ? " is-live" : ""}`}>
        <div ref={row} className="vt-row">
          {data.plans.map((plan, i) => (
            <PlanCard
              key={plan.code}
              plan={plan}
              index={i}
              urgent={urgent}
              live={live}
              ready={ready}
              selected={selected === plan.code}
              sweep={sweep}
              fine={fine}
              reduce={reduce}
              onSelect={select}
            />
          ))}
        </div>

        <div className="vt-billing-row vt-up" style={delay(1.2)}>
          <button type="button" role="switch" aria-checked={urgent} className={`vt-billing${urgent ? " is-on" : ""}`} onClick={toggle}>
            <span className="vt-switch" aria-hidden="true">
              <span className="vt-switch__on" />
              <span className="vt-knob">
                <i>
                  <b />
                </i>
              </span>
            </span>
            <span>Срочный заказ</span>
            <span className="vt-save" aria-hidden="true">
              за 1–3 дня
            </span>
          </button>
        </div>

        <div className="vt-extra">
          {data.extras ? (
            <article className="vt-card vt-card--flat vt-up" style={delay(0.2)}>
              <Rim />
              <div className="vt-sheen" aria-hidden="true" />
              <h3 className="vt-title">{data.extras.name}</h3>
              <ul className="vt-rows">
                {data.extras.rows.map((r) => (
                  <li key={r.text}>
                    <span>{r.text}</span>
                    <b>{r.price}</b>
                  </li>
                ))}
              </ul>
              <CtaButton
                label="Заказать"
                about="дополнительные услуги"
                doneLabel="Переходим к заявке"
                reduce={reduce}
                onConfirm={() => sendOrder({ tariff: "" })}
              />
            </article>
          ) : null}

          {promo ? (
            <article className="vt-card vt-card--flat vt-card--promo vt-up" style={delay(0.3)}>
              <Rim />
              <div className="vt-sheen" aria-hidden="true" />
              <span className="vt-tag">{promo.tag}</span>
              <h3 className="vt-title">{promo.name}</h3>
              <div className="vt-promo">
                <div>
                  <p className="vt-sub">{promo.sub}</p>
                  <Feats items={promo.features} from={0.5} />
                  <p className="vt-amount vt-amount--promo">{rub.format(promo.price)}&nbsp;₽</p>
                  <p className="vt-meta">{promo.term}</p>
                </div>
                <div className="vt-promo__shot" aria-hidden="true">
                  <IPhoneFrame className="w-full">
                    <MaketScreen n={promo.maket} />
                  </IPhoneFrame>
                </div>
              </div>
              <CtaButton
                label="Заказать"
                about={promo.name}
                doneLabel="Переходим к заявке"
                reduce={reduce}
                onConfirm={() => sendOrder({ tariff: promo.code, maket: promo.maket })}
              />
            </article>
          ) : null}
        </div>

        <p className="vt-sr" aria-live="polite">
          {message}
        </p>
      </div>
    </LazyMotion>
  )
}
