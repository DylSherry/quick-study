<script lang="ts">
  import { places, WORLD_MODES } from '../lib/stage.svelte'
  import { progress } from '../lib/progress.svelte'
  import { tally } from '../core/knowledge'
  import { HUES, hue } from '../globe/palette'
  import { go, roundLink } from '../lib/router.svelte'

  const KEY = 'study.region.v1'
  let group = $state<string | null>((() => { try { const g = localStorage.getItem(KEY); return g && HUES[g] ? g : null } catch { return null } })())
  const pick = (g: string | null) => { group = g; try { localStorage.setItem(KEY, g ?? '') } catch { /* fine */ } }
  const ids = $derived(places.filter((p) => p.id && (!group || p.group === group)).map((p) => p.id!))
  const modes = [
    { id: 'flags', name: 'Flags', d: 'M6 21V4M6 5h12l-2.500 4 2.500 4H6' },
    { id: 'type', name: 'Type', d: 'M3 7h18v10H3zM7 10.500h.01M10.500 10.500h.01M14 10.500h.01M17.500 10.500h.01M8.500 14h7' },
    { id: 'capitals', name: 'Capitals', d: 'M4 20h16M5.500 17V10M10 17V10M14 17V10M18.500 17V10M4 9.500 12 4l8 5.500z' },
    { id: 'find', name: 'Find', d: 'M12 21s7-6 7-11.500a7 7 0 0 0-14 0C5 15 12 21 12 21zM12 12a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5z' },
    { id: 'mix', name: 'Mix', d: 'M4 7h3.500c5 0 4 10 9 10H20M4 17h3.500c2 0 3-1.500 3.700-3.300M13 10.300C13.700 8.500 14.700 7 16.500 7H20M17.500 4.500 20 7l-2.500 2.500M17.500 14.500 20 17l-2.500 2.500' },
    { id: 'sprint', name: 'Sprint', d: 'M12 21a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM12 13V9M9.500 2.500h5M18.500 6.500l1.300-1.300' },
  ]
  const have = (m: string) => tally(progress.data, 'geography', m === 'mix' ? WORLD_MODES : [m], ids, Date.now()).have
</script>

<svelte:window onkeydown={(e) => e.key === 'Escape' && go('#/')} />
<button class="shade" aria-label="Close" onclick={() => go('#/')}></button>
<div class="sheet" role="dialog" aria-modal="true" aria-label="Choose a round">
  <div class="top"><h1>Play</h1><button class="round" aria-label="Close" onclick={() => go('#/')}><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg></button></div>
  <div class="chips">
    <button class="chip" aria-pressed={!group} onclick={() => pick(null)}>Whole world</button>
    {#each Object.keys(HUES) as g (g)}<button class="chip" aria-pressed={group === g} onclick={() => pick(g)}><i style="background:{hue(g)}"></i>{g}</button>{/each}
  </div>
  <div class="modes">
    {#each modes as m (m.id)}
      <a class="card" href={m.id === 'sprint' ? `#/sprint${group ? `?group=${group}` : ''}` : roundLink('geography', m.id, group)}>
        <svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d={m.d} /></svg>
        <b>{m.name}</b><span class="muted">{m.id === 'sprint' ? '60 s' : `${have(m.id)} / ${ids.length}`}</span>
      </a>
    {/each}
  </div>
</div>

<style>
  .shade { position: fixed; inset: 0; background: rgb(8 12 20 / .45); z-index: 5; animation: fade .2s; cursor: default; }
  .shade:active { transform: none !important; }
  .sheet { position: fixed; z-index: 6; left: 0; right: 0; bottom: 0; max-width: 480px; margin: 0 auto; background: var(--bg); border-radius: 32px 32px 0 0; padding: 16px 16px calc(20px + env(safe-area-inset-bottom)); display: flex; flex-direction: column; gap: 14px; animation: up .32s cubic-bezier(.2, .9, .25, 1); }
  @keyframes up { from { transform: translateY(100%); } }
  @keyframes fade { from { opacity: 0; } }
  .top { display: flex; justify-content: space-between; align-items: center; padding-left: 4px; }
  h1 { font-size: 26px; letter-spacing: -.02em; }
  @media (max-height: 660px) { .modes a { gap: 4px 6px !important; padding: 11px 16px !important; } }
  .modes { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
  .modes a { display: grid; grid-template-columns: 1fr auto; align-items: end; gap: 10px 6px; padding: 14px 16px; }
  .modes .ic { grid-column: 1 / -1; width: 30px; height: 30px; stroke-width: 2; color: var(--accent); }
  .modes b { font-size: 18px; }
  .modes span { white-space: nowrap; font-size: 14px; font-variant-numeric: tabular-nums; }
</style>
