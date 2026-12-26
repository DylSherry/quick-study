<script lang="ts">
  import { onMount, untrack } from 'svelte'
  import { stage, globe, dress, gained, worldColour, viewGroup, closeUp, ATLASES } from '../lib/stage.svelte'
  import { progress } from '../lib/progress.svelte'
  import { settings, isDark } from '../lib/settings.svelte'
  import { tally, placeState, placeLevel, isYours, LEVEL_NAMES } from '../core/knowledge'
  import { hue } from '../globe/palette'
  import { go, roundLink } from '../lib/router.svelte'
  import TopBar from '../lib/TopBar.svelte'
  import GlobeSlot from '../lib/GlobeSlot.svelte'
  import Refresh from '../lib/Refresh.svelte'
  import Medal from '../lib/Medal.svelte'

  const { places, indexOf, ids, hues, modes } = ATLASES.us, now = Date.now()
  let group = $state<string | null>(null)
  let sel = $state(-1)
  const inGroup = $derived(places.filter((p) => p.id && (!group || p.group === group)).map((p) => p.id!))
  const t = $derived(tally(progress.data, 'us', modes, inGroup, now)), have = $derived(t.have)
  const p = $derived(sel >= 0 ? places[sel] : null)
  const level = $derived(p?.id ? placeLevel(progress.data, 'us', modes, p.id, now) : 0)

  function show(i: number) {
    sel = i; globe!.select(i); dress('world')
    const id = i >= 0 && places[i].id
    // A state you don't have yet has no colour, so make the chosen one stand out.
    if (id && !isYours(placeState(progress.data, 'us', modes, id, now))) globe!.paint(i, isDark(settings.theme) ? [226, 232, 240] : [51, 62, 79])
  }
  function pick(g: string | null) { group = g; if (stage.status === 'ready') { show(-1); viewGroup(g) } }

  let timers: ReturnType<typeof setTimeout>[] = []
  $effect(() => {
    if (stage.status !== 'ready' || !globe) return
    const g = globe, won = gained.splice(0).filter((id) => indexOf.has(id))
    untrack(() => {
      g.select(-1); dress('world', won); viewGroup(null)
      won.forEach((id, k) => timers.push(setTimeout(() => { if (sel < 0) g.paint(indexOf.get(id)!, worldColour(id), true) }, 700 + k * 200)))
    })
    g.onTap = show
    return () => { g.onTap = () => {}; g.select(-1); timers.forEach(clearTimeout); timers = [] }
  })
  onMount(() => () => timers.forEach(clearTimeout))
</script>

<section class="screen over">
  <TopBar at="states" />
  <div class="count">
    <div><h1>{group ?? 'US states'}</h1>{#if !group && t.fading.length}<Refresh n={t.fading.length} topic="us" />{:else}<p class="muted">{group ? 'states' : 'states so far'}</p>{/if}</div>
    <p class="n"><b>{have}</b><span class="muted">/ {inGroup.length}</span></p>
  </div>
  <div class="chips">
    <button class="chip" aria-pressed={!group} onclick={() => pick(null)}>All</button>
    {#each Object.keys(hues) as g (g)}<button class="chip" aria-pressed={group === g} onclick={() => pick(g)}><i style="background:{hue(g)}"></i>{g}</button>{/each}
  </div>
  <GlobeSlot />
  <div class="card who" aria-live="polite">
    {#if p?.id}
      <div><h2>{p.name}</h2><p class="muted">{p.group}</p></div>
      <span class="tag">{#if level}<Medal {level} size={26} />{LEVEL_NAMES[level]}{:else}<i style="background:var(--track)"></i>New{/if}</span>
    {:else if p}<div><h2>{p.name}</h2><p class="muted">Not one of the 50 states</p></div>
    {:else}<div><h2>Tap a state</h2><p class="muted">Drag to move, pinch to zoom</p></div>{/if}
  </div>
  <button class="big primary" onclick={() => go(roundLink('us', 'find', group))}>Find 10 states</button>
</section>

<style>
  .count { display: flex; justify-content: space-between; align-items: flex-end; padding: 0 4px; flex: none; }
  h1 { font-size: 20px; font-weight: 700; letter-spacing: -.01em; }
  .count p { font-size: 15px; }
  .n { display: flex; align-items: baseline; gap: 5px; font-variant-numeric: tabular-nums; }
  .n b { font-size: 46px; line-height: 1; letter-spacing: -.03em; }
  .n span { font-size: 17px; font-weight: 600; }
  .who { flex: none; display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 13px 18px; min-height: 74px; }
  h2 { font-size: 21px; letter-spacing: -.02em; }
  .who p { font-size: 15px; margin-top: 2px; }
  .tag { display: flex; align-items: center; gap: 8px; font-size: 14px; font-weight: 600; }
  .tag i { width: 10px; height: 10px; border-radius: 50%; }
  .big { flex: none; }
</style>
