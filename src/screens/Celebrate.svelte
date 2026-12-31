<script lang="ts">
  import { onMount, untrack } from 'svelte'
  import { stage, globe, dress, atlas, viewGroup, restTable } from '../lib/stage.svelte'
  import { progress } from '../lib/progress.svelte'
  import { isYours, placeState } from '../core/knowledge'
  import { hue } from '../globe/palette'
  import { fanfare } from '../lib/sfx'
  import { buzz } from '../lib/buzz'
  import GlobeSlot from '../lib/GlobeSlot.svelte'

  let { win, preview = false, onNext }: { win: string; preview?: boolean; onNext: () => void } = $props()
  const { places, indexOf, hues: HUES, topic, modes, unit, ids: all } = atlas()
  const world = $derived(win === 'World'), group = $derived(HUES[win] ? win : null)
  const ids = $derived(places.filter((p) => p.id && (group ? p.group === group : world || preview || isYours(placeState(progress.data, topic, modes, p.id, Date.now())))).map((p) => p.id!))
  const title = $derived(group ? `${group} complete` : world ? topic === 'us' ? 'All 50 states' : topic === 'elements' ? 'All 118 elements' : 'The whole world' : `${win} ${unit}`)
  const sub = $derived(group ? `You know all ${ids.length} ${unit}` : world ? (topic !== 'geography' ? 'Every single one. Remarkable.' : `All ${all.length} of them. Remarkable.`) : `${all.length - Number(win)} to go`)
  const tints = $derived(group ? [hue(group), hue(group), 'var(--text)', 'var(--accent)'] : Object.values(HUES).map((c) => `rgb(${c.join(' ')})`))
  // Paper bits, each with its own path so they never look like a pattern.
  const bits = Array.from({ length: 44 }, (_, i) => ({ x: Math.random() * 100, d: Math.random() * 0.9, t: 2 + Math.random() * 1.4, w: 6 + Math.random() * 6, r: 200 + Math.random() * 700, s: (Math.random() - 0.5) * 90, i }))

  $effect(() => {
    if (stage.status !== 'ready' || !globe) return
    const g = globe, timers: ReturnType<typeof setTimeout>[] = []
    untrack(() => {
      g.select(-1); g.onTap = () => {}
      dress(group ? 'world' : 'plain', ids)
      if (topic === 'elements') restTable(); else if (group) viewGroup(group); else if (topic === 'us') viewGroup(null); else g.twirl()
      const step = Math.min(110, 2200 / ids.length)
      ids.forEach((id, k) => timers.push(setTimeout(() => g.paint(indexOf.get(id)!, HUES[places[indexOf.get(id)!].group!], true), 650 + k * step)))
    })
    return () => timers.forEach(clearTimeout)
  })
  onMount(() => { fanfare(); buzz([20, 60, 20, 60, 60]) })
</script>

<section class="screen over">
  <div class="paper" aria-hidden="true">
    {#each bits as b (b.i)}<i style="left:{b.x}%;width:{b.w}px;height:{b.w * 0.55}px;background:{tints[b.i % tints.length]};--s:{b.s}px;--r:{b.r}deg;animation-duration:{b.t}s;animation-delay:{0.4 + b.d}s"></i>{/each}
  </div>
  <GlobeSlot />
  <div class="words"><h1>{title}</h1><p class="muted">{sub}</p></div>
  <button class="big primary" onclick={onNext}>Keep going</button>
</section>

<style>
  .words { text-align: center; padding: 6px 0 18px; animation: rise .5s .5s backwards cubic-bezier(.2, .9, .25, 1); }
  h1 { font-size: 2.25rem; line-height: 1.1; letter-spacing: -.03em; }
  p { font-size: 1.125rem; margin-top: 8px; }
  @keyframes rise { from { transform: translateY(18px); opacity: 0; } }
  .paper { position: fixed; inset: 0; overflow: hidden; z-index: 3; }
  i { position: absolute; top: -20px; border-radius: 1.5px; animation: fall linear both; }
  @keyframes fall { to { transform: translate(var(--s), 110dvh) rotate(var(--r)) rotateX(var(--r)); } }
  .big { flex: none; }
  @media (prefers-reduced-motion: reduce) { .paper { display: none; } }
</style>
