// Общая логика приглашений: дата, календарь, отсчёт, обложка, появление блоков, анкета, карта.

const root = document.documentElement

// на телефоне панель браузера прячется и меняет высоту окна: пересчёт всех прокруток на каждый такой раз дёргает страницу
window.ScrollTrigger?.config({ ignoreMobileResize: true })

export const $ = (selector, scope = document) => scope.querySelector(selector)
export const $$ = (selector, scope = document) => Array.from(scope.querySelectorAll(selector))
export const preview = root.classList.contains('preview')
export const low = preview || (navigator.deviceMemory || 8) <= 3 || (navigator.hardwareConcurrency || 8) <= 2
export const dpr = Math.min(window.devicePixelRatio || 1, preview ? 1 : low ? 1.5 : 2)
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v))
export const lerp = (a, b, t) => a + (b - a) * t
export const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
export const pad = (n) => String(n).padStart(2, '0')

export function rng(seed) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function plural(n, forms) {
  const a = Math.abs(n) % 100
  const b = a % 10
  if (a > 10 && a < 20) return forms[2]
  if (b > 1 && b < 5) return forms[1]
  if (b === 1) return forms[0]
  return forms[2]
}

/* ---------- дата ---------- */

const MONTHS = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря']
const MONTHS_NOM = ['Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь', 'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь']
const WEEKDAYS = ['воскресенье', 'понедельник', 'вторник', 'среда', 'четверг', 'пятница', 'суббота']

// data-date="+90" — ближайшая суббота не раньше чем через 90 дней (для демо), "2027-06-12" — точная дата.
export const date = (() => {
  const raw = root.dataset.date || '+90'
  const [h, m] = (root.dataset.time || '16:00').split(':').map(Number)
  let d
  if (raw.startsWith('+')) {
    d = new Date()
    d.setDate(d.getDate() + Number(raw.slice(1)))
    d.setDate(d.getDate() + ((6 - d.getDay() + 7) % 7))
  } else {
    const [y, mo, day] = raw.split('-').map(Number)
    d = new Date(y, mo - 1, day)
  }
  d.setHours(h, m, 0, 0)
  return d
})()

export const fmt = {
  day: () => String(date.getDate()),
  dd: () => pad(date.getDate()),
  mm: () => pad(date.getMonth() + 1),
  yy: () => String(date.getFullYear()).slice(2),
  yyyy: () => String(date.getFullYear()),
  month: () => MONTHS[date.getMonth()],
  Month: () => MONTHS_NOM[date.getMonth()],
  weekday: () => WEEKDAYS[date.getDay()],
  long: () => `${date.getDate()} ${MONTHS[date.getMonth()]} ${date.getFullYear()}`,
  dayMonth: () => `${date.getDate()} ${MONTHS[date.getMonth()]}`,
  dot: () => `${pad(date.getDate())}.${pad(date.getMonth() + 1)}.${date.getFullYear()}`,
  time: () => root.dataset.time || '16:00',
  // До какого дня ждём ответ на анкету.
  deadline: () => {
    const d = new Date(date)
    d.setDate(d.getDate() - Number(root.dataset.deadline || 30))
    return `${d.getDate()} ${MONTHS[d.getMonth()]}`
  },
}

export function fillDates(scope = document) {
  for (const el of $$('[data-fill]', scope)) {
    const format = fmt[el.dataset.fill]
    if (format) el.textContent = format()
  }
}

// Календарь месяца свадьбы. Внутри блока может лежать <template> с отметкой для дня свадьбы.
export function calendar(el) {
  const y = date.getFullYear()
  const m = date.getMonth()
  const offset = (new Date(y, m, 1).getDay() + 6) % 7
  const days = new Date(y, m + 1, 0).getDate()
  const mark = el.querySelector('template')
  const head = document.createElement('p')
  head.className = 'cal__month'
  head.textContent = `${MONTHS_NOM[m]} ${y}`
  const grid = document.createElement('ol')
  grid.className = 'cal__grid'
  grid.setAttribute('aria-label', `Свадьба ${fmt.long()}`)
  const item = (cls, text) => {
    const li = document.createElement('li')
    li.className = cls
    if (text !== undefined) {
      const span = document.createElement('span')
      span.textContent = text
      li.append(span)
    }
    grid.append(li)
    return li
  }
  for (const w of ['пн', 'вт', 'ср', 'чт', 'пт', 'сб', 'вс']) item('cal__wd', w).setAttribute('aria-hidden', 'true')
  for (let i = 0; i < offset; i++) item('cal__blank').setAttribute('aria-hidden', 'true')
  for (let d = 1; d <= days; d++) {
    const li = item('cal__day' + ((offset + d - 1) % 7 >= 5 ? ' is-weekend' : ''), String(d))
    if (d === date.getDate()) {
      li.classList.add('is-wedding')
      li.setAttribute('aria-current', 'date')
      if (mark) li.append(mark.content.cloneNode(true))
    } else {
      li.setAttribute('aria-hidden', 'true')
    }
  }
  el.append(head, grid)
}

