<script lang="ts">
  import { router } from './lib/router.svelte'
  import { applyTheme } from './lib/settings.svelte'
  import { stage, openGlobe, dress } from './lib/stage.svelte'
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
  import { guide } from './lib/install.svelte'
  import { go } from './lib/router.svelte'

  applyTheme()
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => { applyTheme(); if (router.route.name !== 'round') dress('world') })
  const r = $derived(router.route)
  $effect(() => { void router.run; if (r.name !== 'play') scrollTo(0, 0) })
</script>

<canvas {@attach (c) => { openGlobe(c) }} style:visibility={stage.shown && stage.status === 'ready' ? 'visible' : 'hidden'} aria-label="Globe. Drag to spin, pinch to zoom, tap a country."></canvas>

{#if r.name === 'home' || r.name === 'play'}<Home />{#if r.name === 'play'}<PlaySheet />{/if}
{:else if r.name === 'explore'}<Explore country={r.country} />
{:else if r.name === 'progress'}<Progress />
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
