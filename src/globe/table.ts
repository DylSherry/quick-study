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

export class Table {
  zoom = 1
  progress = 0
  /** Off while finding: only elements that have been painted show what they are. */
  labels = true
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
  private fly: { t: number; a: number[]; b: number[] } | null = null
  private raf = 0; private last = 0

  constructor(canvas: HTMLCanvasElement, places: Cell[]) {
    this.canvas = canvas; this.places = places
    this.g = canvas.getContext('2d')!
    this.listen()
  }
  setTheme(t: Theme) { this.theme = t; this.wake() }
  setColors(f: (i: number) => RGB) { this.colours = this.places.map((_, i) => f(i)); this.told.clear(); this.pops.clear(); this.wake() }
  /** Colour one in and show what it is. */
  paint(i: number, c: RGB, _fromCentre = false) { this.colours[i] = c; this.told.add(i); this.pops.set(i, 0); this.wake() }
  select(i: number) { this.active = i; this.wake() }
  flyTo(i: number, zoom = this.zoom) { const [x, y] = this.places[i].center!; this.go(x - 0.5, y - 0.5, zoom) }
  /** Frame these cells. */
  show(is: number[]) {
    const xs = is.map((i) => this.places[i].center![0]), ys = is.map((i) => this.places[i].center![1]), c = this.fit()
    const x0 = Math.min(...xs) - 1, x1 = Math.max(...xs), y0 = Math.min(...ys) - 1, y1 = Math.max(...ys)
    this.go((x0 + x1) / 2, (y0 + y1) / 2, Math.min(this.frame.w / ((x1 - x0 + 1) * c.w), this.frame.h / ((y1 - y0 + 0.6) * c.h), 2.4))
  }
  level(zoom = 1) { this.go(COLS / 2, ROWS / 2, zoom) }
  twirl() { this.level() }
  zoomTo(z: number) { this.go(this.cx, this.cy, z) }
  setFrame(f: Frame & { w?: number; h?: number }, _glide = false) { this.frame = { x: f.x, y: f.y, w: f.w ?? f.r * 2, h: f.h ?? f.r * 2 }; this.hold(); this.wake() }
  resize(cssW: number, devW: number, devH: number) {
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
    this.vel = [0, 0]
    const now = [this.cx, this.cy, this.zoom]
    // Aim for a spot that can really be reached, so the glide ends softly instead of hitting an edge.
    ;[this.cx, this.cy, this.zoom] = [x, y, z]; this.hold()
    const to = [this.cx, this.cy, this.zoom]
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { this.fly = null; this.wake(); return }
    ;[this.cx, this.cy, this.zoom] = now
    this.fly = { t: 0, a: now, b: to }
    this.wake()
  }
  private wake() { if (!this.raf) { this.last = 0; this.raf = requestAnimationFrame(this.tick) } }
  private tick = (now: number) => {
    const dt = this.last ? Math.min(40, now - this.last) : 16
    this.last = now; this.raf = 0
    let more = false
    if (this.fly) {
      const f = this.fly; f.t = Math.min(1, f.t + dt / 460)
      const e = 1 - (1 - f.t) ** 3
      this.zoom = f.a[2] * (f.b[2] / f.a[2]) ** e
      // Move in step with the zoom, so the target travels in a straight line.
      const k = Math.abs(f.b[2] - f.a[2]) < 0.01 ? e : (1 / f.a[2] - 1 / this.zoom) / (1 / f.a[2] - 1 / f.b[2])
      this.cx = f.a[0] + (f.b[0] - f.a[0]) * k; this.cy = f.a[1] + (f.b[1] - f.a[1]) * k
      if (f.t >= 1) this.fly = null; else more = true
    } else if (Math.hypot(...this.vel) > 0.01) {
      const c = this.cell()
      this.cx -= (this.vel[0] * dt) / c.w; this.cy -= (this.vel[1] * dt) / c.h
      this.vel = this.vel.map((v) => v * 0.994 ** dt); this.hold(); more = true
    }
    for (const [i, t] of this.pops) { const n = t + dt / 340; if (n >= 1) this.pops.delete(i); else { this.pops.set(i, n); more = true } }
    this.draw()
    if (more || this.touches.size) this.raf = requestAnimationFrame(this.tick)
  }