const UNIT_FORMS = {
  days: ['день', 'дня', 'дней'],
  hours: ['час', 'часа', 'часов'],
  minutes: ['минута', 'минуты', 'минут'],
  seconds: ['секунда', 'секунды', 'секунд'],
}

// Отсчёт до свадьбы: ячейки [data-unit] с [data-num] и [data-label]. На смену числа шлёт событие tick.
export function countdown(el) {
  const cells = $$('[data-unit]', el)
  const prev = {}
  const tick = () => {
    const s = Math.max(0, Math.floor((date.getTime() - Date.now()) / 1000))
    const value = { days: Math.floor(s / 86400), hours: Math.floor(s / 3600) % 24, minutes: Math.floor(s / 60) % 60, seconds: s % 60 }
    for (const cell of cells) {
      const unit = cell.dataset.unit
      const v = value[unit]
      if (prev[unit] === v) continue
      prev[unit] = v
      const text = unit === 'days' ? String(v) : pad(v)
      const num = cell.querySelector('[data-num]')
      if (num) num.textContent = text
      const label = cell.querySelector('[data-label]')
      if (label) label.textContent = plural(v, UNIT_FORMS[unit])
      cell.dispatchEvent(new CustomEvent('tick', { bubbles: true, detail: { unit, value: v, text } }))
    }
  }
  tick()
  setInterval(tick, 1000)
}

/* ---------- обложка и прокрутка ---------- */

// Пока обложка закрыта, страница не прокручивается и не получает фокус.
export function gate({ cover, button, content, open }) {
  const done = () => {
    cover.remove()
    content.inert = false
    root.classList.remove('locked')
    root.classList.add('opened')
    document.dispatchEvent(new CustomEvent('invite:open'))
    // Пока страница была заперта, позиции прокрутки могли посчитаться неверно.
    requestAnimationFrame(() => window.ScrollTrigger?.refresh())
  }
  if (root.classList.contains('skip-cover')) {
    done()
    return
  }
  // Если boot.js не загрузился, без класса js обложка скрыта, а страница осталась бы запертой.
  root.classList.add('js')
  root.classList.add('locked')
  content.inert = true
  window.scrollTo(0, 0)
  document.body.scrollTop = 0 // на айфоне прокручивается body (scroller.js)
  let started = false
  button.addEventListener('click', async () => {
    if (started) return
    started = true
    button.disabled = true
    cover.classList.add('is-opening')
    try {
      await open()
    } catch (error) {
      console.error(error)
    }
    done()
  })
}

export function onOpen(fn) {
  if (root.classList.contains('opened')) fn()
  else document.addEventListener('invite:open', fn, { once: true })
}

export function reveal(scope = document) {
  const els = $$('[data-reveal]', scope)
  if (!('IntersectionObserver' in window)) {
    els.forEach((el) => el.classList.add('is-in'))
    return
  }
  const io = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue
        entry.target.classList.add('is-in')
        io.unobserve(entry.target)
      }
    },
    { rootMargin: '0px 0px -8% 0px', threshold: 0.01 },
  )
  els.forEach((el) => io.observe(el))
}

export function onceVisible(el, fn, rootMargin = '0px 0px -10% 0px') {
  const io = new IntersectionObserver(
    ([entry]) => {
      if (!entry.isIntersecting) return
      io.disconnect()
      fn()
    },
    { rootMargin },
  )
  io.observe(el)
}

