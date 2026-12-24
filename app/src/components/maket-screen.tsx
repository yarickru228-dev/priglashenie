// Экраны телефонов: обложки восьми макетов, нарисованные HTML и CSS.
// Это временные заставки с цветами каждого макета. Когда будут настоящие скриншоты,
// достаточно передать `src` в IPhoneFrame (или поставить iframe с макетом) вместо этого компонента.
// Все размеры в cqw: единица равна 1% ширины телефона, поэтому обложка масштабируется вместе с ним.
// Имена и город взяты из демо-макетов эталона, дата считается от сегодняшней и сдвигается сама.

import * as React from "react"

const GROOM = "Александр"
const BRIDE = "Мария"

/** Ближайшая суббота через 75 дней и позже, например «6 марта 2027». */
function demoDate(): string {
  const d = new Date()
  d.setDate(d.getDate() + 75)
  d.setDate(d.getDate() + ((6 - d.getDay() + 7) % 7))
  return d.toLocaleDateString("ru-RU", { day: "numeric", month: "long", year: "numeric" }).replace(" г.", "")
}

type Theme = {
  bg: string
  ink: string
  soft: string
}

const THEMES: Record<number, Theme> = {
  1: { bg: "linear-gradient(170deg,#FCEDEA 0%,#F5D5D0 100%)", ink: "#7A4A4A", soft: "rgba(122,74,74,.35)" },
  2: { bg: "linear-gradient(170deg,#DCE5EC 0%,#B6C7D5 100%)", ink: "#2E4457", soft: "rgba(46,68,87,.35)" },
  3: { bg: "#FDF9EE", ink: "#5C463A", soft: "rgba(92,70,58,.3)" },
  4: { bg: "#FFFFFF", ink: "#111111", soft: "rgba(17,17,17,.9)" },
  5: { bg: "linear-gradient(175deg,#F1F2E2 0%,#DDE4C6 100%)", ink: "#475530", soft: "rgba(71,85,48,.35)" },
  6: { bg: "#EBDCC3", ink: "#5E4129", soft: "rgba(94,65,41,.4)" },
  7: { bg: "#100D08", ink: "#E3C27C", soft: "rgba(227,194,124,.4)" },
  8: { bg: "#F4F2ED", ink: "#1E1E1E", soft: "rgba(30,30,30,.7)" },
}

const caps = "font-[family-name:var(--font-caps)] uppercase"
const script = "font-[family-name:var(--font-script)]"

/** Фон-узор для макетов, где он нужен: нарисован градиентами, без картинок. */
function decoration(n: number): React.CSSProperties | undefined {
  switch (n) {
    case 3:
      return {
        backgroundImage: [
          "radial-gradient(circle at 12% 10%, rgba(237,189,183,.55) 0 15cqw, transparent 15.5cqw)",
          "radial-gradient(circle at 92% 22%, rgba(237,189,183,.45) 0 11cqw, transparent 11.5cqw)",
          "radial-gradient(circle at 8% 88%, rgba(210,196,170,.55) 0 17cqw, transparent 17.5cqw)",
          "radial-gradient(circle at 96% 92%, rgba(237,189,183,.5) 0 13cqw, transparent 13.5cqw)",
        ].join(","),
      }
    case 5:
      return {
        backgroundImage: [
          "radial-gradient(circle at 10% 12%, rgba(253,216,120,.55) 0 7cqw, transparent 7.5cqw)",
          "radial-gradient(circle at 88% 8%, rgba(140,170,100,.45) 0 10cqw, transparent 10.5cqw)",
          "radial-gradient(circle at 92% 90%, rgba(253,216,120,.5) 0 9cqw, transparent 9.5cqw)",
          "radial-gradient(circle at 6% 94%, rgba(140,170,100,.5) 0 12cqw, transparent 12.5cqw)",
          "linear-gradient(175deg,#F1F2E2 0%,#DDE4C6 100%)",
        ].join(","),
      }
    case 7:
      return {
        backgroundImage: [
          "radial-gradient(circle at 22% 18%, rgba(255,226,150,.95) 0 .7cqw, transparent 1.1cqw)",
          "radial-gradient(circle at 74% 12%, rgba(255,226,150,.8) 0 .5cqw, transparent .9cqw)",
          "radial-gradient(circle at 58% 30%, rgba(255,226,150,.9) 0 .8cqw, transparent 1.2cqw)",
          "radial-gradient(circle at 12% 46%, rgba(255,226,150,.7) 0 .5cqw, transparent .9cqw)",
          "radial-gradient(circle at 86% 52%, rgba(255,226,150,.95) 0 .7cqw, transparent 1.1cqw)",
          "radial-gradient(circle at 34% 76%, rgba(255,226,150,.8) 0 .6cqw, transparent 1cqw)",
          "radial-gradient(circle at 70% 84%, rgba(255,226,150,.9) 0 .8cqw, transparent 1.2cqw)",
          "radial-gradient(ellipse 70cqw 40cqw at 70% 30%, rgba(212,168,84,.28), transparent 70%)",
          "radial-gradient(ellipse 60cqw 40cqw at 20% 85%, rgba(212,168,84,.22), transparent 70%)",
        ].join(","),
      }
    default:
      return undefined
  }
}

