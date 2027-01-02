/*
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/.
 *
 * Дуговая карусель. Основа: Arc Flow Carousel из Hyperiux Vault
 * (https://vault.hyperiux.com), Copyright (c) 2026 Hyperiux,
 * registry/effects/carousels/arc-flow-carousel в репозитории
 * github.com/hyperiux-immersion-labs/hyperiux-components.
 *
 * Что изменено: переписано без React; карточки берутся из разметки
 * приглашения (фото, марка, штемпель), под дугой стоит подпись к той,
 * что в центре; добавлены точки, неспешный автоповорот, доводка до карточки,
 * нажатие на соседнюю карточку и защита от прокрутки страницы на свайпе вбок.
 */
import { $$, preview } from './core.js'

const DRAG_RATE = 14
const RATE = 5.5
const LAG = 0.85 // крайние карточки отстают от пальца: движение расходится волной
const AUTO_MS = 4400
const REST_MS = 7000

const clamp = (v, a, b) => Math.min(b, Math.max(a, v))
const mod = (v, n) => ((v % n) + n) % n

export function arcGallery(section, { label = 'Фотографии' } = {}) {
  const gsap = window.gsap
  const figures = $$('figure.card', section)
  if (!gsap || preview || figures.length < 2) return null
  const total = figures.length
  const items = figures.map((figure) => ({
    caption: figure.querySelector('figcaption')?.innerHTML || '',
    parts: Array.from(figure.children).filter((node) => node.tagName !== 'FIGCAPTION'),
  }))

  const root = document.createElement('div')
  root.className = 'arc'
  root.innerHTML = `<div class="arc__stage" tabindex="0" role="group" aria-roledescription="карусель" aria-label="${label}"></div><p class="arc__note" aria-live="off"></p><div class="arc__dots"></div>`
  figures[0].before(root)
  figures.forEach((figure) => figure.remove())
  const [stage, note, dots] = root.children

  const marks = items.map((_, i) => {
    const dot = document.createElement('button')
    dot.type = 'button'
    dot.setAttribute('aria-label', `Фото ${i + 1} из ${total}`)
    dot.addEventListener('click', () => {
      let turn = mod(i - active, total)
      if (turn > total / 2) turn -= total
      target = (Math.round(target / size.step) + turn) * size.step
      rest()
    })
    dots.append(dot)
    return dot
  })

  const size = { w: 220, h: 314, radius: 660, step: 0.35, cx: 190, cy: 830, max: 1 }
  const slots = []
  let current = 0
  let target = 0
  let active = -1
  let dragging = false
  let pointer = null
  let startX = 0
  let lastX = 0
  let samples = []
  let shown = 0
  let idleUntil = 0
  let nextAuto = 0
  let running = false

  // копия карточки; у штемпелей свои id, иначе подпись по кругу цепляется за чужой контур
  function makeSlot(k) {
    const slot = document.createElement('div')
    slot.className = 'arc__slot'
    const card = document.createElement('div')
    card.className = 'arc__card'
    for (const part of items[k % total].parts) {
      const copy = part.cloneNode(true)
      copy.querySelectorAll?.('[id]').forEach((node) => {
        const id = `${node.id}-${k}`
        copy.querySelectorAll(`[href="#${node.id}"]`).forEach((ref) => ref.setAttribute('href', `#${id}`))
        node.id = id
      })
      if (copy.tagName === 'IMG') {
        copy.loading = 'eager'
        copy.draggable = false
        if (k >= total) copy.alt = ''
      }
      card.append(copy)
    }
    if (k >= total) card.setAttribute('aria-hidden', 'true')
    slot.append(card)
    stage.append(slot)
    slots.push({ slot, card, offset: current })
  }

  function measure() {
    const width = stage.offsetWidth
    if (!width) return
    const w = clamp(width * 0.64, 180, 300)
    const h = w / 0.7
    const radius = width * 1.75
    const step = (w * 1.05) / radius
    const reach = Math.min(1, (width / 2 + w * 1.1) / radius)
    const max = Math.asin(reach) + 0.1
    // при новой ширине остаёмся на той же карточке
    const at = Math.round(target / size.step)
    Object.assign(size, { w, h, radius, step, cx: width / 2, cy: 12 + h / 2 + radius, max })
    current = target = at * step
    // нижние дальние углы соседних карточек уже за краем экрана, под них место не нужно
    stage.style.height = `${Math.ceil(12 + h + radius * (1 - Math.cos(step)) + 14)}px`
    const need = Math.ceil((max * 2) / step) + 2
    for (let k = slots.length; k < Math.max(total, Math.ceil(need / total) * total); k++) makeSlot(k)
    slots.forEach((item) => {
      item.offset = current
      item.slot.style.width = `${w}px`
      item.slot.style.height = `${h}px`
    })
    draw(1)
    fit()
  }

  // подписи разной длины: под самую высокую держим место, чтобы страница не дёргалась при смене фото
  function fit() {
    const shownNow = note.innerHTML
    note.style.minHeight = '0'
    let tallest = 0
    for (const item of items) {
      note.innerHTML = item.caption
      tallest = Math.max(tallest, note.offsetHeight)
    }
    note.innerHTML = shownNow
    note.style.minHeight = `${tallest}px`
  }

  function draw(dt) {
    const { w, h, radius, step, cx, cy, max } = size
    const span = slots.length * step
    const half = span / 2
    const base = (i, offset) => mod(i * step - offset + half, span) - half
    const rate = dragging ? DRAG_RATE : RATE
    slots.forEach((item, i) => {
      const far = clamp(Math.abs(base(i, item.offset)) / max, 0, 1)
      const follow = 1 - Math.exp(-Math.max(rate * (1 - far * LAG), rate * 0.6) * dt)
      item.offset += (current - item.offset) * follow
      const angle = base(i, item.offset)
      if (Math.abs(angle) > max) {
        item.slot.style.visibility = 'hidden'
        return
      }
      item.slot.style.visibility = 'visible'
      const x = cx + radius * Math.sin(angle) - w / 2
      const y = cy - radius * Math.cos(angle) - h / 2
      const scale = 1 - Math.min(1, Math.abs(angle) / step) * 0.08
      item.slot.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) rotate(${angle.toFixed(4)}rad) scale(${scale.toFixed(4)})`
      item.slot.style.zIndex = String(Math.round((half - Math.abs(angle)) * 1000))
      // появление: от середины к краям
      const delay = Math.min(1, Math.abs(angle) / max) * 0.45
      const p = clamp((shown - delay) / (1 - delay), 0, 1)
      const eased = 1 - (1 - p) ** 3
      item.card.style.opacity = eased.toFixed(3)
      item.card.style.transform = `translate3d(0, ${((1 - eased) * h * 0.35).toFixed(1)}px, 0)`
    })
    const index = mod(Math.round(current / step), total)
    if (index === active) return
    const first = active < 0
    active = index
    marks.forEach((dot, i) => dot.classList.toggle('is-on', i === index))
    note.innerHTML = items[index].caption
    if (!first) gsap.fromTo(note, { autoAlpha: 0, y: 10 }, { autoAlpha: 1, y: 0, duration: 0.5, ease: 'power2.out', overwrite: true })
  }

  function tick(_time, deltaMs) {
    const dt = Math.min(deltaMs, 50) / 1000
    const now = performance.now()
    if (!dragging && now > idleUntil && now > nextAuto && !held()) {
      nextAuto = now + AUTO_MS
      target = (Math.round(target / size.step) + 1) * size.step
    }
    const delta = target - current
    current = Math.abs(delta) < 0.00005 ? target : current + delta * (1 - Math.exp(-(dragging ? DRAG_RATE : RATE) * dt))
    if (shown < 1) shown = Math.min(1, shown + dt / 1.1)
    draw(dt)
  }

  // гость трогает карусель: автоповорот ждёт, а смену подписи можно озвучить
  function rest() {
    idleUntil = performance.now() + REST_MS
    note.setAttribute('aria-live', 'polite')
  }

  // под курсором мыши и при фокусе с клавиатуры карусель стоит
  const mouse = window.matchMedia('(hover: hover) and (pointer: fine)')
  function held() {
    return (mouse.matches && root.matches(':hover')) || !!root.querySelector(':focus-visible')
  }

  // как в карусели на главной: свайп вбок не должен двигать страницу
  let touchX = 0
  let touchY = 0
  let axis = null
  stage.addEventListener('touchstart', (e) => {
    touchX = e.touches[0].clientX
    touchY = e.touches[0].clientY
    axis = e.touches.length > 1 ? 'y' : null // два пальца: это увеличение, не трогаем
  }, { passive: true })
  stage.addEventListener('touchmove', (e) => {
    if (!axis) {
      const dx = Math.abs(e.touches[0].clientX - touchX)
      const dy = Math.abs(e.touches[0].clientY - touchY)
      if (Math.max(dx, dy) < 3) return
      axis = dx > dy ? 'x' : 'y'
    }
    if (axis === 'x' && e.cancelable) e.preventDefault()
  }, { passive: false })

  stage.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return
    dragging = true
    pointer = e.pointerId
    startX = lastX = e.clientX
    target = current
    samples = [{ t: performance.now(), value: target }]
    stage.setPointerCapture?.(e.pointerId)
    rest()
  })
  stage.addEventListener('pointermove', (e) => {
    if (!dragging || e.pointerId !== pointer) return
    target -= ((e.clientX - lastX) * 1.2) / size.radius
    lastX = e.clientX
    const now = performance.now()
    samples.push({ t: now, value: target })
    while (samples.length > 2 && now - samples[0].t > 90) samples.shift()
    rest()
  })
  const release = (e) => {
    if (!dragging || e.pointerId !== pointer) return
    dragging = false
    const first = samples[0]
    const last = samples[samples.length - 1]
    const dt = (last.t - first.t) / 1000
    const flick = dt > 0.008 ? clamp((last.value - first.value) / dt / RATE, -size.step * 1.4, size.step * 1.4) : 0
    // нажатие без движения по соседней карточке выводит её в центр
    let turn = 0
    if (e.type === 'pointerup' && Math.abs(e.clientX - startX) < 6) {
      const box = stage.getBoundingClientRect()
      const side = e.clientX - box.left - box.width / 2
      if (Math.abs(side) > size.w / 2) turn = Math.sign(side)
    }
    target = (Math.round((target + flick) / size.step) + turn) * size.step
    rest()
  }
  stage.addEventListener('pointerup', release)
  stage.addEventListener('pointercancel', release)
  stage.addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return
    e.preventDefault()
    target = (Math.round(target / size.step) + (e.key === 'ArrowRight' ? 1 : -1)) * size.step
    rest()
  })

  measure()
  document.fonts.ready.then(fit)
  new ResizeObserver(() => {
    if (Math.abs(stage.offsetWidth / 2 - size.cx) > 1) measure()
  }).observe(stage)
  new IntersectionObserver(([entry]) => {
    if (entry.isIntersecting === running) return
    running = entry.isIntersecting
    if (running) {
      nextAuto = performance.now() + AUTO_MS * 0.8
      gsap.ticker.add(tick)
    } else gsap.ticker.remove(tick)
  }, { rootMargin: '0px 0px -12% 0px' }).observe(stage)

  return root
}
