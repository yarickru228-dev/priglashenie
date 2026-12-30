// «Наши три сезона»: венок из всех цветов раскрывается в дугу, и дуга крутится как колесо года.
// Приём «картинки из круга разворачиваются в дугу по прокрутке» написан здесь с нуля, на цветах Редуте.
import { clamp, lerp, loop } from '../assets/invite/core.js'
import { scrolly } from '../assets/invite/scrolly.js'

// в каждом сезоне главный цветок (первый в списке) встаёт в середину дуги
const ORDER = [1, 3, 0, 4, 2]
const COUNT = 15
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2)
const step = (p, from, length) => ease(clamp((p - from) / length, 0, 1))

export function seasonsWheel({ section, host, lists, texts, art, random, onSeason }) {
  const items = lists.flatMap((list) => ORDER.map((n) => list[n])).map(([name, ratio]) => {
    const el = new Image()
    el.className = 'flower'
    el.src = `${art}${name}.webp`
    el.alt = ''
    host.append(el)
    return { el, ratio, w: 0, h: 0, speed: 0.6 + random() * 0.7, phase: random() * 6.28, amp: 1 + random() * 1.8 }
  })
  const hint = host.querySelector('.wheel__hint')
  const state = { m: 0, focus: 2 }
  let width = 0
  let height = 0
  let season = -1

  const resize = () => {
    width = host.clientWidth
    height = host.clientHeight
    for (const item of items) {
      item.h = width * 0.4
      item.w = item.h / item.ratio
      item.el.style.width = `${item.w}px`
      item.el.style.height = `${item.h}px`
    }
  }

  const draw = (t) => {
    if (!width) return
    const still = section.classList.contains('is-static')
    const m = still ? 0 : state.m
    const focus = still ? 7 : state.focus
    const ring = width * 0.34
    const arc = width * 0.84
    const radius = ring * (arc / ring) ** m
    const summit = lerp(height * (still ? 0.5 : 0.47) - ring, height * 0.42, m)
    const cy = summit + radius
    // пока венок целый, он медленно поворачивается; раскрываясь, доворачивается до места
    const turn = still ? t * 3 : (1 - m) * (-62 + Math.sin(t * 0.35) * 8)

    items.forEach((item, i) => {
      let k = (((i - focus) % COUNT) + COUNT) % COUNT
      if (k > COUNT / 2) k -= COUNT
      const angle = lerp(k * (360 / COUNT), k * 14.6, m) + turn
      const rad = (angle * Math.PI) / 180
      const near = clamp(1 - Math.abs(k) / 3, 0, 1)
      const scale = lerp(0.72, 0.98 + 0.34 * near, m)
      const rotate = angle + lerp(64, 0, m) + Math.sin(t * item.speed + item.phase) * item.amp
      const x = width / 2 + Math.sin(rad) * radius - item.w / 2
      const y = cy - Math.cos(rad) * radius - item.h / 2
      item.el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) rotate(${rotate.toFixed(2)}deg) scale(${scale.toFixed(3)})`
      item.el.style.zIndex = m > 0.5 ? Math.round(60 - Math.abs(k) * 4) : i + 1
      // раскрывающийся венок не должен ронять цветы в углы экрана: дальние тают
      item.el.style.opacity = (1 - clamp((Math.abs(angle) - 52) / 26, 0, 1) * clamp(m * 3, 0, 1)).toFixed(2)
    })
    hint.style.opacity = clamp(1 - m * 2.6, 0, 1).toFixed(2)
  }

  const show = (next) => {
    if (next === season) return
    const previous = season
    season = next
    texts.forEach((li, i) => li.classList.toggle('is-on', i === next))
    if (previous >= 0 && next >= 0) {
      const box = host.getBoundingClientRect()
      onSeason?.(box.left + box.width / 2, box.top + height * 0.42, box.width)
    }
  }

  const render = (p) => {
    state.m = step(p, 0.06, 0.28)
    state.focus = 2 + 5 * step(p, 0.5, 0.18) + 5 * step(p, 0.74, 0.18)
    show(state.m < 0.75 ? -1 : p < 0.59 ? 0 : p < 0.83 ? 1 : 2)
  }

  new ResizeObserver(() => {
    resize()
    draw(performance.now() / 1000)
  }).observe(host)
  resize()
  scrolly(section, { stage: section.querySelector('.seasons__stage'), render, end: 0.92 })
  loop(host, draw)
  draw(0)
}
