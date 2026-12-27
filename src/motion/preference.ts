export const systemReducedMotion = typeof matchMedia === 'undefined' ? undefined
  : matchMedia('(prefers-reduced-motion: reduce), (forced-colors: active)')

export function motionAllowed():boolean {
  return typeof document !== 'undefined' && !systemReducedMotion?.matches
    && document.documentElement.dataset.reduceMotion !== 'true'
}
