<script lang="ts">
  // Throwaway test screen: proves the globe on real phones before the new screens are built.
  import { onMount } from 'svelte'
  import { gunzipSync } from 'fflate'
  import { Globe, type Place, type RGB, type Theme } from './engine'
  import data from './places.json'

  const places = data as Place[]
  const quiz = places.map((p, i) => ({ ...p, i })).filter((p) => p.id)
  const base = import.meta.env.BASE_URL
  const groups: { name: string; rgb: RGB }[] = [
    { name: 'Africa', rgb: [245, 158, 11] },
    { name: 'Europe', rgb: [59, 130, 246] },
    { name: 'Asia', rgb: [240, 82, 118] },
    { name: 'Americas', rgb: [16, 185, 129] },
    { name: 'Oceania', rgb: [139, 92, 246] },
  ]
  const css = (c: RGB) => `rgb(${c.join(' ')})`
  const themes: Record<'light' | 'dark', { t: Theme; land: RGB; other: RGB }> = {
    light: { t: { page: [244, 245, 249], surface: [255, 255, 255], ocean: [221, 232, 245], border: [255, 255, 255], tick: [221, 225, 233], accent: [59, 130, 246], shadow: 0.1 }, land: [168, 180, 197], other: [196, 205, 217] },
    dark: { t: { page: [13, 17, 23], surface: [27, 34, 43], ocean: [20, 33, 49], border: [13, 17, 23], tick: [52, 62, 75], accent: [96, 165, 250], shadow: 0.5 }, land: [92, 107, 126], other: [66, 78, 94] },
  }

  let canvas: HTMLCanvasElement, slot: HTMLDivElement
  let globe: Globe | undefined
  let dark = $state(matchMedia('(prefers-color-scheme: dark)').matches)
  let learned = $state<Record<number, true>>({})
  let picked = $state<number>(-1)
  let status = $state<'loading' | 'ready' | 'no-webgl' | 'failed'>('loading')
  let smooth = $state<{ fps: number; worst: number } | null>(null)
  let lean = $state(0)
  const count = $derived(Object.keys(learned).length)
  const rings = $derived(groups.map((g) => {
    const all = quiz.filter((p) => p.group === g.name)
    return { ...g, done: all.filter((p) => learned[p.i]).length, total: all.length }
  }))
  const place = $derived(picked >= 0 ? places[picked] : null)
  const colour = (i: number): RGB => {
    const p = places[i], th = themes[dark ? 'dark' : 'light']
    return !p.id ? th.other : learned[i] ? groups.find((g) => g.name === p.group)!.rgb : th.land
  }

  function recolour() { if (!globe) return; globe.progress = count / quiz.length; globe.setTheme(themes[dark ? 'dark' : 'light'].t); globe.setColors(colour) }
  function choose(i: number) {
    picked = i
    globe!.select(i)
    if (i < 0 || !places[i].id || learned[i]) return
    learned[i] = true
    globe!.progress = count / quiz.length
    globe!.paint(i, colour(i))
    navigator.vibrate?.(10)
  }
  function surprise() {
    const left = quiz.filter((p) => !learned[p.i] && p.i !== picked), from = left.length ? left : quiz
    const p = from[Math.floor(Math.random() * from.length)]
    globe!.flyTo(p.i, p.dot ? 4 : 1.6)
    choose(p.i)
  }
  function fillAll() { for (const p of quiz) learned[p.i] = true; recolour() }
  function reset() { learned = {}; picked = -1; globe!.select(-1); recolour() }
  function toggle() { dark = !dark; recolour() }

  onMount(() => {
    let ro: ResizeObserver | undefined
    fetch(`${base}topics/geography/globe.bin`).then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.arrayBuffer() }).then((b) => {
      const raw = gunzipSync(new Uint8Array(b))
      const g = new Globe(canvas, places)
      g.onTap = choose
      g.onLean = (d) => (lean = d)
      g.onMotionEnd = (f) => {
        if (f.length < 15) return
        const s = f.toSorted((a, b) => a - b)
        smooth = { fps: Math.round(1000 / s[s.length >> 1]), worst: Math.round(s[Math.floor(s.length * 0.98)]) }
      }
      g.setTheme(themes[dark ? 'dark' : 'light'].t)
      g.load(new Int16Array(raw.buffer, raw.byteOffset, raw.byteLength >> 1))
      globe = g
      recolour()
      const fit = (dw?: number, dh?: number) => {
        const w = canvas.clientWidth, h = canvas.clientHeight, r = slot.getBoundingClientRect(), k = devicePixelRatio
        // Never trust a report smaller than the real screen: that is what makes a canvas look blurry.
        const ok = !!dw && !!dh && dw >= w * k - 2
        g.resize(w, h, ok ? dw : Math.round(w * k), ok ? dh : Math.round(h * k), { x: r.left + r.width / 2, y: r.top + r.height / 2, r: Math.min(r.width, r.height) / 2 / 1.16 })
      }
      // Match the screen's real pixels exactly where the browser can tell us: no resampling, no blur.
      ro = new ResizeObserver((es) => { const d = es.find((e) => e.target === canvas)?.devicePixelContentBoxSize?.[0]; fit(d?.inlineSize, d?.blockSize) })
      try { ro.observe(canvas, { box: 'device-pixel-content-box' }) } catch { ro.observe(canvas) }
      ro.observe(slot)
      fit()
      status = 'ready'
      Object.assign(window, { __globe: g })
    }).catch((e) => { console.error(e); status = e.message === 'no-webgl' ? 'no-webgl' : 'failed' })
    return () => { ro?.disconnect(); globe?.destroy() }
  })
