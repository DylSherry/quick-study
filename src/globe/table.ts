// The periodic table, drawn on a 2D canvas. It answers to the same calls as the globe, so screens can use either.
import type { Frame, Lean, Place, RGB, Theme } from './engine'

export type Cell = Place & { symbol: string; number: number }
const COLS = 18, ROWS = 9.4, MAX_CELL = 92
/** Cells narrower than this (CSS pixels) are hard to hit with a finger. */
const FINGER = 30
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v))
const css = (c: RGB, a = 1) => `rgb(${c[0]} ${c[1]} ${c[2]} / ${a})`
const lum = (c: RGB) => { const [r, g, b] = c.map((v) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b }
const DARK: RGB = [13, 17, 23], WHITE: RGB = [255, 255, 255]
const ink = (c: RGB) => (lum(c) > 0.24 ? DARK : WHITE)

/** A picture of the whole table, with a little room around the edge. */
type Shot = { c: HTMLCanvasElement; w: number; key: string }
const EDGE = 0.35, SHOT_MAX = 2048, GLIDE = 420, SOFT = 14

export class Table {
  zoom = 1
  progress = 0
  /** Off while finding: only elements that have been painted show what they are. */
  labels = true
  /** Labels shown while the rest are off, and empty squares waiting for an answer. '?' marks the one being asked. */
  private marks = new Map<number, string>()
  private holes = new Set<number>()
  onTap: (place: number) => void = () => {}
  onCrowd: (() => boolean) | null = null
  onLean: (l: Lean) => void = () => {}
  places: Cell[]
  private canvas: HTMLCanvasElement
  private g: CanvasRenderingContext2D
  private cx = COLS / 2; private cy = ROWS / 2
  private frame = { x: 0, y: 0, w: 300, h: 300 }
  private dpr = 1; private w = 1
  private theme!: Theme
  private colours: RGB[] = []
  private told = new Set<number>()
  private pops = new Map<number, number>()
  private active = -1
  private vel = [0, 0]
  private fly: { a: number[]; b: number[] } | null = null
  /** Something other than a colouring-in changed, so everything needs drawing. */
  private all = true
  /**
   * A glide moves two pictures of the table, one with close-up lettering and one without, fading between them.
   * The graphics chip does that by itself, so nothing is drawn until the glide lands and the real table takes over.
   */
  private film: HTMLDivElement
  private shots: Shot[] = []
  private runs: Animation[] = []
  private names = new Map<string, number>()
  private raf = 0; private last = 0

  constructor(canvas: HTMLCanvasElement, places: Cell[]) {
    this.canvas = canvas; this.places = places
    this.g = canvas.getContext('2d')!
    this.film = document.createElement('div')
    this.film.style.cssText = 'position:fixed;left:0;right:0;overflow:hidden;pointer-events:none;visibility:hidden'
    // Soft edges above and below, like the drawn table has.
    for (const side of ['top', 'bottom']) { const e = document.createElement('i'); e.style.cssText = `position:absolute;z-index:1;left:0;right:0;${side}:0;height:${SOFT}px;background:linear-gradient(to ${side === 'top' ? 'bottom' : 'top'},var(--bg),transparent)`; this.film.append(e) }
    canvas.after(this.film)
    this.listen()
  }
  setTheme(t: Theme) { this.theme = t; this.wake() }
  setColors(f: (i: number) => RGB) { this.colours = this.places.map((_, i) => f(i)); this.told.clear(); this.pops.clear(); this.marks = new Map(); this.holes.clear(); this.wake() }
  /** What to show while labels are off. */
  mark(marks: Map<number, string>, holes: Iterable<number> = []) { this.marks = marks; this.holes = new Set(holes); this.wake() }
  /** Showing what it is, so not an answer. */
  isMarked(i: number) { return !this.labels && this.marks.has(i) && this.marks.get(i) !== '?' }
  /** Colour one in and show what it is. */
  paint(i: number, c: RGB, _fromCentre = false) { this.colours[i] = c; this.told.add(i); this.holes.delete(i); this.marks.delete(i); this.pops.set(i, 0); this.wake(false) }
  select(i: number) { this.active = i; this.wake() }
  flyTo(i: number, zoom = this.zoom) { const [x, y] = this.places[i].center!; this.go(x - 0.5, y - 0.5, zoom) }
  /** Frame these cells. */
  show(is: number[], most = 2.4) {
    this.framed = null
    const xs = is.map((i) => this.places[i].center![0]), ys = is.map((i) => this.places[i].center![1]), c = this.fit()
    const x0 = Math.min(...xs) - 1, x1 = Math.max(...xs), y0 = Math.min(...ys) - 1, y1 = Math.max(...ys)
    this.go((x0 + x1) / 2, (y0 + y1) / 2, Math.min(this.frame.w / ((x1 - x0 + 1) * c.w), this.frame.h / ((y1 - y0 + 0.6) * c.h), most))
    this.framed = { is, most }
  }
  /** The cells being framed, so they stay framed when the space around them changes. */
  private framed: { is: number[]; most: number } | null = null
  level(zoom = 1) { this.go(COLS / 2, ROWS / 2, zoom) }
  /** Straight back to the whole table, for when nobody is looking. */
  rest() { this.land(); this.vel = [0, 0]; this.zoom = 1; this.hold(); this.wake() }
  twirl() { this.level() }
  zoomTo(z: number) { this.go(this.cx, this.cy, z) }
  setFrame(f: Frame & { w?: number; h?: number }, _glide = false) {
    const n = { x: f.x, y: f.y, w: f.w ?? f.r * 2, h: f.h ?? f.r * 2 }, o = this.frame
    if (n.x === o.x && n.y === o.y && n.w === o.w && n.h === o.h) return
    // The card below can change size mid-glide: carry on to the same spot in the new space.
    const goal = this.fly?.b, framed = this.framed
    this.land(); this.frame = n; this.hold(); this.wake()
    if (framed) this.show(framed.is, framed.most); else if (goal) this.go(goal[0], goal[1], goal[2])
  }
  resize(cssW: number, devW: number, devH: number) {
    this.land(true)
    this.w = cssW; this.dpr = devW / cssW
    if (this.canvas.width !== devW || this.canvas.height !== devH) { this.canvas.width = devW; this.canvas.height = devH }
    cancelAnimationFrame(this.raf); this.raf = 0; this.draw(); this.wake()
  }

  /** Size of a cell with the whole table in view. Tall cells use a phone's shape better. */
  private fit() { const w = Math.min(this.frame.w / COLS, this.frame.h / (ROWS * 1.12), 58); return { w, h: clamp(this.frame.h / ROWS, w * 1.12, w * 1.5) } }
  private cell() { const c = this.fit(); return { w: c.w * this.zoom, h: c.h * this.zoom } }
  private max() { return Math.max(1, MAX_CELL / this.fit().w) }
  /** Keep the table on screen. */
  private hold() {
    this.zoom = clamp(this.zoom, 1, this.max())
    const c = this.cell(), side = (view: number, size: number, n: number, at: number) => { const half = view / 2 / size; return half * 2 >= n ? n / 2 : clamp(at, half - 0.35, n - half + 0.35) }
    this.cx = side(this.frame.w, c.w, COLS, this.cx); this.cy = side(this.frame.h, c.h, ROWS, this.cy)
  }
  private go(x: number, y: number, z: number) {
    this.land(); this.vel = [0, 0]; this.framed = null
    const now = [this.cx, this.cy, this.zoom]
    // Aim for a spot that can really be reached, so the glide ends softly instead of hitting an edge.
    ;[this.cx, this.cy, this.zoom] = [x, y, z]; this.hold()
    const to = [this.cx, this.cy, this.zoom]
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { this.wake(); return }
    if (to.every((v, i) => Math.abs(v - now[i]) < 0.001)) { this.wake(); return }
    ;[this.cx, this.cy, this.zoom] = now
    this.fly = { a: now, b: to }
    this.wake()
  }
  private wake(all = true) { this.all ||= all; if (!this.raf) { this.last = 0; this.raf = requestAnimationFrame(this.tick) } }
  private tick = (now: number) => {
    const dt = this.last ? Math.min(34, now - this.last) : 16
    this.last = now; this.raf = 0
    let more = false
    // Set off on the next frame, once whatever else changed with it is in place. Until it lands there is nothing to draw.
    if (this.fly) { if (!this.runs.length) this.takeOff(); return }
    if (Math.hypot(...this.vel) > 0.01) {
      const c = this.cell()
      this.cx -= (this.vel[0] * dt) / c.w; this.cy -= (this.vel[1] * dt) / c.h
      this.vel = this.vel.map((v) => v * 0.994 ** dt); this.hold(); more = true
    }
    const whole = this.all || more || this.touches.size > 0, popping = [...this.pops.keys()]
    this.all = false
    for (const [i, t] of this.pops) { const n = t + dt / 340; if (n >= 1) this.pops.delete(i); else { this.pops.set(i, n); more = true } }
    if (whole) this.draw(); else for (const i of popping) this.draw(i)
    if (more || this.touches.size) this.raf = requestAnimationFrame(this.tick)
    // In a Find round the next move is nearly always a tap that zooms in, so have its pictures ready.
    clearTimeout(this.soon)
    if (!more && !this.touches.size && this.onCrowd) this.soon = window.setTimeout(() => { if (!this.fly && this.onCrowd && !this.touches.size && this.zoom < 1.01 && this.fit().w < FINGER) { this.shot(0, 46 / this.fit().w); this.shot(1, 1) } }, 180)
  }

  private box(i: number) {
    const { w, h } = this.cell(), [x, y] = this.places[i].center!
    return { x: this.frame.x + (x - 1 - this.cx) * w, y: this.frame.y + (y - 1 - this.cy) * h, w, h }
  }
  /** Draw cells of this size, with the table's top left corner at x0, y0 (CSS pixels, k device pixels each). */
  private cells(g: CanvasRenderingContext2D, c: { w: number; h: number }, x0: number, y0: number, k: number, want: (i: number, x: number, y: number) => boolean) {
    const gap = Math.max(1, Math.round(c.w * 0.07 * k)), rad = c.w * 0.2 * k
    const order = this.places.map((_, i) => i).sort((a, b) => Number(this.pops.has(a) || a === this.active) - Number(this.pops.has(b) || b === this.active))
    for (const i of order) {
      const [col0, row0] = this.places[i].center!, bx = x0 + (col0 - 1) * c.w, by = y0 + (row0 - 1) * c.h
      if (!want(i, bx, by)) continue
      // Whole device pixels keep every edge sharp.
      let x = Math.round(bx * k), y = Math.round(by * k), w = Math.round((bx + c.w) * k) - x - gap, h = Math.round((by + c.h) * k) - y - gap
      const t = this.pops.get(i), grow = t === undefined ? 0 : Math.sin(Math.PI * t) * 0.3
      if (grow) { x -= (w * grow) / 2; y -= (h * grow) / 2; w *= 1 + grow; h *= 1 + grow }
      const col = this.colours[i], plain = Math.max(...col) - Math.min(...col) < 40
      if (this.holes.has(i)) {
        const o = Math.max(1, c.w * 0.045) * k, asked = this.marks.get(i) === '?'
        g.fillStyle = css(this.theme.surface); g.beginPath(); g.roundRect(x, y, w, h, rad); g.fill()
        g.lineWidth = asked ? o * 1.6 : o; g.strokeStyle = asked ? css(this.theme.accent) : css(ink(this.theme.page), 0.45); g.beginPath(); g.roundRect(x + o / 2, y + o / 2, w - o, h - o, rad); g.stroke()
        if (asked) { const s = Math.min(w * 0.62, h * 0.5); g.font = `700 ${s}px Inter, system-ui, sans-serif`; g.textAlign = 'center'; g.fillStyle = css(this.theme.accent); g.fillText('?', x + w / 2, y + h / 2 + s * 0.36) }
        continue
      }
      g.fillStyle = css(col); g.beginPath(); g.roundRect(x, y, w, h, rad); g.fill()
      if (i === this.active) { const o = Math.max(1.5, c.w * 0.05) * k; g.lineWidth = o; g.strokeStyle = css(ink(this.theme.page)); g.beginPath(); g.roundRect(x - o / 2, y - o / 2, w + o, h + o, rad + o / 2); g.stroke() }
      const known = this.labels || this.told.has(i) || this.marks.has(i), big = c.w >= FINGER, e = this.places[i]
      g.fillStyle = css(ink(col), plain && i !== this.active ? 0.62 : 1); g.textAlign = 'center'; g.textBaseline = 'alphabetic'
      if (known) {
        const s = Math.min(w * (big ? 0.44 : 0.58), h * 0.42), name = c.w >= 58
        g.font = `700 ${s}px Inter, system-ui, sans-serif`
        g.fillText(e.symbol, x + w / 2, y + h / 2 + s * (name ? 0.3 : big ? 0.45 : 0.36))
        if (name) {
          // How wide each name is at size 1, measured once.
          let one = this.names.get(e.name)
          if (!one) { g.font = '600 100px Inter, system-ui, sans-serif'; one = g.measureText(e.name).width / 100; this.names.set(e.name, one) }
          g.font = `600 ${Math.min(w * 0.16, (w * 0.9) / one)}px Inter, system-ui, sans-serif`
          g.fillText(e.name, x + w / 2, y + h * 0.82)
        }
      }
      if (big) { g.font = `600 ${Math.max(9 * k, w * 0.19)}px Inter, system-ui, sans-serif`; g.textAlign = 'left'; g.globalAlpha = 0.8; g.fillText(String(e.number), x + w * 0.11, y + Math.max(9 * k, w * 0.19) + h * 0.07); g.globalAlpha = 1 }
    }
  }
  /** A picture at this zoom, reused as long as the table still looks the same. */
  private shot(n: number, zoom: number): Shot {
    const f = this.fit(), c = { w: f.w * zoom, h: f.h * zoom }, W = (COLS + EDGE * 2) * c.w, H = (ROWS + EDGE * 2) * c.h, k = Math.min(this.dpr, SHOT_MAX / W)
    const key = [c.w, c.h, k, this.labels, this.active, [...this.told], [...this.marks].join(), [...this.holes], this.colours.join(';'), this.fonts].join('|')
    const old = this.shots[n]
    if (old?.key === key) return old
    const e = old?.c ?? document.createElement('canvas')
    if (!old) this.film.prepend(e)
    e.width = Math.round(W * k); e.height = Math.round(H * k)
    e.style.cssText = `position:absolute;left:0;top:0;width:${W}px;height:${H}px;transform-origin:0 0;will-change:transform,opacity`
    this.cells(e.getContext('2d')!, c, EDGE * c.w, EDGE * c.h, k, () => true)
    return (this.shots[n] = { c: e, w: zoom, key })
  }
  /** Bumped when the real lettering arrives, so older pictures aren't reused. */
  fonts = 0
  private soon = 0
  private takeOff() {
    const { a, b } = this.fly!, f = this.fit(), zs = [Math.max(a[2], b[2]), Math.min(a[2], b[2])], box = this.frame, top = box.y - box.h / 2 - SOFT, out = b[2] < a[2]
    this.film.style.top = `${top}px`; this.film.style.height = `${box.h + SOFT * 2}px`
    const at = ([x, y, z]: number[], own: number) => `translate(${box.x - (x + EDGE) * f.w * z}px,${box.y - top - (y + EDGE) * f.h * z}px) scale(${z / own})`
    const timing = { duration: GLIDE, easing: 'cubic-bezier(.25,.8,.35,1)', fill: 'both' } as const
    this.runs = zs.map((z, n) => {
      const s = this.shot(n, z)
      // The far-off look sits underneath; the close-up one fades in or out over it.
      return s.c.animate([{ transform: at(a, z) }, { transform: at(b, z) }], timing)
    })
    this.runs.push(this.shots[0].c.animate([{ opacity: out ? 1 : 0 }, { opacity: out ? 0 : 1 }], { ...timing, easing: 'linear' }))
    this.film.append(...[...this.film.querySelectorAll('i')])
    this.film.style.visibility = 'visible'
    this.g.setTransform(1, 0, 0, 1, 0, 0); this.g.clearRect(0, 0, this.canvas.width, this.canvas.height)
    this.runs[0].onfinish = () => this.land(true)
  }
  /** How far along the glide is, 0 to 1. */
  private get along() { return Number(this.runs[0]?.effect?.getComputedTiming().progress ?? 0) }
  /** Hand back to the drawn table, wherever the glide has got to. */
  private land(done = false) {
    if (!this.fly) return
    const { a, b } = this.fly, t = done ? 1 : this.along, z = a[2] + (b[2] - a[2]) * t
    // The picture slides in step with its size, so the middle follows from that.
    const k = Math.abs(b[2] - a[2]) < 0.001 ? t : ((1 / a[2] - 1 / z) / (1 / a[2] - 1 / b[2]))
    ;[this.cx, this.cy, this.zoom] = done ? b : [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, z]
    this.fly = null; const runs = this.runs; this.runs = []
    this.draw(); this.film.style.visibility = 'hidden'
    runs.forEach((r) => { r.onfinish = null; r.cancel() })
    this.wake()
  }
  /** Everything, or only the patch around one cell. */
  private draw(only = -1) {
    const { g, dpr: k, frame: f } = this
    if (!this.theme || !this.colours.length) return
    const c = this.cell(), top = f.y - f.h / 2, x0 = f.x - this.cx * c.w, y0 = f.y - this.cy * c.h, p = only < 0 ? null : this.box(only)
    g.setTransform(1, 0, 0, 1, 0, 0)
    // Room for a cell to swell as it colours in, and for the ring around a chosen one.
    const patch = p && [p.x - c.w * 0.3, p.y - c.h * 0.3, c.w * 1.6, c.h * 1.6]
    g.save()
    if (patch) { const [x, y, w, h] = patch.map((v) => Math.round(v * k)); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.clearRect(x, y, w, h) } else g.clearRect(0, 0, this.canvas.width, this.canvas.height)
    this.cells(g, c, x0, y0, k, (_, x, y) => {
      if (x + c.w < 0 || x > this.w || y + c.h < top - 20 || y > top + f.h + 20) return false
      return !patch || !(x + c.w * 1.3 < patch[0] || x - c.w * 0.3 > patch[0] + patch[2] || y + c.h * 1.3 < patch[1] || y - c.h * 0.3 > patch[1] + patch[3])
    })
    // Zoomed in, the table fades out before it reaches the text above and below it.
    if (this.zoom > 1.01) {
      const H = this.canvas.height, a = top * k, z = (top + f.h) * k, soft = SOFT * k
      if (!patch) { g.clearRect(0, 0, this.canvas.width, Math.max(0, a - soft)); g.clearRect(0, z + soft, this.canvas.width, Math.max(0, H - z - soft)) }
      g.globalCompositeOperation = 'destination-out'
      const fade = (from: number, to: number) => { const l = g.createLinearGradient(0, from, 0, to); l.addColorStop(0, '#000'); l.addColorStop(1, '#0000'); return l }
      g.fillStyle = fade(a - soft, a); g.fillRect(0, a - soft, this.canvas.width, soft)
      g.fillStyle = fade(z + soft, z); g.fillRect(0, z, this.canvas.width, soft)
      g.globalCompositeOperation = 'source-over'
    }
    g.restore()
  }

  /** The cell under a finger, or the nearest if it only just missed. */
  pick(x: number, y: number): number {
    if (Math.abs(y - this.frame.y) > this.frame.h / 2 + 10) return -1
    let best = 12, at = -1, open = this.cell().w * 0.45, gap = -1
    this.places.forEach((_, i) => {
      const b = this.box(i), d = Math.hypot(Math.max(b.x - x, 0, x - b.x - b.w), Math.max(b.y - y, 0, y - b.y - b.h))
      if (d < best) { best = d; at = i }
      if (!this.isMarked(i) && d < open) { open = d; gap = i }
    })
    // A tap that only just caught a labelled square was meant for the empty one beside it.
    return at >= 0 && this.isMarked(at) && gap >= 0 ? gap : at
  }
  /** How far to zoom in before a tap can be trusted, or 0 if it already can. */
  crowd(x: number, y: number): number { return this.cell().w >= FINGER || this.pick(x, y) < 0 ? 0 : 46 / this.fit().w }

  private touches = new Map<number, { x: number; y: number }>()
  private listen() {
    const c = this.canvas
    let travel = 0, start = 0, pinched = false, trail: { t: number; x: number; y: number }[] = []
    const mid = () => { const p = [...this.touches.values()], n = p.length; return { x: p.reduce((s, q) => s + q.x, 0) / n, y: p.reduce((s, q) => s + q.y, 0) / n, gap: n > 1 ? Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y) : 0 } }
    /** Zoom while the point under the finger stays put. */
    const about = (x: number, y: number, z: number) => {
      const a = this.cell(), u = this.cx + (x - this.frame.x) / a.w, v = this.cy + (y - this.frame.y) / a.h
      this.zoom = clamp(z, 1, this.max()); const b = this.cell()
      this.cx = u - (x - this.frame.x) / b.w; this.cy = v - (y - this.frame.y) / b.h
    }
    c.addEventListener('pointerdown', (e) => {
      if (this.touches.size >= 2) return
      try { c.setPointerCapture(e.pointerId) } catch { /* synthetic events */ }
      if (!this.touches.size) { travel = Math.hypot(...this.vel) > 0.08 || (this.fly && this.along < 0.85) ? 99 : 0; start = e.timeStamp; pinched = false; trail = [] } else pinched = true
      this.land(); this.vel = [0, 0]; this.framed = null
      this.touches.set(e.pointerId, { x: e.clientX, y: e.clientY }); this.wake()
    })
    c.addEventListener('pointermove', (e) => {
      if (!this.touches.has(e.pointerId)) return
      const a = mid(); this.touches.set(e.pointerId, { x: e.clientX, y: e.clientY }); const b = mid()
      travel += Math.hypot(b.x - a.x, b.y - a.y)
      if (a.gap && b.gap) about(b.x, b.y, (this.zoom * b.gap) / a.gap)
      const s = this.cell(); this.cx -= (b.x - a.x) / s.w; this.cy -= (b.y - a.y) / s.h
      this.hold()
      trail.push({ t: e.timeStamp, x: b.x, y: b.y }); while (trail.length > 2 && e.timeStamp - trail[0].t > 60) trail.shift()
      this.wake()
    })
    const end = (e: PointerEvent) => {
      if (!this.touches.delete(e.pointerId)) return
      if (this.touches.size) { trail = []; return }
      const a = trail[0], z = trail.at(-1)
      if (e.type === 'pointerup' && !pinched && travel < 9 && e.timeStamp - start < 500) {
        const near = this.onCrowd ? this.crowd(e.clientX, e.clientY) : 0
        if (near) { if (this.onCrowd!()) { const s = this.cell(); this.go(this.cx + (e.clientX - this.frame.x) / s.w, this.cy + (e.clientY - this.frame.y) / s.h, near) } }
        else this.onTap(this.pick(e.clientX, e.clientY))
      } else if (a && z && !pinched && z.t > a.t && e.timeStamp - z.t < 60) { const dt = Math.max(8, z.t - a.t); this.vel = [(z.x - a.x) / dt, (z.y - a.y) / dt].map((v) => clamp(v, -4, 4)) }
      this.wake()
    }
    c.addEventListener('pointerup', end); c.addEventListener('pointercancel', end)
    c.addEventListener('wheel', (e) => { e.preventDefault(); this.land(); about(e.clientX, e.clientY, this.zoom * Math.exp(-e.deltaY * 0.002)); this.hold(); this.wake() }, { passive: false })
  }
}
