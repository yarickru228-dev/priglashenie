import { flushSync } from "react-dom"
import { createRoot } from "react-dom/client"

import "./styles.css"
import { Hero, type HeroData } from "@/components/hero/hero"
import { MaketScreen } from "@/components/maket-screen"
import { PhoneCarousel, type PhoneSlide } from "@/components/phone-carousel"
import { VitraPricing, type PricingData } from "@/components/ui/vitra-glass-pricing"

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
      sign: text(".hero__letter-sign"),
    },
  }
}

/* Тарифы: те же карточки из index.html превращаются в стеклянные. Цены, сроки и пункты правятся только там;
   доплата за срочность записана в data-urgent-add и data-urgent-days у карточки тарифа. */
function readPricing(root: HTMLElement): PricingData | null {
  const text = (el: Element, selector: string) => el.querySelector(selector)?.textContent?.trim() ?? ""
  const list = (el: Element, selector: string) => Array.from(el.querySelectorAll(selector)).map((li) => li.textContent?.trim() ?? "")
  const money = (value: string) => Number(value.replace(/\D/g, ""))
  const order = (el: Element, attribute: string) => el.querySelector(`[${attribute}]`)?.getAttribute(attribute) ?? ""

  const plans = Array.from(root.querySelectorAll<HTMLElement>(".tariffs:not(.tariffs--extra) > article")).map((card) => ({
    code: order(card, "data-order-tariff"),
    tag: text(card, ".tariff__tag"),
    name: text(card, ".tariff__name"),
    lead: text(card, ".tariff__lead"),
    sub: text(card, ".tariff__sub"),
    features: list(card, ".tariff__list li"),
    term: text(card, ".tariff__term"),
    price: money(text(card, ".tariff__price")),
    urgentAdd: Number(card.dataset.urgentAdd) || 0,
    urgentDays: Number(card.dataset.urgentDays) || 0,
  }))
  if (plans.length === 0) return null

  const extras = root.querySelector(".tariffs--extra > article:not(.tariff--accent)")
  const promo = root.querySelector(".tariffs--extra > .tariff--accent")
  return {
    plans,
    extras: extras
      ? {
          name: text(extras, ".tariff__name"),
          rows: Array.from(extras.querySelectorAll(".extras__row")).map((row) => ({
            text: text(row, ".extras__text"),
            price: text(row, ".extras__price"),
          })),
        }
      : null,
    promo: promo
      ? {
          tag: text(promo, ".tariff__tag"),
          name: text(promo, ".tariff__name"),
          sub: text(promo, ".tariff__sub"),
          features: list(promo, ".tariff__list li"),
          term: text(promo, ".tariff__term"),
          price: money(text(promo, ".tariff__price")),
          code: order(promo, "data-order-tariff"),
          maket: Number(order(promo, "data-order-maket")) || 1,
        }
      : null,
  }
}

const pricesRoot = document.getElementById("prices-root")
const pricing = pricesRoot ? readPricing(pricesRoot) : null

const root = document.getElementById("variants-root")
const slides = root ? readSlides(root) : []

const heroRoot = document.getElementById("hero-root")
const hero = heroRoot ? readHero(heroRoot) : null

/* flushSync: страница получает окончательную высоту сразу, и только после этого разрешаем прокрутку */
flushSync(() => {
  if (pricesRoot && pricing) createRoot(pricesRoot).render(<VitraPricing data={pricing} />)
  if (heroRoot && hero) {
    const designs = slides.map((s) => ({ num: s.num, title: s.title }))
    createRoot(heroRoot).render(<Hero data={hero} designs={designs} />)
  }
  if (root && slides.length > 0) createRoot(root).render(<PhoneCarousel slides={slides} />)
})
requestAnimationFrame(() => document.documentElement.classList.remove("is-booting"))
