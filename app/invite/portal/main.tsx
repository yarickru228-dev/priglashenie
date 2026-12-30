// Макет 5: перед отсчётом слово «ПОЛЕ», и прокрутка ныряет в букву «О» на васильковое поле.
// Если скрипт не загрузится, остаётся обычный снимок с отсчётом.
import { createRoot } from 'react-dom/client'
import { PortalWindow } from './PortalWindow'

const section = document.querySelector<HTMLElement>('.portal')
const host = document.getElementById('field-portal')
const photo = section?.querySelector<HTMLImageElement>('.portal__photo')

if (section && host && photo && !document.documentElement.classList.contains('preview')) {
  const day = (document.querySelector('[data-fill="long"]')?.textContent ?? '').replace(/\s\d{4}$/, '')
  section.classList.add('has-window')
  createRoot(host).render(<PortalWindow section={section} photo={photo} word="ПОЛЕ" letter={1} before="Встречаемся в" after={day} />)
}
