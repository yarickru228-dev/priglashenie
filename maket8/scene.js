// Макет 8: журнал открывается как настоящий разворот, в середине номера раскладывается постер.
import { $, start, gate, onOpen, clamp, fillDates } from '../assets/invite/core.js'
import { scrolly } from '../assets/invite/scrolly.js'

const gsap = window.gsap
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)
start()

/* ---------- обложка переворачивается вокруг корешка ---------- */
const cover = $('.cover')
gsap.set('.hero__head', { autoAlpha: 0, y: 30 })
onOpen(() => gsap.to('.hero__head', { autoAlpha: 1, y: 0, duration: 1.2, ease: 'power3.out', delay: 0.15 }))

gate({
  cover,
  button: $('.cover__open'),
  content: $('main'),
  open: () => new Promise((done) => {
    const dim = { v: 1 }
    gsap.timeline({ onComplete: done })
      .to('.mag', { rotationY: -178, duration: 1.7, ease: 'power2.inOut' }, 0)
      .to('.mag__shade', { opacity: 0.55, duration: 0.85, ease: 'power1.in' }, 0)
      .to(dim, { v: 0, duration: 1.2, ease: 'power1.inOut', onUpdate: () => cover.style.setProperty('--dim', dim.v) }, 0.2)
      .to(cover, { autoAlpha: 0, duration: 0.35 }, 1.45)
  }),
})

/* ---------- постер из трёх сгибов ---------- */
const poster = $('.poster')
const sheet = $('#poster-sheet')
const panels = []
let parent = poster
for (let i = 0; i < 3; i++) {
  const panel = document.createElement('div')
  panel.className = `panel panel--${i}`
  const front = document.createElement('div')
  front.className = 'panel__front'
  const clip = document.createElement('div')
  clip.className = 'panel__clip'
  clip.append(sheet.content.cloneNode(true))
  const shade = document.createElement('i')
  shade.className = 'panel__shade'
  front.append(clip, shade)
  const back = document.createElement('div')
  back.className = 'panel__back'
  if (i === 1) {
    const note = document.createElement('p')
    note.textContent = 'Листайте: постер разворачивается'
    back.append(note)
  }
  panel.append(front, back)
  parent.append(panel)
  parent = panel
  panels.push(panel)
}
fillDates(poster)

scrolly($('.fold'), {
  stage: $('.fold__stage'),
  end: 0.88,
  lead: 0.25,
  render(p) {
    const open = [1, ease(clamp((p - 0.12) / 0.36, 0, 1)), ease(clamp((p - 0.52) / 0.36, 0, 1))]
    for (let i = 1; i < 3; i++) {
      const angle = 180 * (1 - open[i])
      panels[i].style.transform = `translateZ(${i === 1 ? 2 : 1}px) rotateX(${angle}deg)`
      const fold = Math.sin((angle * Math.PI) / 180)
      panels[i].querySelector('.panel__shade').style.opacity = String(fold * 0.55)
      panels[i - 1].querySelector('.panel__shade').style.opacity = String(fold * 0.3)
    }
    // сложенный постер держится по центру и подрастает вниз по мере раскрытия
    const strip = poster.offsetHeight / 3
    poster.style.transform = `translate3d(0, ${((2 - open[1] - open[2]) * strip) / 2}px, 0) rotate(${(1 - open[2]) * -2}deg)`
    $('.fold__cap').classList.toggle('is-on', p > 0.9)
  },
})
