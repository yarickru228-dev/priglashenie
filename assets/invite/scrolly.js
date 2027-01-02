// Сюжетный блок на прокрутке: пока секция «прилипает» к экрану, прокрутка ведёт сцену.
// Как шампанское на главной: проигрывается один раз и назад не идёт. Если зритель повернул назад
// раньше конца, сцена доигрывается сама. Потом блок становится обычной картинкой (is-static),
// и экран на нём больше не останавливается. Сворачивается он только за пределами экрана и когда
// прокрутка стоит: иначе страница на глазах прыгает и обрывается инерция пальца.
import { clamp, preview } from './core.js'

const root = document.documentElement
// на айфоне прокручивается body (scroller.js), а не окно
const inner = root.classList.contains('scroll-inner')
const pageY = () => Math.max(window.scrollY, document.body.scrollTop)
const scrollTo = (top) => (inner ? document.body : window).scrollTo({ top, left: 0, behavior: 'instant' })

// Айфон. Поправку прокрутки Safari может не принять, пока страница ещё катится по инерции, и тогда экран
// уезжает на всю убранную высоту. Поэтому здесь прокрутку не трогаем: убранная высота переезжает в пустую
// вставку в самом начале страницы (всё ниже блока стоит на месте). Вставка одна на все блоки и уходит,
// когда человек возвращается к самому верху.
const isIOS = !!window.CSS?.supports?.('-webkit-touch-callout', 'none')
let spacer = null
let parked = 0
const unpark = () => {
  const y = pageY()
  if (!spacer || y > parked + 8) return
  const height = parked
  document.removeEventListener('scroll', unpark, true)
  spacer.remove()
  spacer = null
  parked = 0
  scrollTo(Math.max(0, y - height))
  window.ScrollTrigger?.refresh()
}
const park = (height) => {
  if (height <= 0) return
  if (!spacer) {
    spacer = document.createElement('div')
    spacer.className = 'parked-height'
    spacer.setAttribute('aria-hidden', 'true')
    document.body.prepend(spacer)
    document.addEventListener('scroll', unpark, { passive: true, capture: true })
  }
  parked += height
  spacer.style.height = `${parked}px`
}

// lead: на сколько экранов раньше, чем секция прилипнет, начинать сцену (её уже видно снизу)
export function scrolly(section, { stage, render, end = 0.86, lead = 0, onDone }) {
  let done = false
  let auto = false
  let target = 0
  let shown = 0
  let finger = false
  let raf = 0
  let autoRaf = 0
  let idle = 0

  const before = () => lead * stage.offsetHeight
  const travel = () => section.offsetHeight - stage.offsetHeight + before()
  const progress = () => {
    const t = travel()
    return t <= 0 ? 1 : clamp((before() - section.getBoundingClientRect().top) / t, 0, 1)
  }
  const offScreen = () => {
    const r = section.getBoundingClientRect()
    return r.bottom <= 0 || r.top >= window.innerHeight
  }

  // кадр плавно догоняет прокрутку: колёсико мыши листает ступеньками, а сцена идёт ровно
  const frame = () => {
    raf = 0
    const diff = target - shown
    if (Math.abs(diff) < 0.0015) shown = target
    else shown += diff * 0.16
    render(shown)
    if (shown !== target) raf = requestAnimationFrame(frame)
    else if (shown >= 1 && !done) finish()
  }
  const go = (a) => {
    target = a
    if (!raf) raf = requestAnimationFrame(frame)
  }

  const collapse = () => {
    if (section.classList.contains('is-static')) return
    clearTimeout(idle)
    document.removeEventListener('scroll', onScroll, true)
    const y = pageY()
    const rect = section.getBoundingClientRect()
    const top = rect.top + y
    const above = rect.bottom <= 0
    const height = section.offsetHeight
    section.classList.add('is-static')
    const removed = height - section.offsetHeight
    if (isIOS) {
      // блок ниже экрана укорачивается незаметно сам, а блок выше экрана оставляет вставку
      if (above) park(removed)
    } else {
      const shift = clamp(y - top, 0, removed)
      // ставим место от старой позиции, а не «на столько-то вверх»: у конца страницы браузер
      // уже сам поджал прокрутку к новой высоте, и поправка удвоилась бы
      if (shift > 0) scrollTo(y - shift)
    }
    window.ScrollTrigger?.refresh()
  }
  const collapseWhenIdle = () => {
    clearTimeout(idle)
    idle = setTimeout(() => {
      if (!finger && offScreen()) collapse()
    }, 220)
  }

  function finish() {
    cancelAnimationFrame(autoRaf)
    auto = false
    done = true
    shown = target = 1
    render(1)
    onDone?.()
    collapseWhenIdle()
  }

  // зритель вернулся наверх, не досмотрев
  const playOut = () => {
    auto = true
    const from = shown
    const dur = clamp((1 - from) * 1800, 500, 1800)
    let t0 = 0
    const tick = (t) => {
      if (!t0) t0 = t
      const f = clamp((t - t0) / dur, 0, 1)
      shown = target = from + (1 - from) * f
      render(shown)
      if (f < 1) autoRaf = requestAnimationFrame(tick)
      else finish()
    }
    cancelAnimationFrame(raf)
    raf = 0
    autoRaf = requestAnimationFrame(tick)
  }

  function onScroll() {
    if (done) {
      collapseWhenIdle()
      return
    }
    if (auto) return
    const a = Math.min(progress() / end, 1)
    if (a > target) go(a)
    else if (target > 0.02 && (target - a) * end * travel() > 24) playOut()
  }

  if (preview) {
    section.classList.add('is-static')
    render(1)
    done = true
    return { get done() { return true }, complete() {} }
  }
  // высоту компенсируем сами; если браузер тоже «держит якорь», поправка удваивается и страница прыгает
  root.style.overflowAnchor = 'none'
  document.body.style.overflowAnchor = 'none'

  document.addEventListener('touchstart', () => { finger = true }, { passive: true })
  for (const type of ['touchend', 'touchcancel']) {
    document.addEventListener(type, (e) => {
      finger = e.touches.length > 0
      if (done && !section.classList.contains('is-static')) collapseWhenIdle()
    }, { passive: true })
  }

  target = shown = Math.min(progress() / end, 1)
  render(shown)
  if (shown >= 1) finish()
  else document.addEventListener('scroll', onScroll, { passive: true, capture: true })
  if (shown < 1) window.addEventListener('resize', () => render(shown))
  // сцену можно доиграть и касанием: тогда она считается просмотренной
  return { get done() { return done }, complete() { if (!done) finish() } }
}
