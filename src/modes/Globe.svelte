<script lang="ts">
  import { onMount } from 'svelte'
  import { geoOrthographic, geoPath, geoGraticule10, geoDistance } from 'd3-geo'
  import { hitTest, type GeoFeature, type SmallPoint } from '../core/globeHit'

  let {
    features,
    points,
    highlight = null,
    highlightKind = 'accent',
    focus = null,
    onTap,
  }: {
    features: GeoFeature[]
    points: SmallPoint[]
    highlight?: string | null
    highlightKind?: 'accent' | 'good' | 'bad'
    focus?: [number, number] | null
    onTap?: (id: string | null) => void
  } = $props()

  let canvas: HTMLCanvasElement
  let wrap: HTMLDivElement
  let rot: [number, number] = [-20, -10] // [lambda, phi] rotation
  let zoom = 1
  let size = 320
  const projection = geoOrthographic().clipAngle(90).precision(0.5)
  const graticule = geoGraticule10()
  let frame = 0

  // Theme colours, read once and refreshed when the theme changes (getComputedStyle per frame is slow).
  let colors = { ocean: '', border: '', land: '', edge: '', text: '', accent: '', good: '', bad: '' }
  function readColors() {
    const cs = getComputedStyle(document.documentElement)
    const v = (n: string) => cs.getPropertyValue(n).trim()
    colors = { ocean: v('--ocean'), border: v('--border'), land: v('--land'), edge: v('--surface'), text: v('--text'), accent: v('--accent'), good: v('--good'), bad: v('--bad') }
  }

  function draw() {
    frame = 0
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const dpr = Math.min(devicePixelRatio || 1, 4)
    if (canvas.width !== size * dpr) {
      canvas.width = canvas.height = size * dpr
      canvas.style.width = canvas.style.height = `${size}px`
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    projection.translate([size / 2, size / 2]).scale((size / 2 - 4) * zoom).rotate([rot[0], rot[1]])
    const path = geoPath(projection, ctx)
    ctx.clearRect(0, 0, size, size)

    ctx.beginPath(); path({ type: 'Sphere' }); ctx.fillStyle = colors.ocean; ctx.fill()
    ctx.beginPath(); path(graticule); ctx.strokeStyle = colors.border; ctx.lineWidth = 0.5; ctx.stroke()

    // All land in one path: one fill + one stroke per frame instead of ~180.
    const hi = colors[highlightKind]
    ctx.beginPath()
    for (const f of features) path(f as any)
    ctx.fillStyle = colors.land; ctx.fill()
    ctx.strokeStyle = colors.edge; ctx.lineWidth = 0.7; ctx.lineJoin = 'round'; ctx.stroke()
    const hf = highlight ? features.find((f) => f.properties.cid === highlight) : undefined
    if (hf) { ctx.beginPath(); path(hf as any); ctx.fillStyle = hi; ctx.fill(); ctx.strokeStyle = colors.edge; ctx.stroke() }

    // Small countries as dots, only on the visible hemisphere.
    const centre: [number, number] = [-rot[0], -rot[1]]
    for (const p of points) {
      if (geoDistance(p.lonLat, centre) > Math.PI / 2 - 0.05) continue
      const xy = projection(p.lonLat)
      if (!xy) continue
      ctx.beginPath(); ctx.arc(xy[0], xy[1], p.id === highlight ? 6 : 3.5, 0, Math.PI * 2)
      ctx.fillStyle = p.id === highlight ? hi : colors.land; ctx.fill()
      ctx.strokeStyle = colors.text; ctx.lineWidth = 0.6; ctx.stroke()
    }
  }

  let moving = false
  let settle: ReturnType<typeof setTimeout> | undefined
  /** Coarser outlines while the globe moves (fast), full detail once it stops (sharp). */
  function setMoving(m: boolean) {
    moving = m
    projection.precision(m ? 2 : 0.5)
    clearTimeout(settle)
    if (!m) redraw()
  }
  const redraw = () => { if (!frame) frame = requestAnimationFrame(draw) }

  // Pointer handling: drag rotates, pinch zooms, short tap selects.
  const pointers = new Map<number, { x: number; y: number }>()
  let moved = 0
  let pinchStart = 0, zoomStart = 1
  let vel: [number, number] = [0, 0] // degrees per ms, for momentum after release
  let lastMove = 0
  let spin = 0

  function down(e: PointerEvent) {
    cancelAnimationFrame(spin); cancelAnimationFrame(anim)
    vel = [0, 0]; lastMove = performance.now()
    canvas.setPointerCapture(e.pointerId)
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY })
    moved = 0
    if (pointers.size === 2) {
      const [a, b] = [...pointers.values()]
      pinchStart = Math.hypot(a.x - b.x, a.y - b.y); zoomStart = zoom
    }
  }
  function move(e: PointerEvent) {
    const prev = pointers.get(e.pointerId)
    if (!prev) return
    const cur = { x: e.clientX, y: e.clientY }
    pointers.set(e.pointerId, cur)
    if (pointers.size === 2) {
      const [a, b] = [...pointers.values()]
      zoom = Math.min(8, Math.max(1, zoomStart * Math.hypot(a.x - b.x, a.y - b.y) / pinchStart))
      moved += 10
    } else {
      const dx = cur.x - prev.x, dy = cur.y - prev.y
      moved += Math.abs(dx) + Math.abs(dy)
      const k = 180 / Math.PI / projection.scale()
      const now = performance.now(), dt = Math.max(1, now - lastMove)
      lastMove = now
      // Smoothed velocity so a flick carries on spinning.
      vel = [vel[0] * 0.6 + (dx * k / dt) * 0.4, vel[1] * 0.6 + (-dy * k / dt) * 0.4]
      rot = [rot[0] + dx * k, Math.max(-90, Math.min(90, rot[1] - dy * k))]
    }
    if (!moving) setMoving(true)
    redraw()
  }
  function up(e: PointerEvent) {
    const was = pointers.get(e.pointerId)
    pointers.delete(e.pointerId)
    if (was && moved > 8 && pointers.size === 0) { if (!coast()) setMoving(false) }
    if (!was || moved > 8 || pointers.size > 0) return
    const r = canvas.getBoundingClientRect()
    const ll = projection.invert?.([e.clientX - r.left, e.clientY - r.top])
    if (!ll || geoDistance(ll, [-rot[0], -rot[1]]) > Math.PI / 2) return onTap?.(null)
    const tolDeg = (16 / projection.scale()) * (180 / Math.PI)
    onTap?.(hitTest(ll as [number, number], features, points, tolDeg))
  }
  function wheel(e: WheelEvent) {
    e.preventDefault()
    zoom = Math.min(8, Math.max(1, zoom * (e.deltaY < 0 ? 1.15 : 1 / 1.15)))
    redraw()
  }

  function coast(): boolean {
    if (performance.now() - lastMove > 150 || matchMedia('(prefers-reduced-motion: reduce)').matches) return false
    let t = performance.now()
    const step = (now: number) => {
      const dt = now - t; t = now
      const decay = Math.pow(0.995, dt) // ~1 s glide
      vel = [vel[0] * decay, vel[1] * decay]
      rot = [rot[0] + vel[0] * dt, Math.max(-90, Math.min(90, rot[1] + vel[1] * dt))]
      draw()
      if (Math.abs(vel[0]) + Math.abs(vel[1]) > 0.002) spin = requestAnimationFrame(step)
      else setMoving(false)
    }
    spin = requestAnimationFrame(step)
    return true
  }

  // Smoothly rotate to bring `focus` to the centre.
  let anim = 0
  function rotateTo(lonLat: [number, number]) {
    cancelAnimationFrame(anim)
    const from = rot.slice() as [number, number]
    let dl = -lonLat[0] - from[0]
    dl = ((dl + 540) % 360) - 180
    const to: [number, number] = [from[0] + dl, -lonLat[1]]
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
    const t0 = performance.now(), dur = reduce ? 0 : 700
    setMoving(true)
    const step = (t: number) => {
      const k = dur ? Math.min(1, (t - t0) / dur) : 1
      const e = k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2
      rot = [from[0] + (to[0] - from[0]) * e, from[1] + (to[1] - from[1]) * e]
      draw()
      if (k < 1) anim = requestAnimationFrame(step)
      else setMoving(false)
    }
    anim = requestAnimationFrame(step)
  }

  $effect(() => { if (focus) rotateTo(focus) })
  $effect(() => { void highlight; void highlightKind; redraw() })
  $effect(() => { void features; redraw() })

  onMount(() => {
    const ro = new ResizeObserver(() => { size = Math.floor(Math.min(wrap.clientWidth, 560)); draw() })
    ro.observe(wrap)
    readColors()
    const mq = new MutationObserver(() => { readColors(); redraw() })
    mq.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
    return () => { ro.disconnect(); mq.disconnect(); cancelAnimationFrame(anim); cancelAnimationFrame(spin) }
  })
</script>

<div class="globe" bind:this={wrap}>
  <canvas
    bind:this={canvas}
    aria-label="Globe. Drag to rotate, pinch to zoom, tap a country."
    onpointerdown={down}
    onpointermove={move}
    onpointerup={up}
    onpointercancel={(e) => pointers.delete(e.pointerId)}
    onwheel={wheel}
  ></canvas>
</div>

<style>
  .globe { width: 100%; display: flex; justify-content: center; }
  canvas { touch-action: none; cursor: grab; }
</style>
