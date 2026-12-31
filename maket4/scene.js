// Макет 4: прожектор на обложке, отпечатки падают на стол, зеркальный шар спускается к танцам.
import { $, $$, start, gate, onOpen, loop, pointer, clamp } from '../assets/invite/core.js'
import { scrolly } from '../assets/invite/scrolly.js'
import { discoBall, lightSpots } from './disco.js'

const gsap = window.gsap
const ease = (t) => t * t * (3 - 2 * t)
start()

/* ---------- обложка: луч ходит по лицу и слушается пальца ---------- */
const cover = $('.cover')
const finger = pointer()
let touched = -10
addEventListener('pointermove', () => { touched = performance.now() / 1000 }, { passive: true })

const light = { x: innerWidth / 2, y: innerHeight * 0.36, r: Math.min(innerWidth * 0.58, 270) }
const paint = () => {
  cover.style.setProperty('--x', `${light.x}px`)
  cover.style.setProperty('--y', `${light.y}px`)
  cover.style.setProperty('--r', `${light.r}px`)
}
paint()
const search = loop(cover, (t) => {
  const follow = t - touched < 2.5 && finger.px > -1000
  const x = follow ? finger.px : innerWidth / 2 + Math.sin(t * 0.8) * Math.min(innerWidth, 480) * 0.15
  const y = follow ? finger.py : innerHeight * 0.35 + Math.sin(t * 1.3) * innerHeight * 0.05
  light.x += (x - light.x) * 0.07
  light.y += (y - light.y) * 0.07
  paint()
})

gsap.set('.hero__names .line > span', { yPercent: 115 })
gsap.set('.hero__cap', { autoAlpha: 0 })
onOpen(() => {
  gsap.to('.hero__names .line > span', { yPercent: 0, duration: 1.3, ease: 'power4.out', stagger: 0.14, delay: 0.1 })
  gsap.to('.hero__cap', { autoAlpha: 1, duration: 1, delay: 0.8 })
})

gate({
  cover,
  button: $('.cover__open'),
  content: $('main'),
  open: () => new Promise((done) => {
    search.stop()
    gsap.timeline({ onComplete: done })
      .to('.cover__text', { autoAlpha: 0, y: 24, duration: 0.45, ease: 'power2.in' }, 0)
      .to(light, { x: innerWidth / 2, y: innerHeight * 0.34, r: Math.hypot(innerWidth, innerHeight) * 1.6, duration: 1.5, ease: 'power2.inOut', onUpdate: paint }, 0.1)
      .to(cover, { autoAlpha: 0, duration: 0.5, ease: 'power1.inOut' }, 1.35)
  }),
})

/* ---------- отпечатки ложатся на стол ---------- */
const stage = $('.stack__stage')
const prints = $$('.print')
const ROT = [-4, 3, -2.5, 3.5]

scrolly($('.stack'), {
  stage,
  end: 0.9,
  render(p) {
    const drop = stage.offsetHeight * 0.9
    const down = prints.map((_, i) => (i ? ease(clamp((p - 0.08 - (i - 1) * 0.29) / 0.25, 0, 1)) : 1))
    prints.forEach((print, i) => {
      const t = down[i]
      const over = down.slice(i + 1).reduce((sum, v) => sum + v, 0)
      print.style.transform = `translate3d(${(1 - t) * (i % 2 ? 46 : -46)}px, ${(1 - t) * drop}px, 0) rotate(${ROT[i] * (2.4 - 1.4 * t)}deg) scale(${1 - over * 0.028})`
      print.style.filter = over > 0.01 ? `brightness(${1 - Math.min(over, 2) * 0.2})` : ''
    })
  },
})

/* ---------- зеркальный шар ---------- */
const floor = $('.disco__stage')
const hang = $('.disco__hang')
const ball = discoBall($('.disco__ball canvas'), $('.disco__ball img'))
const spots = lightSpots($('.disco__spots'), $('.disco__sprite'))
const words = $$('.disco__title span')
const caption = $('.disco__cap')

let progress = 0
let angle = 0
let lift = 0

scrolly($('.disco'), {
  stage: floor,
  end: 0.86,
  lead: 0.4,
  render(p) {
    progress = p
    lift = (ease(clamp(p / 0.46, 0, 1)) - 1) * floor.offsetHeight * 0.42
    hang.style.transform = `translate3d(0, ${lift}px, 0)`
    words[0].classList.toggle('is-lit', p > 0.52)
    words[1].classList.toggle('is-lit', p > 0.7)
    caption.classList.toggle('is-on', p > 0.86)
  },
})

loop(floor, (t, dt) => {
  angle += dt * 0.5
  const turn = angle + progress * 3.4
  ball?.draw(turn)
  hang.style.transform = `translate3d(0, ${lift}px, 0) rotate(${Math.sin(t * 0.9) * 0.6}deg)`
  const center = (hang.offsetTop + lift + hang.offsetWidth / 2) / (floor.offsetHeight || 1)
  spots(turn, clamp((progress - 0.2) / 0.4, 0, 1), center)
})
