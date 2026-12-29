// Макет 3 «Танец цветов»: букет с обложки перетекает в первый экран и кружится вальсом.
import { $, $$, preview, gate, onOpen, onceVisible, rng, start } from '../assets/invite/core.js'

const gsap = window.gsap
const ScrollTrigger = window.ScrollTrigger
gsap.registerPlugin(ScrollTrigger)
start()

const cover = $('.cover')
const heroFlowers = $$('.hero .fl')
const coverFlowers = $$('.cover .fl')
const angle = (el) => parseFloat(getComputedStyle(el).getPropertyValue('--r')) || 0

// Поворот держит GSAP, чтобы потом анимировать тот же самый transform.
for (const el of [...coverFlowers, ...heroFlowers]) gsap.set(el, { rotation: angle(el) })

const heroText = $$('.hero__names, .hero__pre, .hero__date')
gsap.set(heroText, { autoAlpha: 0, y: 12 })

// Где стоит основание стебля, в координатах экрана, без учёта поворота.
function anchor(el) {
  const parent = el.offsetParent.getBoundingClientRect()
  const ox = parseFloat(getComputedStyle(el).getPropertyValue('--ox')) || 0.5
  return {
    x: parent.left + el.offsetLeft + ox * el.offsetWidth,
    y: parent.top + el.offsetTop + el.offsetHeight,
    w: el.offsetWidth,
  }
}

let danced = false
function waltz() {
  danced = true
  const tl = gsap.timeline()
  // Ставим цветы первого экрана точно туда, где они нарисованы на обложке.
  for (const hero of heroFlowers) {
    const twin = coverFlowers.find((c) => c.dataset.f === hero.dataset.f)
    const a = anchor(twin)
    const b = anchor(hero)
    gsap.set(hero, { x: a.x - b.x, y: a.y - b.y, scale: a.w / b.w, rotation: angle(twin) })
  }
  tl.to('.cover__text', { autoAlpha: 0, y: -14, duration: 0.5, ease: 'power2.in' }, 0)
  tl.to(cover, { autoAlpha: 0, duration: 0.2, ease: 'none' }, 0.46)
  const rand = rng(11)
  heroFlowers.forEach((hero, i) => {
    const at = 0.7 + i * 0.07
    const turn = angle(hero)
    const swing = (rand() > 0.5 ? 1 : -1) * (16 + rand() * 12)
    // разные кривые по осям дают дугу, а не прямую
    tl.to(hero, { x: 0, duration: 2, ease: 'power2.inOut' }, at)
    tl.to(hero, { y: 0, duration: 2, ease: 'power3.out' }, at)
    tl.to(hero, { scale: 1, duration: 1.8, ease: 'power3.inOut' }, at)
    tl.to(hero, { rotation: turn + swing, duration: 0.95, ease: 'power2.out' }, at)
    tl.to(hero, { rotation: turn, duration: 1.3, ease: 'sine.inOut' }, at + 0.95)
  })
  tl.to(heroText, { autoAlpha: 1, y: 0, duration: 1, ease: 'power3.out', stagger: 0.18 }, 1.2)
  return tl
}

gate({
  cover,
  button: $('.cover__open'),
  content: $('.invite'),
  // Обложку убираем, как только она растаяла; танец доигрывает уже на первом экране.
  open: () => new Promise((resolve) => waltz().call(resolve, null, 0.68)),
})

/* ---------- лёгкое покачивание: каждый цветок в своём ритме ---------- */
function sway(list, amp) {
  const rand = rng(29)
  return list.map((el) =>
    gsap.to(el, {
      rotation: `+=${(rand() > 0.5 ? 1 : -1) * (amp + rand() * amp)}`,
      duration: 2.8 + rand() * 1.8,
      ease: 'sine.inOut',
      yoyo: true,
      repeat: -1,
      paused: true,
    }),
  )
}

onOpen(() => {
  if (!danced) gsap.set(heroText, { autoAlpha: 1, y: 0 })
  gsap.delayedCall(danced ? 2.4 : 0.2, () => {
    const swings = sway(heroFlowers, 1)
    new IntersectionObserver(([e]) => swings.forEach((t) => (e.isIntersecting ? t.play() : t.pause()))).observe($('.hero'))
  })
})

/* ---------- заголовки пишутся, как по линейке ---------- */
for (const title of $$('.script')) {
  gsap.set(title, { clipPath: 'inset(-20% 100% -20% 0)' })
  onceVisible(title, () => gsap.to(title, { clipPath: 'inset(-20% 0% -20% 0)', duration: 1.6, ease: 'power2.inOut', clearProps: 'clipPath' }))
}

if (!preview) {
  /* слои расходятся с разной скоростью */
  heroFlowers.forEach((el, i) => {
    gsap.to(el, {
      yPercent: i < 2 ? -22 : i < 4 ? -46 : -14,
      ease: 'none',
      scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true },
    })
  })
  gsap.to('.hero__text', { yPercent: -40, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } })

  for (const fl of $$('.season__fl')) {
    gsap.fromTo(fl, { rotation: fl.closest('.season--flip') ? 14 : -14, y: 30 }, {
      rotation: fl.closest('.season--flip') ? -5 : 5,
      y: -20,
      ease: 'none',
      scrollTrigger: { trigger: fl.parentElement, start: 'top bottom', end: 'bottom top', scrub: true },
    })
  }

  /* венок делает треть оборота, пока секция проезжает через экран */
  const ring = $$('.waltz__b')
  const state = { turn: -70 }
  const spin = () => {
    for (const [i, b] of ring.entries()) {
      const a = i * 60 + state.turn
      b.style.transform = `rotate(${a}deg) translateY(calc(var(--d) * -1)) rotate(${-a * 0.7}deg)`
    }
  }
  spin()
  gsap.to(state, {
    turn: 70,
    ease: 'none',
    onUpdate: spin,
    scrollTrigger: { trigger: '.waltz', start: 'top bottom', end: 'bottom top', scrub: 0.6 },
  })

  /* букет в подвале встаёт из-за края */
  gsap.from('.g', {
    yPercent: 72,
    duration: 1.6,
    ease: 'power3.out',
    stagger: 0.09,
    scrollTrigger: { trigger: '.foot__garden', start: 'top 85%', once: true },
  })

  gsap.from('.bloom', {
    y: 34,
    rotation: (i) => [-14, 10, -8, 12, -10][i],
    autoAlpha: 0,
    duration: 1.1,
    ease: 'back.out(1.5)',
    stagger: 0.1,
    scrollTrigger: { trigger: '.blooms', start: 'top 80%', once: true },
  })
}
