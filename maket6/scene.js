// Макет 6, фильм о паре: на входе у билета отрывают корешок, по настоящему ракорду идёт отсчёт «3, 2, 1»,
// кадры плёнки проходят через свет проектора, с календаря отрываются листки, открытка переворачивается.
import { $, $$, date, gate, loop, onOpen, onceVisible, preview, start, wait } from '../assets/invite/core.js'

const gsap = window.gsap
const ScrollTrigger = window.ScrollTrigger
gsap.registerPlugin(ScrollTrigger)
start()

const ART = '../assets/invite/art/'
const cover = $('.cover')
const usedCover = !document.documentElement.classList.contains('skip-cover')

/* ---------- имена по буквам, как титры ---------- */
const names = $('.hero__names')
{
  const text = names.textContent
  names.setAttribute('aria-label', text)
  names.textContent = ''
  text.split(' ').forEach((word, i) => {
    if (i) names.append(' ')
    const w = document.createElement('span')
    w.className = 'word'
    w.setAttribute('aria-hidden', 'true')
    for (const c of word) {
      const ch = document.createElement('span')
      ch.className = 'ch'
      ch.textContent = c
      w.append(ch)
    }
    names.append(w)
  })
}
gsap.set('.hero__names .ch', { autoAlpha: 0, yPercent: 40 })
gsap.set(['.hero__date', '.hero__place'], { autoAlpha: 0, y: 14 })
gsap.set('.hero__still img', { scale: 1.16 })
if (usedCover && !preview) gsap.set('.hero__flash', { opacity: 1 })

let started = false
function intro() {
  if (started) return
  started = true
  gsap
    .timeline()
    .to('.hero__flash', { opacity: 0, duration: 1.5, ease: 'power2.out' }, 0)
    .to('.hero__still img', { scale: 1, duration: 6, ease: 'power2.out' }, 0)
    .to('.hero__names .ch', { autoAlpha: 1, yPercent: 0, duration: 0.9, ease: 'power3.out', stagger: 0.06 }, 0.55)
    .to('.hero__date', { autoAlpha: 1, y: 0, duration: 0.8, ease: 'power2.out' }, 1.45)
    .to('.hero__place', { autoAlpha: 1, y: 0, duration: 0.8, ease: 'power2.out' }, 1.65)
}

/* ---------- обложка: корешок и отсчёт на ракорде ---------- */
const canvas = $('.leader')
const sprite = new Image()
sprite.src = `${ART}m6-leader.webp`
const spriteReady = new Promise((resolve) => {
  sprite.onload = resolve
  sprite.onerror = resolve
})

// f: номер кадра в спрайте (3 в ряд), t: секунды, n: цифра поверх кадра
const STEPS = [
  { f: 0, t: 0.66, n: '3' },
  { f: 3, t: 0.08 },
  { f: 1, t: 0.66, n: '2' },
  { f: 4, t: 0.08 },
  { f: 0, t: 0.66, n: '1' },
  { f: 5, t: 0.08 },
  { f: 2, t: 0.14 },
]

