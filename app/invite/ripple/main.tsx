// «Как всё было» макета 2: карусель с кругом на воде берёт снимки и подписи из списка в разметке.
// Если скрипт не загрузится, список остаётся на странице как был.
import { createRoot } from 'react-dom/client'
import { RippleCarousel, type Slide } from './RippleCarousel'

const host = document.getElementById('story-ripple')
const list = document.querySelector('.posts')

if (host && list && !document.documentElement.classList.contains('preview')) {
  const slides: Slide[] = Array.from(list.querySelectorAll('figure'), (figure) => {
    const image = figure.querySelector('img')!
    const caption = figure.querySelector('figcaption')!
    const year = caption.querySelector('.print__year')?.textContent?.trim() ?? ''
    return {
      image: image.getAttribute('src')!,
      alt: image.alt,
      year,
      caption: caption.textContent!.replace(year, '').trim(),
    }
  })
  createRoot(host).render(<RippleCarousel slides={slides} onChange={() => document.dispatchEvent(new CustomEvent('ripple:change'))} />)
  host.closest('.story')?.classList.add('has-ripple')
  requestAnimationFrame(() => document.dispatchEvent(new CustomEvent('ripple:mounted')))
}
