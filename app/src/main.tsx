import { createRoot } from "react-dom/client"

import "./styles.css"
import { Hero, type HeroData } from "@/components/hero/hero"
import { MaketScreen } from "@/components/maket-screen"
import { PhoneCarousel, type PhoneSlide } from "@/components/phone-carousel"

/* Тексты макетов лежат в index.html (карточки article.card). Без JS страница показывает их списком,
   а здесь мы читаем те же карточки и заменяем список каруселью. Так текст правится в одном месте. */
function readSlides(root: HTMLElement): PhoneSlide[] {
  const slides: PhoneSlide[] = []
  root.querySelectorAll<HTMLElement>("article.card").forEach((card) => {
    const num = Number(card.id.replace("maket-", ""))
    if (!num) return
    slides.push({
      id: card.id,
      num,
      title: card.querySelector(".card__title")?.textContent?.trim() ?? "",
      points: Array.from(card.querySelectorAll(".card__list li")).map((li) => li.textContent?.trim() ?? ""),
      badge: card.querySelector(".card__badge")?.textContent?.trim() || undefined,
      href: card.querySelector<HTMLAnchorElement>("a.btn")?.getAttribute("href") ?? "#",
      screen: <MaketScreen n={num} />,
    })
  })
  return slides
}

/* Так же устроен первый экран: слова, заголовок, кнопка и письмо берутся из разметки index.html. */
function readHero(root: HTMLElement): HeroData | null {
  const text = (selector: string) => root.querySelector(selector)?.textContent?.trim() ?? ""
  const words = Array.from(root.querySelectorAll(".hero__word span")).map((el) => el.textContent?.trim() ?? "")
  const img = root.querySelector<HTMLImageElement>("img.hero__couple")
  const cta = root.querySelector<HTMLAnchorElement>("a.btn")
  if (words.length < 2 || !img || !cta) return null
  return {
    words: [words[0], words[1]],
    title: text(".hero__title"),
    sub: text(".hero__sub"),
    cta: { label: cta.textContent?.trim() ?? "", href: cta.getAttribute("href") ?? "#" },
    couple: { src: img.getAttribute("src") ?? "", alt: img.alt, width: img.width, height: img.height },
    letter: {
      eyebrow: text(".hero__letter-eyebrow"),
      greeting: text(".hero__letter-greeting"),
      messages: Array.from(root.querySelectorAll(".hero__letter li")).map((li) => li.textContent?.trim() ?? ""),
    },
  }
}

const root = document.getElementById("variants-root")
const slides = root ? readSlides(root) : []

const heroRoot = document.getElementById("hero-root")
const hero = heroRoot ? readHero(heroRoot) : null
if (heroRoot && hero) {
  const designs = slides.map((s) => ({ num: s.num, title: s.title }))
  createRoot(heroRoot).render(<Hero data={hero} designs={designs} />)
}

if (root && slides.length > 0) createRoot(root).render(<PhoneCarousel slides={slides} />)