function leader() {
  return new Promise((resolve) => {
    if (!sprite.naturalWidth) {
      resolve()
      return
    }
    const s = Math.min(window.devicePixelRatio || 1, 2)
    const W = canvas.clientWidth
    const H = canvas.clientHeight
    canvas.width = Math.round(W * s)
    canvas.height = Math.round(H * s)
    const g = canvas.getContext('2d')
    g.setTransform(s, 0, 0, s, 0, 0)
    const fw = sprite.naturalWidth / 3
    const fh = sprite.naturalHeight / 2
    const k = Math.max(W / fw, H / fh)
    const top = (H - fh * k) / 2
    const vignette = g.createRadialGradient(W / 2, H / 2, W * 0.45, W / 2, H / 2, Math.hypot(W, H) * 0.56)
    vignette.addColorStop(0, 'rgba(0,0,0,0)')
    vignette.addColorStop(1, 'rgba(0,0,0,0.85)')
    const total = STEPS.reduce((sum, x) => sum + x.t, 0)
    let from = null
    let skip = false
    canvas.classList.add('is-on')
    canvas.addEventListener('click', () => { skip = true }, { once: true })
    const frame = (now) => {
      if (from === null) from = now
      const t = skip ? total : (now - from) / 1000
      if (t >= total) {
        g.fillStyle = '#fff6e2'
        g.fillRect(0, 0, W, H)
        resolve()
        return
      }
      let passed = 0
      let step = STEPS[0]
      for (step of STEPS) {
        if (t < passed + step.t) break
        passed += step.t
      }
      const p = (t - passed) / step.t
      const jx = (Math.random() - 0.5) * 5 // кадр дрожит в окне проектора
      const jy = (Math.random() - 0.5) * 6
      g.fillStyle = '#000'
      g.fillRect(0, 0, W, H)
      g.drawImage(sprite, (step.f % 3) * fw, Math.floor(step.f / 3) * fh, fw, fh, (W - fw * k) / 2 + jx, top + jy, fw * k, fh * k)
      if (step.n) {
        const cx = W / 2 + jx
        const cy = top + fh * k * 0.57 + jy // перекрестие на кадре
        const R = Math.hypot(W, H)
        const a = -Math.PI / 2 + p * Math.PI * 2
        g.beginPath()
        g.moveTo(cx, cy)
        g.arc(cx, cy, R, -Math.PI / 2, a)
        g.closePath()
        g.fillStyle = 'rgba(10, 5, 1, 0.42)'
        g.fill()
        g.beginPath()
        g.moveTo(cx, cy)
        g.lineTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R)
        g.strokeStyle = 'rgba(250, 238, 208, 0.85)'
        g.lineWidth = 2
        g.stroke()
        g.font = `700 ${Math.round(W * 0.6)}px "Old Standard TT", Georgia, serif`
        g.textAlign = 'center'
        g.textBaseline = 'middle'
        g.shadowColor = 'rgba(0, 0, 0, 0.8)'
        g.shadowBlur = 26
        g.fillStyle = '#fbf0d4'
        g.fillText(step.n, cx, cy + W * 0.02)
        g.shadowBlur = 0
      }
      // мерцание, царапина и пылинки поверх ракорда
      g.fillStyle = `rgba(255, 240, 205, ${Math.random() * 0.09})`
      g.fillRect(0, 0, W, H)
      if (Math.random() < 0.55) {
        g.fillStyle = 'rgba(255, 244, 216, 0.4)'
        g.fillRect(Math.random() * W, 0, 1.2, H)
      }
      g.fillStyle = 'rgba(18, 9, 3, 0.55)'
      for (let i = 0; i < 4; i++) {
        g.beginPath()
        g.arc(Math.random() * W, Math.random() * H, Math.random() * 2.4, 0, Math.PI * 2)
        g.fill()
      }
      g.fillStyle = vignette
      g.fillRect(0, 0, W, H)
      requestAnimationFrame(frame)
    }
    requestAnimationFrame(frame)
  })
}

async function enter() {
  const tk = $('.tk')
  const body = $('.tk__body')
  const stub = $('.tk__stub')
  await Promise.race([Promise.all([spriteReady, document.fonts?.load('700 80px "Old Standard TT"', '123')]), wait(1600)])
  await gsap
    .timeline()
    .to('.cover__open', { autoAlpha: 0, y: 12, duration: 0.25, ease: 'power2.in' }, 0)
    .to(tk, { x: -4, duration: 0.05, yoyo: true, repeat: 3, ease: 'none' }, 0)
    .add(() => tk.classList.add('is-torn'))
    .to(stub, { y: 16, rotation: 3, duration: 0.18, ease: 'power2.out' })
    .to(stub, { y: () => window.innerHeight * 0.62, x: 52, rotation: 26, duration: 0.72, ease: 'power2.in' })
    .to(body, { y: -26, duration: 0.5, ease: 'power3.out' }, '<')
    .to(body, { autoAlpha: 0, duration: 0.3, ease: 'power1.in' }, '-=0.2')
    .to(canvas, { opacity: 1, duration: 0.16 }, '-=0.06')
  await leader()
  await gsap.to(cover, { autoAlpha: 0, duration: 0.3, ease: 'power1.in' })
}

gate({ cover, button: $('.cover__open'), content: $('.invite'), open: enter })
onOpen(intro)

/* ---------- заголовки проступают слева направо ---------- */
const wipeFrom = { clipPath: 'inset(-30% 100% -40% 0)' }
const wipeTo = { clipPath: 'inset(-30% 0% -40% 0)' }
if (!preview) {
  for (const title of $$('.title, #rsvp-title, .bill__title')) {
    gsap.set(title, wipeFrom)
    onceVisible(title, () => gsap.to(title, { ...wipeTo, duration: 1.1, ease: 'power2.inOut', clearProps: 'clipPath' }))
  }
}