export function MaketScreen({ n }: { n: number }) {
  const t = THEMES[n] ?? THEMES[1]
  const date = demoDate()
  const base: React.CSSProperties = { background: t.bg, color: t.ink, ...decoration(n) }

  if (n === 4) {
    // чёрно-белый минимализм: рамка и строгие линии
    return (
      <div className="absolute inset-0 grid place-items-center p-[7cqw]" style={base}>
        <div className="grid size-full grid-rows-[1fr_auto_1fr] justify-items-center border-[.5cqw] border-solid px-[5cqw] py-[12cqw] text-center" style={{ borderColor: t.ink }}>
          <p className={`${caps} self-start text-[3cqw] tracking-[.34em]`}>Приглашение</p>
          <div>
            <p className={`${caps} text-[9cqw] leading-[1.08] tracking-[.08em]`}>{BRIDE}</p>
            <p className="my-[3cqw] text-[3.6cqw] tracking-[.5em]">&amp;</p>
            <p className={`${caps} text-[9cqw] leading-[1.08] tracking-[.08em]`}>{GROOM}</p>
          </div>
          <div className="self-end">
            <span className="mx-auto mb-[4cqw] block h-[.4cqw] w-[16cqw]" style={{ background: t.ink }} />
            <p className={`${caps} text-[4cqw] tracking-[.22em]`}>{date}</p>
          </div>
        </div>
      </div>
    )
  }

  if (n === 6) {
    // романтическая история: карточка с фото, как в винтажном альбоме
    return (
      <div className="absolute inset-0 flex flex-col items-center px-[9cqw] pt-[24cqw]" style={base}>
        <div className="w-full bg-[#FBF5EA] p-[3.5cqw] pb-[9cqw] shadow-[0_2cqw_5cqw_rgba(70,45,20,.28)]" style={{ transform: "rotate(-2.5deg)" }}>
          <div className="aspect-[4/5] w-full" style={{ background: "linear-gradient(160deg,#C9AE8A 0%,#A98764 55%,#7E5E42 100%)" }} />
        </div>
        <p className={`${script} mt-[11cqw] text-[15cqw] leading-none`}>
          {BRIDE} <span className="text-[10cqw]">&amp;</span> {GROOM}
        </p>
        <p className={`${caps} mt-[7cqw] text-[3.8cqw] tracking-[.22em]`}>{date}</p>
      </div>
    )
  }

  if (n === 8) {
    // страницы любви: журнальная обложка, текст по левому краю
    return (
      <div className="absolute inset-0 flex flex-col justify-between px-[8cqw] pt-[24cqw] pb-[10cqw]" style={base}>
        <div className="flex items-center justify-between border-x-0 border-t-0 border-b-[.4cqw] border-solid pb-[2.5cqw]" style={{ borderColor: t.ink }}>
          <span className={`${caps} text-[3cqw] tracking-[.3em]`}>Свадьба</span>
          <span className="text-[2.8cqw] tracking-[.18em]">{date}</span>
        </div>
        <div>
          <p className={`${caps} text-[15cqw] leading-[.95] tracking-[-.01em]`}>{BRIDE}</p>
          <p className={`${script} -my-[1cqw] text-[16cqw] leading-none`} style={{ color: "#B07F58" }}>
            &amp;
          </p>
          <p className={`${caps} text-[13cqw] leading-[.95] tracking-[-.01em]`}>{GROOM}</p>
        </div>
        <p className="max-w-[60cqw] text-[3cqw] leading-[1.5]" style={{ color: t.soft }}>
          Приглашаем вас разделить с нами самый важный день.
        </p>
      </div>
    )
  }

  // остальные макеты: надпись по центру, у первых двух ещё арка или двойная линия
  return (
    <div className="absolute inset-0 flex flex-col items-center justify-between px-[9cqw] pt-[26cqw] pb-[14cqw] text-center" style={base}>
      {n === 1 ? (
        <span aria-hidden="true" className="absolute inset-x-[8cqw] top-[18cqw] bottom-[9cqw] rounded-t-[50cqw] border-[.35cqw] border-solid" style={{ borderColor: t.soft }} />
      ) : null}
      {n === 2 ? (
        <span aria-hidden="true" className="absolute inset-[8cqw] top-[20cqw] border-x-0 border-y-[.35cqw] border-solid" style={{ borderColor: t.soft }} />
      ) : null}
      <p className={`${caps} relative text-[3cqw] tracking-[.3em]`}>Приглашение на свадьбу</p>
      <div className="relative">
        <p className={`${script} text-[19cqw] leading-[1.02]`}>{BRIDE}</p>
        <p className={`${script} my-[1cqw] text-[11cqw] leading-none opacity-70`}>&amp;</p>
        <p className={`${script} text-[19cqw] leading-[1.02]`}>{GROOM}</p>
      </div>
      <div className="relative">
        <span className="mx-auto mb-[4cqw] block h-[.35cqw] w-[14cqw]" style={{ background: t.soft }} />
        <p className={`${caps} text-[4.2cqw] tracking-[.22em]`}>{date}</p>
        {n === 7 ? <p className="mt-[3cqw] text-[2.8cqw] tracking-[.2em] opacity-70">приглашаем вас</p> : null}
      </div>
    </div>
  )
}