// Кадры идут только пока элемент на экране и вкладка открыта.
export function loop(el, fn) {
  let raf = 0
  let last = 0
  let visible = true
  let stopped = false
  let skip = false
  const frame = (now) => {
    raf = 0
    schedule()
    if (preview && (skip = !skip)) return
    const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016)
    last = now
    fn(now / 1000, dt)
  }
  const schedule = () => {
    if (!raf && !stopped && visible && !document.hidden) raf = requestAnimationFrame(frame)
  }
  const halt = () => {
    if (raf) cancelAnimationFrame(raf)
    raf = 0
    last = 0
  }
  const io = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    if (visible) schedule()
    else halt()
  })
  io.observe(el)
  const onVisibility = () => (document.hidden ? halt() : schedule())
  document.addEventListener('visibilitychange', onVisibility)
  schedule()
  return {
    stop() {
      stopped = true
      halt()
      io.disconnect()
      document.removeEventListener('visibilitychange', onVisibility)
    },
  }
}

// Положение пальца, мыши или наклона телефона в пределах от -1 до 1.
export function pointer() {
  const p = { x: 0, y: 0, tx: 0, ty: 0, px: -1e4, py: -1e4, down: false }
  const set = (e) => {
    p.px = e.clientX
    p.py = e.clientY
    p.tx = (e.clientX / innerWidth) * 2 - 1
    p.ty = (e.clientY / innerHeight) * 2 - 1
  }
  addEventListener('pointermove', set, { passive: true })
  addEventListener('pointerdown', (e) => { p.down = true; set(e) }, { passive: true })
  addEventListener('pointerup', () => { p.down = false; p.px = -1e4; p.py = -1e4 }, { passive: true })
  addEventListener('pointercancel', () => { p.down = false; p.px = -1e4; p.py = -1e4 }, { passive: true })
  addEventListener('deviceorientation', (e) => {
    if (e.gamma == null || p.down) return
    p.tx = clamp(e.gamma / 28, -1, 1)
    p.ty = clamp((e.beta - 45) / 28, -1, 1)
  })
  p.update = (k = 0.05) => {
    p.x += (p.tx - p.x) * k
    p.y += (p.ty - p.y) * k
  }
  return p
}

/* ---------- анкета и демо-кнопки ---------- */

let toastTimer = 0
export function toast(message) {
  let el = $('.toast')
  if (!el) {
    el = document.createElement('p')
    el.className = 'toast'
    el.setAttribute('role', 'status')
    document.body.append(el)
  }
  el.textContent = message
  requestAnimationFrame(() => el.classList.add('is-on'))
  clearTimeout(toastTimer)
  toastTimer = setTimeout(() => el.classList.remove('is-on'), 3600)
}

function demoButtons() {
  document.addEventListener('click', (e) => {
    const button = e.target.closest('[data-demo]')
    if (!button) return
    e.preventDefault()
    toast(button.dataset.demo)
  })
}

export function rsvp(form) {
  const error = form.querySelector('.rsvp__error')
  const done = form.parentElement.querySelector('.rsvp__done')
  form.addEventListener('submit', (e) => {
    e.preventDefault()
    const name = form.elements.namedItem('name')
    const going = form.querySelector('input[name="going"]:checked')
    let message = ''
    if (!name.value.trim()) {
      message = 'Напишите имя и фамилию.'
      name.setAttribute('aria-invalid', 'true')
      name.focus()
    } else if (!going) {
      message = 'Отметьте, получится ли прийти.'
      form.querySelector('input[name="going"]').focus()
    }
    if (error) error.textContent = message
    if (message) return
    name.removeAttribute('aria-invalid')
    form.hidden = true
    done.hidden = false
    done.focus({ preventScroll: true })
    done.scrollIntoView({ block: 'nearest' })
    document.dispatchEvent(new CustomEvent('rsvp:done', { detail: { going: going.value } }))
  })
}

/* ---------- нарисованная карта ---------- */