/* ---------- письмо: выезжает, на него ставят марку, строки пишутся ---------- */
const letter = $('.letter')
if (!preview) {
  const words = []
  for (const p of $$('.letter__p', letter)) {
    const parts = p.textContent.split(' ')
    p.textContent = ''
    parts.forEach((part, i) => {
      if (i) p.append(' ')
      const w = document.createElement('span')
      w.className = 'w'
      w.textContent = part
      p.append(w)
      words.push(w)
    })
  }
  gsap.set(letter, { autoAlpha: 0, y: 70, rotation: -4 })
  gsap.set(words, { autoAlpha: 0, y: 6 })
  gsap.set(['.letter__stamp', '.letter__sign'], { autoAlpha: 0 })
  onceVisible(
    letter,
    () => {
      gsap
        .timeline()
        .to(letter, { autoAlpha: 1, y: 0, rotation: -0.8, duration: 1, ease: 'power3.out' }, 0)
        .fromTo('.letter__stamp', { autoAlpha: 0, scale: 2, rotation: 22 }, { autoAlpha: 1, scale: 1, rotation: 5, duration: 0.42, ease: 'power3.in' }, 0.45)
        .to(letter, { y: 3, duration: 0.08, yoyo: true, repeat: 1 }, 0.87)
        .to(words, { autoAlpha: 1, y: 0, duration: 0.4, ease: 'power2.out', stagger: 0.026 }, 0.9)
        .to('.letter__sign', { autoAlpha: 1, duration: 0.8 }, '>-0.2')
    },
    '0px 0px -16% 0px',
  )
}

/* ---------- плёнка: кадр в окне проектора светлеет, под ним проступает подпись ---------- */
if (!preview) {
  for (const frame of $$('.frame')) {
    const figure = frame.querySelector('figure')
    if (!figure) continue
    const dim = document.createElement('i')
    dim.className = 'frame__dim'
    dim.setAttribute('aria-hidden', 'true')
    frame.append(dim)
    gsap.set(dim, { opacity: 0.74 })
    gsap
      .timeline({ scrollTrigger: { trigger: frame, start: 'top 86%', end: 'bottom 14%', scrub: 0.3 } })
      .to(dim, { opacity: 0, duration: 0.34, ease: 'none' })
      .to({}, { duration: 0.32 })
      .to(dim, { opacity: 0.74, duration: 0.34, ease: 'none' })
    gsap.fromTo(figure.querySelector('img'), { scale: 1.12, yPercent: -4 }, { scale: 1.12, yPercent: 4, ease: 'none', scrollTrigger: { trigger: frame, start: 'top bottom', end: 'bottom top', scrub: true } })
    const caption = figure.querySelector('figcaption')
    gsap.set(caption, { autoAlpha: 0, y: 16 })
    ScrollTrigger.create({ trigger: frame, start: 'center 72%', once: true, onEnter: () => gsap.to(caption, { autoAlpha: 1, y: 0, duration: 0.8, ease: 'power3.out' }) })
  }
  gsap.to('.film__reel img', { rotation: 960, ease: 'none', scrollTrigger: { trigger: '.film', start: 'top bottom', end: 'bottom top', scrub: 0.8 } })
}

/* ---------- отрывной календарь: три листка улетают, день свадьбы обводят ---------- */
const stack = $('.tear__stack')
const monthName = new Intl.DateTimeFormat('ru-RU', { month: 'long' })
const weekdayName = new Intl.DateTimeFormat('ru-RU', { weekday: 'long' })
const leaves = [3, 2, 1, 0].map((back, i) => {
  const day = new Date(date)
  day.setDate(day.getDate() - back)
  const leaf = document.createElement('div')
  leaf.className = 'tear__leaf'
  leaf.style.zIndex = String(4 - i)
  const month = document.createElement('span')
  const name = monthName.format(day)
  month.textContent = name.charAt(0).toUpperCase() + name.slice(1)
  const number = document.createElement('b')
  number.textContent = String(day.getDate())
  const weekday = document.createElement('span')
  weekday.textContent = weekdayName.format(day)
  leaf.append(month, number, weekday)
  stack.append(leaf)
  return leaf
})
const SVG = 'http://www.w3.org/2000/svg'
const ring = document.createElementNS(SVG, 'svg')
ring.setAttribute('class', 'tear__ring')
ring.setAttribute('viewBox', '0 0 130 80')
const stroke = document.createElementNS(SVG, 'path')
// овал от руки: не замкнут ровно и чуть заезжает сам на себя
stroke.setAttribute('d', 'M 86 9 C 44 -1 6 14 5 41 C 4 66 34 76 66 75 C 101 74 126 60 125 38 C 124 17 98 5 64 7 C 52 8 42 10 36 13')
ring.append(stroke)
leaves[leaves.length - 1].append(ring)
if (!preview) {
  const length = stroke.getTotalLength()
  gsap.set(stroke, { strokeDasharray: length, strokeDashoffset: length })
  onceVisible(
    stack,
    () => {
      const tl = gsap.timeline()
      leaves.slice(0, -1).forEach((leaf, i) => {
        const side = i % 2 ? -1 : 1
        tl.to(leaf, { rotationX: 24, rotation: side * 5, y: 10, duration: 0.26, ease: 'power1.out', transformPerspective: 600 }, 0.25 + i * 0.5)
          .to(leaf, { y: 130, x: side * 190, rotation: side * 40, duration: 0.7, ease: 'power2.in' }, '>')
          .to(leaf, { autoAlpha: 0, duration: 0.3, ease: 'power1.in' }, '<0.25')
      })
      tl.to(stroke, { strokeDashoffset: 0, duration: 0.9, ease: 'power2.inOut' }, '>-0.1')
    },
    '0px 0px -34% 0px',
  )
}

