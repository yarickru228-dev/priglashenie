// Движение карусели. Функции взяты из компонента 3d-curved-carousel (Blank by Craftwork):
// петля из n слайдов, расстояние до центра, точка покоя после броска и критически затухающая пружина.

/** Анимации идут всегда, даже при «уменьшить движение» в настройках (решение заказчика, декабрь 2026). */
export const REDUCED_MOTION: boolean = false

/** Wraps any index into 0..n-1. */
export function wrap(i: number, n: number): number {
  return n > 0 ? ((i % n) + n) % n : 0
}

/** Signed distance of slide i from the scroll position, taking the short way round a loop of n. */
export function offsetOf(i: number, pos: number, n: number): number {
  if (n <= 0) return 0
  return wrap(i - pos + n / 2, n) - n / 2
}

/** Where a flick comes to rest: the nearest whole slide past the release, at most `max` away. */
export function restFor(pos: number, velocity: number, max = 3): number {
  const throwTo = pos + Math.max(-max, Math.min(max, velocity * 0.18))
  return Math.round(throwTo)
}

/** One step of a critically damped spring (slides, slides/s, seconds). */
export function springStep(pos: number, vel: number, target: number, dt: number, omega = 11): [number, number] {
  const a = (target - pos) * omega * omega - vel * 2 * omega
  const v = vel + a * dt
  return [pos + v * dt, v]
}

/** "01" style counter. */
export function pad2(n: number): string {
  return n < 10 ? "0" + n : String(n)
}
