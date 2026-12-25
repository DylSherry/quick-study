<script lang="ts">
  import { untrack } from 'svelte'
  import { stage, globe, dress, places, indexOf, viewGroup, WORLD_MODES } from '../lib/stage.svelte'
  import { progress } from '../lib/progress.svelte'
  import { settings, isDark } from '../lib/settings.svelte'
  import { placeState, placeLevel, LEVEL_NAMES } from '../core/knowledge'
  import { HUES, hue } from '../globe/palette'
  import GlobeSlot from '../lib/GlobeSlot.svelte'
  import Medal from '../lib/Medal.svelte'
  import Flag from '../lib/Flag.svelte'
  import Nav from '../lib/Nav.svelte'

  let { country }: { country: string | null } = $props()
  // svelte-ignore state_referenced_locally
  let sel = $state(country ? (indexOf.get(country) ?? -1) : -1)
  const p = $derived(sel >= 0 ? places[sel] : null)
  const status = $derived(p?.id ? { new: 'Not learned yet', lost: 'Not learned yet', learning: 'On the way', fading: 'Fading', known: 'You know this' }[placeState(progress.data, 'geography', WORLD_MODES, p.id, Date.now())] : '')

  const level = $derived(p?.id ? placeLevel(progress.data, 'geography', WORLD_MODES, p.id, Date.now()) : 0)

  $effect(() => {
    if (stage.status !== 'ready' || !globe) return
    const g = globe
    untrack(() => dress('world'))
    // Countries you don't have yet have no colour, so the chosen one turns dark to stand out.
    const show = (i: number) => {
      sel = i; g.select(i); dress('world')
      const id = i >= 0 && places[i].id
      if (id && ['new', 'lost'].includes(placeState(progress.data, 'geography', WORLD_MODES, id, Date.now()))) g.paint(i, isDark(settings.theme) ? [226, 232, 240] : [51, 62, 79])
    }
    g.onTap = show
    if (country && indexOf.has(country)) { const i = indexOf.get(country)!; untrack(() => show(i)); g.flyTo(i, places[i].dot ? 4 : 1.6) }
    return () => { g.onTap = () => {}; g.select(-1) }
  })
</script>

<section class="screen over">
  <div class="chips">
    {#each Object.keys(HUES) as g (g)}<button class="chip" onclick={() => viewGroup(g)}><i style="background:{hue(g)}"></i>{g}</button>{/each}
  </div>
  <GlobeSlot />
  <div class="card who" aria-live="polite">
    {#if p?.id}
      {#key sel}<Flag src={p.flag!} class="f" />{/key}
      <div><h1>{p.name}</h1><p class="muted">{p.capital}</p></div>
      <span class="tag">{#if level}<Medal {level} size={26} />{status === 'Fading' ? 'Fading' : LEVEL_NAMES[level]}{:else}<i style="background:{status === 'Not learned yet' ? 'var(--track)' : hue(p.group!)}"></i>{status}{/if}</span>
    {:else if p}<div><h1>{p.name}</h1><p class="muted">Not one of the quiz countries</p></div>
    {:else}<div><h1>Tap a country</h1><p class="muted">Drag to spin, pinch to zoom</p></div>{/if}
  </div>
  <Nav at="explore" />
</section>

<style>
  .chips { pointer-events: auto; }
  .who { display: flex; align-items: center; gap: 14px; height: 88px; flex: none; }
  .who :global(.f) { width: 64px; }
  .who div { flex: 1; min-width: 0; }
  h1 { font-size: 19px; font-weight: 700; letter-spacing: -.01em; line-height: 1.2; display: -webkit-box; -webkit-line-clamp: 2; line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
  p { font-size: 16px; margin-top: 2px; }
  .tag { display: flex; align-items: center; gap: 7px; font-size: 13px; font-weight: 600; color: var(--muted); max-width: 92px; line-height: 1.25; }
  .tag i { width: 10px; height: 10px; border-radius: 50%; flex: none; }
</style>