/* ---------- отсчёт: стрелка проходит круг за секунду, как на ракорде ---------- */
const face = $('.dial__face')
const sweep = $('.dial__sweep')
let tickAt = performance.now()
$('.dial').addEventListener('tick', (e) => {
  if (e.detail.unit === 'seconds') tickAt = performance.now()
})
if (!preview) {
  loop(face, () => {
    const p = Math.min(1, (performance.now() - tickAt) / 1000)
    sweep.style.setProperty('--a', `${(p * 360).toFixed(1)}deg`)
  })
}

/* ---------- открытка: переворачивается и получает штемпель ---------- */
const card = $('.postcard__inner')
const front = $('.postcard__front')
const back = $('.postcard__back')
if (!preview) {
  const mark = $('.postmark')
  gsap.set(mark, { autoAlpha: 0 })
  let marked = false
  const flip = () => {
    const turned = gsap.getProperty(card, 'rotationY') > 90
    front.style.visibility = turned ? 'hidden' : 'visible'
    back.style.visibility = turned ? 'visible' : 'hidden'
    if (!marked && gsap.getProperty(card, 'rotationY') > 168) {
      marked = true
      gsap.fromTo(mark, { autoAlpha: 0, scale: 2.4, rotation: -46 }, { autoAlpha: 1, scale: 1, rotation: -13, duration: 0.4, ease: 'power4.in' })
    }
  }
  back.style.visibility = 'hidden'
  gsap.to(card, {
    rotationY: 180,
    ease: 'power1.inOut',
    onUpdate: flip,
    scrollTrigger: { trigger: '.postcard', start: 'center 68%', end: 'center 34%', scrub: 0.6 },
  })
}

/* ---------- пластинка выезжает из конверта и крутится ---------- */
const disc = $('.vinyl__disc')
const play = (on) => {
  disc.classList.toggle('is-playing', on)
  disc.setAttribute('aria-pressed', String(on))
}
play(false)
if (!preview) {
  onceVisible(
    $('.vinyl__stage'),
    () => gsap.to(disc, { xPercent: 66, duration: 1.3, ease: 'power3.inOut', delay: 0.2, onStart: () => play(true) }),
    '0px 0px -30% 0px',
  )
}
disc.addEventListener('click', () => play(!disc.classList.contains('is-playing')))

/* ---------- костюмы и записки ---------- */
if (!preview) {
  gsap.set('.sw', { autoAlpha: 0, y: 30, rotation: (i) => (i % 2 ? 7 : -7) })
  onceVisible($('.swatches'), () => gsap.to('.sw', { autoAlpha: 1, y: 0, rotation: 0, duration: 0.8, ease: 'back.out(1.6)', stagger: 0.09 }))
  for (const memo of $$('.memos li')) {
    const turn = gsap.getProperty(memo, 'rotation')
    gsap.set(memo, { autoAlpha: 0, y: 46, rotation: turn * 4 })
    onceVisible(memo, () => gsap.to(memo, { autoAlpha: 1, y: 0, rotation: turn, duration: 0.9, ease: 'power3.out' }))
  }
}

/* ---------- ответ гостя: на анкету ставят штамп ---------- */
const stamp = $('.rsvp-stamp')
document.addEventListener('rsvp:done', (e) => {
  stamp.textContent = { yes: 'В зале', plus: 'Вдвоём', no: 'В записи' }[e.detail.going] || 'Есть ответ'
  gsap
    .timeline({ delay: 0.35 })
    .fromTo(stamp, { autoAlpha: 0, scale: 2.8, rotation: 2 }, { autoAlpha: 0.92, scale: 1, rotation: -13, duration: 0.34, ease: 'power4.in' })
    .to('.form-card', { y: 5, duration: 0.07, yoyo: true, repeat: 1 })
})

/* ---------- конец плёнки ---------- */
onceVisible($('.foot__reel'), () => gsap.to('.foot__reel img', { rotation: 720, duration: 5.5, ease: 'power3.out' }))
