import { createRoot } from "react-dom/client"

import "./styles.css"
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

const root = document.getElementById("variants-root")
if (root) {
  const slides = readSlides(root)
  if (slides.length > 0) createRoot(root).render(<PhoneCarousel slides={slides} />)
}