</script>

<canvas bind:this={canvas} aria-label="Globe. Drag to spin, pinch to zoom, tap a country."></canvas>

<div class={['ui', { dark }]}>
  <header>
    <div class="head">
      <h1>Your world</h1>
      <p><b>{count}</b> of {quiz.length}</p>
    </div>
    <button class="round" onclick={toggle} aria-label={dark ? 'Light mode' : 'Dark mode'}>
      <svg viewBox="0 0 24 24" aria-hidden="true">{#if dark}<circle cx="12" cy="12" r="4.5" /><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4" />{:else}<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z" />{/if}</svg>
    </button>
  </header>

  <ul class="rings">
    {#each rings as g (g.name)}
      <li class={{ done: g.done === g.total }}>
        <svg viewBox="0 0 44 44" aria-hidden="true">
          <circle cx="22" cy="22" r="18" class="track" />
          <circle cx="22" cy="22" r="18" stroke={css(g.rgb)} stroke-dasharray="{(g.done / g.total) * 113.1} 200" opacity={g.done ? 1 : 0} transform="rotate(-90 22 22)" class="arc" />
        </svg>
        <span class="n">{g.done}</span>
        <span class="l">{g.name}</span>
      </li>
    {/each}
  </ul>

  <div class="slot" bind:this={slot}>
    {#if status === 'loading'}<p>Loading the globe…</p>
    {:else if status === 'no-webgl'}<p>This browser can't draw the globe. Try Chrome or Safari.</p>
    {:else if status === 'failed'}<p>The globe didn't load. Check your connection and refresh.</p>{/if}
    {#if Math.abs(lean) > 12}
      <button class="round north" onclick={() => globe!.level()} aria-label="Turn north back to the top">
        <svg viewBox="0 0 24 24" aria-hidden="true" style="transform: rotate({lean}deg)"><path class="n" d="M12 3l5 9H7z" /><path class="s" d="M12 21l5-9H7z" /></svg>
      </button>
    {/if}
  </div>

  <section class="card" aria-live="polite">
    {#if place?.id}
      {#key picked}<img src="{base}{place.flag!.slice(1)}" alt="" width="60" height="45" />{/key}
      <div class="who"><strong>{place.name}</strong><span>{place.capital} <i style="background:{css(groups.find((g) => g.name === place.group)!.rgb)}"></i> {place.group}</span></div>
    {:else if place}
      <div class="who"><strong>{place.name}</strong><span>Not one of the quiz countries</span></div>
    {:else}
      <div class="who"><strong>Tap a country</strong><span>Drag to spin, pinch to zoom</span></div>
    {/if}
  </section>

  <nav>
    <button class="main" onclick={surprise} disabled={status !== 'ready'}>Fly somewhere</button>
    <button onclick={fillAll} disabled={status !== 'ready'}>Fill all</button>
    <button onclick={reset} disabled={status !== 'ready'}>Reset</button>
  </nav>
  <p class="fps">{smooth ? `v2 · Last spin: ${smooth.fps} frames a second, slowest ${smooth.worst} ms` : 'v2 · Spin the globe to measure smoothness'}</p>
</div>

<style>
  :global(html), :global(body) { margin: 0; height: 100%; overflow: hidden; overscroll-behavior: none; background: #f4f5f9; }
  canvas { position: fixed; inset: 0; width: 100%; height: 100%; touch-action: none; user-select: none; -webkit-user-select: none; -webkit-touch-callout: none; }
  .ui {
    --surface: #fff; --text: #14181f; --muted: #5d6673; --track: #e3e7ee; --accent: #2563eb; --on: #fff;
    --shadow: 0 1px 2px rgb(20 30 50 / .05), 0 6px 20px rgb(20 30 50 / .07);
    position: fixed; inset: 0; pointer-events: none; box-sizing: border-box; max-width: 520px; margin: 0 auto;
    padding: calc(16px + env(safe-area-inset-top)) 16px calc(10px + env(safe-area-inset-bottom));
    display: flex; flex-direction: column; gap: 12px; color: var(--text); font-family: Inter, system-ui, sans-serif;
    -webkit-tap-highlight-color: transparent; user-select: none; -webkit-user-select: none;
  }
  .ui.dark { --surface: #1b222b; --text: #eef2f7; --muted: #a0abb9; --track: #343e4b; --accent: #60a5fa; --on: #08121f; --shadow: 0 0 0 1px rgb(255 255 255 / .05); }
  button, .card { pointer-events: auto; }
  header { display: flex; justify-content: space-between; align-items: center; gap: 10px; }
  .head { background: var(--surface); border-radius: 22px; box-shadow: var(--shadow); padding: 10px 18px 11px; flex: 1; display: flex; justify-content: space-between; align-items: baseline; }
  h1 { margin: 0; font-size: 22px; font-weight: 700; letter-spacing: -.02em; }
  header p { margin: 0; color: var(--muted); font-size: 15px; font-variant-numeric: tabular-nums; }
  header b { color: var(--text); font-weight: 700; }
  button { border: 0; background: var(--surface); color: var(--text); font: 600 16px Inter, system-ui, sans-serif; box-shadow: var(--shadow); cursor: pointer; transition: transform .12s; }
  button:active { transform: scale(.96); }
  button:disabled { opacity: .5; }
  button:focus-visible { outline: 3px solid var(--accent); outline-offset: 2px; }
  .round { width: 48px; height: 48px; border-radius: 50%; display: grid; place-items: center; }
  .round svg { width: 22px; fill: none; stroke: currentColor; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }
  .rings { list-style: none; margin: 0; padding: 12px 8px 10px; display: grid; grid-template-columns: repeat(5, 1fr); background: var(--surface); border-radius: 22px; box-shadow: var(--shadow); }
  .rings li { position: relative; display: flex; flex-direction: column; align-items: center; gap: 4px; }
  .rings svg { width: 44px; fill: none; stroke-width: 5; stroke-linecap: round; }
  .track { stroke: var(--track); }
  .arc { transition: stroke-dasharray .5s cubic-bezier(.2, .8, .2, 1); }
  .rings .n { position: absolute; top: 0; height: 44px; display: grid; place-items: center; font-weight: 700; font-size: 14px; font-variant-numeric: tabular-nums; }
  .rings .l { font-size: 12px; font-weight: 600; color: var(--muted); }
  .done svg { animation: pop .6s cubic-bezier(.2, 1.6, .4, 1); }
  @keyframes pop { 40% { transform: scale(1.25); } }
  .north { position: absolute; right: 0; bottom: 0; }
  .round.north svg { stroke: none; width: 26px; }
  .north .n { fill: #ef4444; }
  .north .s { fill: var(--muted); }
  .slot { position: relative; flex: 1; min-height: 0; display: grid; place-items: center; text-align: center; color: var(--muted); }
  .card { background: var(--surface); border-radius: 22px; box-shadow: var(--shadow); padding: 0 16px; flex: none; height: 80px; box-sizing: border-box; display: flex; align-items: center; gap: 14px; }
  .card img { border-radius: 8px; object-fit: cover; box-shadow: 0 0 0 1px rgb(20 30 50 / .1); }
  .who { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; }
  .who strong { font-size: 18px; font-weight: 700; line-height: 1.2; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .who span { color: var(--muted); font-size: 15px; }
  .who i { display: inline-block; width: 9px; height: 9px; border-radius: 50%; margin: 0 2px 0 5px; }
  nav { display: flex; gap: 8px; }
  nav button { height: 54px; border-radius: 27px; padding: 0 16px; white-space: nowrap; }
  nav .main { flex: 1; background: var(--accent); color: var(--on); }
  .fps { margin: 0; align-self: center; background: var(--surface); border-radius: 99px; padding: 5px 12px; font-size: 12px; color: var(--muted); font-variant-numeric: tabular-nums; }
  @media (max-height: 700px) { .ui { gap: 8px; } .rings { padding: 8px 8px 6px; } .rings svg { width: 36px; } .rings .n { height: 36px; } }
  @media (prefers-reduced-motion: reduce) { * { animation: none !important; transition: none !important; } }
</style>