export function mapArt(canvas, o = {}) {
  const c = {
    seed: 7, bg: '#eee', block: '#e4e4e4', road: '#fff', main: '#fff', water: '#b9d3e6', park: '#cfe0c3', pin: '#b0525c', dot: '#fff', ...o,
  }
  const draw = () => {
    const rect = canvas.getBoundingClientRect()
    if (!rect.width) return
    const s = Math.min(2, window.devicePixelRatio || 1)
    canvas.width = Math.round(rect.width * s)
    canvas.height = Math.round(rect.height * s)
    const g = canvas.getContext('2d')
    const W = rect.width
    const H = rect.height
    const R = rng(c.seed)
    g.setTransform(s, 0, 0, s, 0, 0)
    g.fillStyle = c.bg
    g.fillRect(0, 0, W, H)
    g.save()
    g.translate(W / 2, H / 2)
    g.rotate((R() - 0.5) * 0.7)
    g.translate(-W, -H)
    for (let x = 0; x < W * 2; x += 30 + R() * 26) {
      for (let y = 0; y < H * 2; y += 24 + R() * 22) {
        if (R() > 0.45) continue
        g.fillStyle = c.block
        g.fillRect(x + 4, y + 4, 14 + R() * 20, 10 + R() * 16)
      }
    }
    g.strokeStyle = c.road
    g.lineWidth = 3
    for (let x = 0; x < W * 2; x += 46 + R() * 30) line(g, x, 0, x + (R() - 0.5) * 30, H * 2)
    for (let y = 0; y < H * 2; y += 40 + R() * 28) line(g, 0, y, W * 2, y + (R() - 0.5) * 30)
    g.restore()
    g.fillStyle = c.park
    for (let i = 0; i < 3; i++) blob(g, R, W * (0.08 + R() * 0.84), H * (0.1 + R() * 0.8), 18 + R() * 34)
    g.lineCap = 'round'
    g.strokeStyle = c.water
    g.lineWidth = 18
    g.beginPath()
    g.moveTo(-20, H * (0.72 + R() * 0.2))
    g.bezierCurveTo(W * 0.3, H * 0.45, W * 0.62, H * 1.05, W + 20, H * (0.55 + R() * 0.2))
    g.stroke()
    g.strokeStyle = c.main
    g.lineWidth = 9
    g.beginPath()
    g.moveTo(-10, H * 0.3)
    g.quadraticCurveTo(W * 0.45, H * 0.58, W + 10, H * 0.22)
    g.stroke()
    g.beginPath()
    g.moveTo(W * 0.62, -10)
    g.quadraticCurveTo(W * 0.42, H * 0.5, W * 0.54, H + 10)
    g.stroke()
    const px = W / 2
    const py = H * 0.46
    g.fillStyle = 'rgba(0,0,0,0.18)'
    g.beginPath()
    g.ellipse(px, py + 2, 9, 3, 0, 0, Math.PI * 2)
    g.fill()
    g.fillStyle = c.pin
    g.beginPath()
    g.moveTo(px, py)
    g.bezierCurveTo(px - 4, py - 10, px - 14, py - 16, px - 14, py - 26)
    g.arc(px, py - 26, 14, Math.PI, 0)
    g.bezierCurveTo(px + 14, py - 16, px + 4, py - 10, px, py)
    g.fill()
    g.fillStyle = c.dot
    g.beginPath()
    g.arc(px, py - 26, 5, 0, Math.PI * 2)
    g.fill()
  }
  new ResizeObserver(draw).observe(canvas)
}

function line(g, x1, y1, x2, y2) {
  g.beginPath()
  g.moveTo(x1, y1)
  g.lineTo(x2, y2)
  g.stroke()
}

function blob(g, R, x, y, r) {
  g.beginPath()
  for (let i = 0; i <= 10; i++) {
    const a = (i / 10) * Math.PI * 2
    const k = r * (0.7 + R() * 0.6)
    const px = x + Math.cos(a) * k
    const py = y + Math.sin(a) * k * 0.7
    if (i === 0) g.moveTo(px, py)
    else g.lineTo(px, py)
  }
  g.closePath()
  g.fill()
}

// Цвета карты берутся из переменных --map-* самого холста.
function cssMap(canvas) {
  const style = getComputedStyle(canvas)
  const colors = {}
  for (const key of ['bg', 'block', 'road', 'main', 'water', 'park', 'pin', 'dot']) {
    const value = style.getPropertyValue(`--map-${key}`).trim()
    if (value) colors[key] = value
  }
  mapArt(canvas, { seed: Number(canvas.dataset.seed || 7), ...colors })
}

/* ---------- запуск ---------- */

export function fonts(list, ms = 2500) {
  if (!document.fonts) return Promise.resolve()
  return Promise.race([Promise.all(list.map(([font, text]) => document.fonts.load(font, text))), wait(ms)]).catch(() => {})
}

export function start() {
  window.__inviteReady = true
  fillDates()
  $$('[data-calendar]').forEach(calendar)
  $$('[data-countdown]').forEach(countdown)
  $$('form[data-rsvp]').forEach(rsvp)
  $$('canvas.map').forEach(cssMap)
  demoButtons()
  onOpen(() => reveal())
}
