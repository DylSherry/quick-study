<script lang="ts">
  import { ATLASES, askable, type AtlasId } from '../lib/stage.svelte'
  import { progress } from '../lib/progress.svelte'
  import { tally, trickyCount } from '../core/knowledge'
  import { COURSES, isDone } from '../core/lessons'
  import LearnCard from '../lib/LearnCard.svelte'
  import { hue } from '../globe/palette'
  import { todayPlan } from '../lib/plan'
  import { go, roundLink, tabLink, learnLink } from '../lib/router.svelte'

  let { map }: { map: AtlasId } = $props()
  // svelte-ignore state_referenced_locally
  const { places, ids: all, modes: M, topic, hues: HUES, whole } = ATLASES[map], home = tabLink(map, 'home')
  // svelte-ignore state_referenced_locally
  const course = COURSES[map]
  const KEY = 'study.region.v1'
  let group = $state<string | null>((() => { try { const g = localStorage.getItem(KEY); return g && HUES[g] ? g : null } catch { return null } })())
  const pick = (g: string | null) => { group = g; try { localStorage.setItem(KEY, g ?? '') } catch { /* fine */ } }
  const ids = $derived(places.filter((p) => p.id && (!group || p.group === group)).map((p) => p.id!))
  const modes = [
    { id: 'learn', name: 'Learn', d: 'M12 6.500C10.500 5 8 4.500 4 4.500v13.500c4 0 6.500.500 8 2 1.500-1.500 4-2 8-2V4.500c-4 0-6.500.500-8 2zM12 6.500V20' },
    { id: 'symbols', name: 'Symbols', d: 'M9 3h6M10 3v6.500L5 18a2 2 0 0 0 1.800 3h10.400A2 2 0 0 0 19 18l-5-8.500V3M7.500 15h9' },
    { id: 'flags', name: 'Flags', d: 'M6 21V4M6 5h12l-2.500 4 2.500 4H6' },
    { id: 'type', name: 'Type the name', d: 'M3 7h18v10H3zM7 10.500h.01M10.500 10.500h.01M14 10.500h.01M17.500 10.500h.01M8.500 14h7' },
    { id: 'capitals', name: 'Capitals', d: 'M4 20h16M5.500 17V10M10 17V10M14 17V10M18.500 17V10M4 9.500 12 4l8 5.500z' },
    { id: 'find', name: 'Find', d: 'M12 21s7-6 7-11.500a7 7 0 0 0-14 0C5 15 12 21 12 21zM12 12a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5z' },
    { id: 'hard', name: 'Find, no clues', d: 'M12 21s7-6 7-11.500a7 7 0 0 0-14 0C5 15 12 21 12 21zM9.500 9.500h5' },
    { id: 'outlines', name: 'Shapes', d: 'M8 4l6 1 5 4-1.500 5 1 4-6 2-3-3.500L4.500 15 6 10z' },
    { id: 'sprint', name: 'Sprint', d: 'M12 21a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM12 13V9M9.500 2.500h5M18.500 6.500l1.300-1.300' },
    { id: 'mix', name: 'Mix', d: 'M4 7h3.500c5 0 4 10 9 10H20M4 17h3.500c2 0 3-1.500 3.700-3.300M13 10.300C13.700 8.500 14.700 7 16.500 7H20M17.500 4.500 20 7l-2.500 2.500M17.500 14.500 20 17l-2.500 2.500' },
  ].filter((m) => m.id === 'mix' || m.id === 'learn' || (m.id === 'sprint' ? map === 'geography' : m.id === 'hard' ? map === 'elements' : M.includes(m.id)))
  const tricky = $derived(trickyCount(progress.data, topic, M, all, Date.now())), here = $derived(group ? trickyCount(progress.data, topic, M, ids, Date.now()) : tricky)
  const TARGET = 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 16.500a4.500 4.500 0 1 0 0-9 4.500 4.500 0 0 0 0 9zM12 12h.01'
  const count = (ms: string[], xs: string[]) => tally(progress.data, topic, ms, xs, Date.now()).have
  const started = $derived(count(M, all) > 0)
  const inGroup = (g: string) => places.filter((p) => p.group === g).map((p) => p.id!)
  const have = (m: string) => `${count([m], ids)} / ${askable(ids, m).length}`
</script>

