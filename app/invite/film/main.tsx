// «Первая часть» макета 6: плёнка берёт кадры и подписи из списка в разметке.
// Если скрипт не загрузится, остаётся вертикальная лента с теми же кадрами.
import { createRoot } from 'react-dom/client'
import { FilmReel, type ReelItem } from './FilmReel'

const host = document.getElementById('film-reel')
const list = document.querySelector('.strip')

if (host && list && !document.documentElement.classList.contains('preview')) {
  const items: ReelItem[] = Array.from(list.querySelectorAll('.frame'), (frame) => {
    const image = frame.querySelector('img')
    if (image) {
      return { src: image.getAttribute('src')!, alt: image.alt, caption: frame.querySelector('figcaption')!.textContent!.trim() }
    }
    const [title, note] = Array.from(frame.querySelectorAll('p'), (p) => p.textContent!.trim())
    return { alt: title, caption: `${title.replace(/[«»]/g, '')}, ${note}`, card: { title, note } }
  })
  createRoot(host).render(<FilmReel items={items} label="ЕЛЕНА · ПАВЕЛ" />)
  host.closest('.film')?.classList.add('has-reel')
  requestAnimationFrame(() => document.dispatchEvent(new CustomEvent('reel:mounted')))
}
