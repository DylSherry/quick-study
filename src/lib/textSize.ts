/** Text follows the size chosen on the phone, up to a point: past that, rounds no longer fit one screen. */
const MOST = 1.25
export function textSize() {
  const probe = document.createElement('i'), size = (css: string) => { probe.style.cssText = `position:absolute;visibility:hidden;${css}`; return parseFloat(getComputedStyle(probe).fontSize) }
  document.documentElement.append(probe)
  // The browser's own setting, Android's text size, then the iPhone's.
  const base = size('font-size:medium') / 16, android = size('font-size:calc(100px * env(preferred-text-scale, 1))') / 100
  const apple = CSS.supports('-webkit-touch-callout', 'none') ? size('font:-apple-system-body') / 17 : 1
  probe.remove()
  // Tablets are held further away.
  const tablet = Math.min(innerWidth, innerHeight) >= 700 ? 1.12 : 1
  document.documentElement.style.fontSize = `${16 * Math.min(MOST, Math.max(1, base, android, apple) * tablet)}px`
}
