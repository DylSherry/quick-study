<script lang="ts">
  import { untrack } from 'svelte'
  import { stage, globe, dress, viewGroup, places, startIn } from '../lib/stage.svelte'
  import { restoreBackup } from '../lib/progress.svelte'
  import { closeWelcome } from '../lib/welcome.svelte'
  import { homeRegion } from '../core/start'
  import { HUES, hue } from '../globe/palette'
  import { go, roundLink } from '../lib/router.svelte'
  import GlobeSlot from '../lib/GlobeSlot.svelte'

  let region = $state(homeRegion(Intl.DateTimeFormat().resolvedOptions().timeZone ?? ''))
  let note = $state('')
  // The chosen continent lights up, which is also what playing does.
  $effect(() => {
    if (stage.status !== 'ready' || !globe) return
    const g = globe, r = region
    untrack(() => {
      g.onTap = (i) => { const to = i >= 0 && places[i].group; if (to) region = to }
      g.select(-1); dress('plain'); viewGroup(r)
      places.forEach((p, i) => { if (p.id && p.group === r) g.paint(i, HUES[r], true) })
    })
    return () => { g.onTap = () => {} }
  })
  function start() { startIn(region); closeWelcome(); go(roundLink('geography', 'today')) }
  async function restore(e: Event & { currentTarget: HTMLInputElement }) {
    const f = e.currentTarget.files?.[0]
    if (!f) return
    try { await restoreBackup(f); closeWelcome() } catch (x) { note = (x as Error).message }
  }
</script>

<section class="screen over">
  <GlobeSlot />
  <div class="panel">
    <h1>Colour in the world</h1>
    <ol>
      <li><b>Meet</b><span class="muted">a few new countries</span></li>
      <li><b>Answer</b><span class="muted">and they light up</span></li>
      <li><b>Come back</b><span class="muted">or they slowly fade</span></li>
    </ol>
    <h2 class="muted">Where do you want to start?</h2>
    <div class="regions">
      {#each Object.keys(HUES) as g (g)}<button class="chip" aria-pressed={region === g} onclick={() => (region = g)}><i style="background:{hue(g)}"></i>{g}</button>{/each}
    </div>
    <button class="big primary" onclick={start}>Start</button>
    <div class="alt"><button class="muted" onclick={closeWelcome}>Look around first</button><label class="muted">Restore a backup<input type="file" accept=".json,application/json,text/plain" onchange={restore} /></label></div>
    {#if note}<p class="muted" role="status">{note}</p>{/if}
  </div>
</section>

<style>
  .panel { flex: none; pointer-events: auto; position: relative; z-index: 1; display: flex; flex-direction: column; margin: 0 -16px calc(-1 * max(16px, env(safe-area-inset-bottom))); padding: 24px 20px calc(8px + env(safe-area-inset-bottom)); background: var(--bg); border-radius: 30px 30px 0 0; box-shadow: var(--shadow-lg); }
  h1 { font-size: 1.8125rem; letter-spacing: -.03em; line-height: 1.1; }
  ol { list-style: none; margin: 14px 0 0; padding: 0; display: flex; flex-direction: column; gap: 7px; font-size: 1.0625rem; }
  li { display: flex; gap: 7px; }
  h2 { font-size: 0.9375rem; font-weight: 600; margin: 20px 0 10px; }
  .regions { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 18px; }
  .big { flex: none; }
  .alt { display: flex; justify-content: space-between; }
  .alt button, .alt label { height: 48px; display: flex; align-items: center; padding: 0 6px; font-size: 0.9375rem; font-weight: 600; cursor: pointer; position: relative; }
  input { position: absolute; width: 1px; height: 1px; opacity: 0; }
  label:focus-within { outline: 2px solid var(--accent); outline-offset: -4px; border-radius: 12px; }
  p { font-size: 0.9375rem; text-align: center; padding-bottom: 8px; }
  @media (max-height: 640px) { .panel { padding-top: 16px; } h1 { font-size: 1.5625rem; } ol { margin-top: 8px; gap: 3px; font-size: 1rem; } h2 { margin: 12px 0 8px; } .regions { margin-bottom: 12px; } }
</style>
