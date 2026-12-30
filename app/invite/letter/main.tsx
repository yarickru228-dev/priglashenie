// Обложка макета 1: ставит конверт с печатью в #letter. Подключается после scene.js, когда дата уже подставлена.
import { createRoot } from 'react-dom/client'
import { SealedLetter } from './SealedLetter'
import names from './names.json'

const host = document.getElementById('letter')
const cover = host?.closest<HTMLElement>('.cover')

if (host && cover && !document.documentElement.classList.contains('skip-cover')) {
  const text = (selector: string) => document.querySelector(selector)?.textContent?.trim() ?? ''
  const root = createRoot(host)
  root.render(
    <SealedLetter
      assets="../assets/invite/art/"
      names={names}
      date={text('.hero [data-fill="long"]')}
      time={document.documentElement.dataset.time ?? '15:30'}
      place={text('.hero .card__place')}
      onStart={() => cover.classList.add('is-started')}
      onOpened={() => cover.classList.add('is-read')}
    />,
  )
  cover.classList.add('has-letter')
  document.addEventListener('invite:open', () => root.unmount(), { once: true })
}
