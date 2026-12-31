<script lang="ts">
  import { untrack } from 'svelte'
  import { router, type Route } from './lib/router.svelte'
  import { applyTheme } from './lib/settings.svelte'
  import { stage, openGlobe, openTable, isAtlas, labels, dress, useAtlas } from './lib/stage.svelte'
  import Home from './screens/Home.svelte'
  import Explore from './screens/Explore.svelte'
  import Progress from './screens/Progress.svelte'
  import PlaySheet from './screens/PlaySheet.svelte'
  import Round from './screens/Round.svelte'
  import Birds from './screens/Birds.svelte'
  import Learn from './screens/Learn.svelte'
  import Path from './screens/Path.svelte'
  import Lesson from './screens/Lesson.svelte'
  import Labels from './lib/Labels.svelte'
  import Settings from './screens/Settings.svelte'
  import Info from './screens/Info.svelte'
  import Credits from './screens/Credits.svelte'
  import Celebrate from './screens/Celebrate.svelte'
  import Sprint from './screens/Sprint.svelte'
  import Install from './screens/Install.svelte'
  import Welcome from './screens/Welcome.svelte'
  import { welcome } from './lib/welcome.svelte'
  import { guide } from './lib/install.svelte'
  import { go } from './lib/router.svelte'

  /** Each board is made once. Untracked, or a change of tab would make another on top. */
  const once = (open: (c: HTMLCanvasElement) => unknown) => (c: HTMLCanvasElement) => { untrack(() => { open(c) }) }
  applyTheme()
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => { applyTheme(); if (router.route.name !== 'round') dress('world') })
  const r = $derived(router.route)
  /** What is on screen: Play is a sheet over whichever tab you were on. */
  const t = $derived<Route>(r.name === 'play' ? router.under.route : r)
  // Before the new screen appears, make sure the globe holds its map. A celebration keeps whichever is showing.
  $effect.pre(() => { if (r.name !== 'party') useAtlas('map' in r ? r.map : r.name === 'round' && isAtlas(r.topic) ? r.topic : 'geography') })
  $effect(() => { void router.run; if (r.name !== 'play' && r.name !== 'explore') scrollTo(0, 0) })
</script>

<canvas {@attach once(openGlobe)} style:visibility={!stage.flat && stage.shown && stage.status === 'ready' ? 'visible' : 'hidden'} aria-label="Globe. Drag to spin, pinch to zoom, tap a country."></canvas>
<canvas {@attach once(openTable)} style:visibility={stage.flat && stage.shown ? 'visible' : 'hidden'} aria-label="Periodic table. Pinch to zoom, tap an element."></canvas>

{#if labels.list.length}<Labels />{/if}
{#if r.name === 'home' && r.map === 'geography' && welcome.open && !guide.open}<Welcome />
{:else if t.name === 'home'}{#key t.map}<Home map={t.map} />{/key}
{:else if t.name === 'explore'}{#key t.map}<Explore map={t.map} place={t.place} open={t.open} />{/key}
{:else if t.name === 'progress'}{#key t.map}<Progress map={t.map} />{/key}
{:else if r.name === 'round'}{#key `${r.topic}/${r.mode}/${r.group}`}<Round topic={r.topic} mode={r.mode} group={r.group} />{/key}
{:else if r.name === 'path'}{#key r.map}<Path map={r.map} />{/key}
{:else if r.name === 'lesson'}{#key `${r.map}/${r.n}`}<Lesson map={r.map} n={r.n} />{/key}
{:else if r.name === 'sprint'}{#key `${r.map}/${r.group}`}<Sprint map={r.map} group={r.group} />{/key}
{:else if r.name === 'party'}{#key r.win}<Celebrate win={r.win} preview onNext={() => go('#/')} />{/key}
{:else if r.name === 'birds'}<Birds />
{:else if r.name === 'learn'}<Learn topic={r.topic} />
{:else if r.name === 'settings'}<Settings />
{:else if r.name === 'privacy' || r.name === 'countries'}<Info page={r.name} />
{:else}<Credits />{/if}
{#if r.name === 'play'}{#key r.map}<PlaySheet map={r.map} />{/key}{/if}
{#if guide.open}<Install />{/if}
<!-- Where the phone can't be held upright, such as an iPhone or a browser tab. -->
<div class="turn"><svg viewBox="0 0 64 64" width="72" height="72" aria-hidden="true"><rect x="20" y="8" width="24" height="48" rx="6" fill="none" stroke="currentColor" stroke-width="4" /><path d="M29 49h6" stroke="currentColor" stroke-width="3" stroke-linecap="round" /></svg><p>Turn your phone upright</p></div>

<style>
  .turn { display: none; }
  /* Sideways phones only. The width rules out an upright phone with its keyboard open; the height leaves tablets and laptops alone. */
  @media (orientation: landscape) and (max-height: 500px) and (min-width: 560px) and (pointer: coarse) {
    .turn { position: fixed; inset: 0; z-index: 50; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 16px; background: var(--bg); color: var(--text); font-size: 1.25rem; font-weight: 700; }
    .turn svg { color: var(--accent); }
    .turn p { margin: 0; }
  }
  canvas { position: fixed; inset: 0; width: 100%; height: 100%; touch-action: none; -webkit-user-select: none; user-select: none; -webkit-touch-callout: none; }
</style>