<svelte:window onkeydown={(e) => e.key === 'Escape' && go(home)} />
<button class="shade" aria-label="Close" onclick={() => go(home)}></button>
<div class="sheet" role="dialog" aria-modal="true" aria-label="Choose a round">
  <div class="top"><h1>Play</h1><button class="round" aria-label="Close" onclick={() => go(home)}><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg></button></div>
  <a class="big primary next" href={roundLink(topic, 'today')}><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M8 5.500v13l10.500-6.500z" /></svg><span><b>{started ? 'Continue' : 'Start'}</b><small>{todayPlan(map)}</small></span></a>
  {#if map === 'us'}<LearnCard {map} />{/if}
  <h2 class="muted">{map === 'us' ? 'Or pick a region' : 'Or choose'}</h2>
  {#snippet hard(n: number, g: string | null, wide: boolean)}
    <a class={['card', { wide, none: !n }]} href={n ? roundLink(topic, 'tricky', g) : undefined} aria-disabled={!n}><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d={TARGET} /></svg><span class="muted">{n ? `${n} to beat` : 'None here'}</span><b>Tricky ones</b></a>
  {/snippet}
  {#if map === 'us'}
  <div class="modes">
    {#each Object.keys(HUES) as g (g)}
      <a class="card" href={roundLink(topic, 'find', g)}><i class="dot" style="background:{hue(g)}"></i><span class="muted">{count(M, inGroup(g))} / {inGroup(g).length}</span><b>{g}</b></a>
    {/each}
    {#if tricky}{@render hard(tricky, null, true)}{/if}
  </div>
  {:else}
  <div class="chips">
    <button class="chip" aria-pressed={!group} onclick={() => pick(null)}>{whole}</button>
    {#each Object.keys(HUES) as g (g)}<button class="chip" aria-pressed={group === g} onclick={() => pick(g)}><i style="background:{hue(g)}"></i>{g}</button>{/each}
  </div>
  <div class="modes">
    {#each modes as m (m.id)}
      {#if m.id === 'mix' && tricky}{@render hard(here, group, false)}{/if}
      <a class={['card', { wide: m.id === 'mix' && (modes.length + (tricky ? 1 : 0)) % 2 }]} href={m.id === 'learn' ? learnLink(map) : m.id === 'sprint' ? `#/sprint${group ? `?group=${group}` : ''}` : roundLink(topic, m.id, group)}>
        <svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d={m.d} /></svg>
        <span class="muted">{m.id === 'learn' ? `${course.filter((l) => isDone(progress.data, l)).length} / ${course.length}` : m.id === 'sprint' ? '60 s' : m.id === 'mix' ? 'All of them' : m.id === 'hard' ? 'Hard' : have(m.id)}</span><b>{m.name}</b>
      </a>
    {/each}
  </div>
  {/if}
</div>

<style>
  .dot { width: 16px; height: 16px; margin: 6px 0; border-radius: 50%; }
  .shade { position: fixed; inset: 0; background: rgb(8 12 20 / .45); z-index: 5; animation: fade .2s; cursor: default; }
  .shade:active { transform: none !important; }
  .sheet { max-height: 100dvh; overflow-y: auto; overscroll-behavior: contain; position: fixed; z-index: 6; left: 0; right: 0; bottom: 0; max-width: 480px; margin: 0 auto; background: var(--bg); border-radius: 32px 32px 0 0; padding: 16px 16px calc(20px + env(safe-area-inset-bottom)); display: flex; flex-direction: column; gap: 14px; animation: up .32s cubic-bezier(.2, .9, .25, 1); }
  @keyframes up { from { transform: translateY(100%); } }
  @keyframes fade { from { opacity: 0; } }
  .top { display: flex; justify-content: space-between; align-items: center; padding-left: 4px; }
  h1 { font-size: 26px; letter-spacing: -.02em; }
  h2 { font-size: 15px; font-weight: 600; padding-left: 4px; margin: 2px 0 -6px; }
  .next { display: flex; align-items: center; gap: 14px; height: auto; min-height: 68px; padding: 10px 22px; text-align: left; text-decoration: none; justify-content: flex-start; }
  .next .ic { width: 26px; height: 26px; }
  .next span { display: flex; flex-direction: column; gap: 1px; }
  .next b { font-size: 19px; }
  .next small { font-size: 15px; font-weight: 500; }
  @media (max-height: 660px) { .modes a { gap: 2px 6px !important; padding: 8px 14px !important; } .modes .ic { width: 24px !important; height: 24px !important; } .sheet { gap: 10px !important; padding-top: 12px !important; } }
  .modes { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
  .modes a { display: grid; grid-template-columns: auto 1fr; align-items: center; gap: 9px 6px; padding: 13px 16px; }
  .modes .none { opacity: .5; }
  .modes .wide { grid-column: 1 / -1; grid-template-columns: auto auto 1fr; }
  .modes .wide b { grid-column: 2; grid-row: 1; }
  .modes .wide span { grid-column: 3; }
  .modes .ic { width: 28px; height: 28px; stroke-width: 2; color: var(--accent); }
  .modes b { grid-column: 1 / -1; font-size: 17px; white-space: nowrap; letter-spacing: -.01em; }
  .modes span { text-align: right; white-space: nowrap; font-size: 14px; font-variant-numeric: tabular-nums; }
</style>