  private box(i: number) {
    const { w, h } = this.cell(), [x, y] = this.places[i].center!
    return { x: this.frame.x + (x - 1 - this.cx) * w, y: this.frame.y + (y - 1 - this.cy) * h, w, h }
  }
  private draw() {
    const { g, dpr: k, frame: f } = this
    if (!this.theme || !this.colours.length) return
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, this.canvas.width, this.canvas.height)
    const c = this.cell(), gap = Math.max(1, Math.round(c.w * 0.07 * k)), rad = c.w * 0.2 * k, top = f.y - f.h / 2
    const order = this.places.map((_, i) => i).sort((a, b) => Number(this.pops.has(a) || a === this.active) - Number(this.pops.has(b) || b === this.active))
    for (const i of order) {
      const b = this.box(i)
      if (b.x + b.w < 0 || b.x > this.w || b.y + b.h < top - 20 || b.y > top + f.h + 20) continue
      // Whole device pixels keep every edge sharp.
      let x = Math.round(b.x * k), y = Math.round(b.y * k), w = Math.round((b.x + b.w) * k) - x - gap, h = Math.round((b.y + b.h) * k) - y - gap
      const t = this.pops.get(i), grow = t === undefined ? 0 : Math.sin(Math.PI * t) * 0.3
      if (grow) { x -= (w * grow) / 2; y -= (h * grow) / 2; w *= 1 + grow; h *= 1 + grow }
      const col = this.colours[i], plain = Math.max(...col) - Math.min(...col) < 40
      g.fillStyle = css(col); g.beginPath(); g.roundRect(x, y, w, h, rad); g.fill()
      if (i === this.active) { const o = Math.max(1.5, c.w * 0.05) * k; g.lineWidth = o; g.strokeStyle = css(ink(this.theme.page)); g.beginPath(); g.roundRect(x - o / 2, y - o / 2, w + o, h + o, rad + o / 2); g.stroke() }
      const known = this.labels || this.told.has(i), big = c.w >= FINGER, e = this.places[i]
      g.fillStyle = css(ink(col), plain && i !== this.active ? 0.62 : 1); g.textAlign = 'center'; g.textBaseline = 'alphabetic'
      if (known) {
        const s = Math.min(w * (big ? 0.44 : 0.58), h * 0.42), name = c.w >= 58
        g.font = `700 ${s}px Inter, system-ui, sans-serif`
        g.fillText(e.symbol, x + w / 2, y + h / 2 + s * (name ? 0.3 : big ? 0.45 : 0.36))
        if (name) {
          let n = w * 0.16; g.font = `600 ${n}px Inter, system-ui, sans-serif`
          const wide = g.measureText(e.name).width
          if (wide > w * 0.9) { n *= (w * 0.9) / wide; g.font = `600 ${n}px Inter, system-ui, sans-serif` }
          g.fillText(e.name, x + w / 2, y + h * 0.82)
        }
      }
      if (big) { g.font = `600 ${Math.max(9 * k, w * 0.19)}px Inter, system-ui, sans-serif`; g.textAlign = 'left'; g.globalAlpha = 0.8; g.fillText(String(e.number), x + w * 0.11, y + Math.max(9 * k, w * 0.19) + h * 0.07); g.globalAlpha = 1 }
    }
    // Zoomed in, the table fades out before it reaches the text above and below it.
    if (this.zoom > 1.01) {
      const H = this.canvas.height, a = top * k, z = (top + f.h) * k, soft = 14 * k
      g.globalCompositeOperation = 'destination-out'
      const fade = (from: number, to: number) => { const l = g.createLinearGradient(0, from, 0, to); l.addColorStop(0, '#000'); l.addColorStop(1, '#0000'); return l }
      g.fillStyle = fade(a - soft, a); g.fillRect(0, 0, this.canvas.width, a)
      g.fillStyle = fade(z + soft, z); g.fillRect(0, z, this.canvas.width, H - z)
      g.globalCompositeOperation = 'source-over'
    }
  }

  /** The cell under a finger, or the nearest if it only just missed. */
  pick(x: number, y: number): number {
    if (Math.abs(y - this.frame.y) > this.frame.h / 2 + 10) return -1
    let best = 12, at = -1
    this.places.forEach((_, i) => {
      const b = this.box(i), d = Math.hypot(Math.max(b.x - x, 0, x - b.x - b.w), Math.max(b.y - y, 0, y - b.y - b.h))
      if (d < best) { best = d; at = i }
    })
    return at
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
      if (!this.touches.size) { travel = Math.hypot(...this.vel) > 0.08 || (this.fly && this.fly.t < 0.7) ? 99 : 0; start = e.timeStamp; pinched = false; trail = [] } else pinched = true
      this.fly = null; this.vel = [0, 0]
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
    c.addEventListener('wheel', (e) => { e.preventDefault(); this.fly = null; about(e.clientX, e.clientY, this.zoom * Math.exp(-e.deltaY * 0.002)); this.hold(); this.wake() }, { passive: false })
  }
}
