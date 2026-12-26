<script lang="ts">
  import { router } from './lib/router.svelte'
  import { applyTheme } from './lib/settings.svelte'
  import { stage, openGlobe, dress, useAtlas } from './lib/stage.svelte'
  import Home from './screens/Home.svelte'
  import Explore from './screens/Explore.svelte'
  import Progress from './screens/Progress.svelte'
  import PlaySheet from './screens/PlaySheet.svelte'
  import Round from './screens/Round.svelte'
  import Birds from './screens/Birds.svelte'
  import Learn from './screens/Learn.svelte'
  import Settings from './screens/Settings.svelte'
  import Credits from './screens/Credits.svelte'
  import Celebrate from './screens/Celebrate.svelte'
  import Sprint from './screens/Sprint.svelte'
  import Install from './screens/Install.svelte'
  import Welcome from './screens/Welcome.svelte'
  import { welcome } from './lib/welcome.svelte'
  import { guide } from './lib/install.svelte'
  import { go } from './lib/router.svelte'

  applyTheme()
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => { applyTheme(); if (router.route.name !== 'round') dress('world') })
  const r = $derived(router.route)
  // Before the new screen appears, make sure the globe holds its map. A celebration keeps whichever is showing.
  $effect.pre(() => { if (r.name !== 'party') useAtlas(('map' in r && r.map === 'us') || (r.name === 'round' && r.topic === 'us') ? 'us' : 'geography') })
  $effect(() => { void router.run; if (r.name !== 'play' && r.name !== 'explore') scrollTo(0, 0) })
</script>

<canvas {@attach (c) => { openGlobe(c) }} style:visibility={stage.shown && stage.status === 'ready' ? 'visible' : 'hidden'} aria-label="Globe. Drag to spin, pinch to zoom, tap a country."></canvas>

{#if r.name === 'home' && r.map === 'geography' && welcome.open && !guide.open}<Welcome />
{:else if r.name === 'home' || r.name === 'play'}{#key r.map}<Home map={r.map} />{#if r.name === 'play'}<PlaySheet map={r.map} />{/if}{/key}
{:else if r.name === 'explore'}{#key r.map}<Explore map={r.map} place={r.place} open={r.open} />{/key}
{:else if r.name === 'progress'}{#key r.map}<Progress map={r.map} />{/key}
{:else if r.name === 'round'}{#key `${r.topic}/${r.mode}/${r.group}`}<Round topic={r.topic} mode={r.mode} group={r.group} />{/key}
{:else if r.name === 'sprint'}{#key r.group}<Sprint group={r.group} />{/key}
{:else if r.name === 'party'}{#key r.win}<Celebrate win={r.win} preview onNext={() => go('#/')} />{/key}
{:else if r.name === 'birds'}<Birds />
{:else if r.name === 'learn'}<Learn topic={r.topic} />
{:else if r.name === 'settings'}<Settings />
{:else}<Credits />{/if}
{#if guide.open}<Install />{/if}

<style>
  canvas { position: fixed; inset: 0; width: 100%; height: 100%; touch-action: none; -webkit-user-select: none; user-select: none; -webkit-touch-callout: none; }
</style>
