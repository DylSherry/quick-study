<script lang="ts">
  import { untrack } from 'svelte'
  import { stage, globe, dress, closeUp, viewGroup, elements, ATLASES, type AtlasId } from '../lib/stage.svelte'
  import { progress } from '../lib/progress.svelte'
  import { settings, isDark } from '../lib/settings.svelte'
  import { placeState, placeLevel, levelOf, itemState, LEVEL_NAMES } from '../core/knowledge'
  import { hue } from '../globe/palette'
  import { go, swap, placeLink } from '../lib/router.svelte'
  import GlobeSlot from '../lib/GlobeSlot.svelte'
  import Medal from '../lib/Medal.svelte'
  import Flag from '../lib/Flag.svelte'
  import Tile from '../lib/Tile.svelte'
  import Nav from '../lib/Nav.svelte'
  import PlacePage from './PlacePage.svelte'
  import Search from './Search.svelte'

  let { map, place, open }: { map: AtlasId; place: string | null; open: boolean } = $props()
  // svelte-ignore state_referenced_locally
  const { places, indexOf, topic, modes, hues, one, flat, skills } = ATLASES[map]
  // svelte-ignore state_referenced_locally
  let sel = $state(place ? (indexOf.get(place) ?? -1) : -1)
  let looking = $state(false)
  /** Found by name: the map goes there. */
  function found(id: string) { looking = false; const i = indexOf.get(id)!; if (stage.status === 'ready' && globe) { show(i); globe.flyTo(i, closeUp(places[i])) } else sel = i; swap(placeLink(map, id)) }
  const p = $derived(sel >= 0 ? places[sel] : null), el = $derived(flat && sel >= 0 ? elements[sel] : null)
  const fading = $derived(!!p?.id && placeState(progress.data, topic, modes, p.id, Date.now()) === 'fading')
  const level = $derived(p?.id ? placeLevel(progress.data, topic, modes, p.id, Date.now()) : 0)
  const known = $derived(p?.id && skills.length > 1 ? skills.map(({ id, label }) => { const it = progress.data[`${topic}/${id}/${p.id}`], n = Date.now(); return { label, level: levelOf(it, n), pale: itemState(it, n) === 'fading' } }) : [])

  function show(i: number) {
    const g = globe!
    sel = i; g.select(i); dress('world')
    // The chosen one turns light or dark, so it stands out from colours and greys alike.
    if (i >= 0 && places[i].id) g.paint(i, isDark(settings.theme) ? [226, 232, 240] : [51, 62, 79])
  }
  $effect(() => {
    if (stage.status !== 'ready' || !globe) return
    const g = globe
    untrack(() => {
      if (sel >= 0) { show(sel); g.flyTo(sel, closeUp(places[sel])) }
      else { g.select(-1); dress('world'); if (map === 'us') viewGroup(null) }
    })
    g.onTap = (i) => {
      const id = i >= 0 ? places[i].id : null
      // While a page is open, only another country replaces it.
      if (open && !id) return
      show(i)
      // Cells are small from afar, so come closer to make the next tap easy.
      if (flat && i >= 0) g.flyTo(i, Math.max(g.zoom, closeUp(places[i])))
      swap(placeLink(map, id, open))
    }
    return () => { g.onTap = () => {}; g.select(-1) }
  })
  // The address can change without a tap: a neighbour's link, or the back button.
  $effect(() => {
    const i = place ? (indexOf.get(place) ?? -1) : -1
    untrack(() => { if (i >= 0 && i !== sel && stage.status === 'ready' && globe) { show(i); globe.flyTo(i, closeUp(places[i])) } })
  })
</script>

<svelte:window onkeydown={(e) => open && e.key === 'Escape' && swap(placeLink(map, place))} />
<section class={['screen over', { open: open && p?.id }]}>
  {#if open && p?.id}
    <GlobeSlot />
    {#key p.id}<PlacePage {map} id={p.id} onClose={() => swap(placeLink(map, p.id))} />{/key}
  {:else}
    <div class="chips">
      <button class="chip find" aria-label="Search" onclick={() => (looking = true)}><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M16 16l4.500 4.500M18 11a7 7 0 1 1-14 0 7 7 0 0 1 14 0" /></svg></button>
      {#each Object.keys(hues) as g (g)}<button class="chip" onclick={() => viewGroup(g)}><i style="background:{hue(g)}"></i>{g}</button>{/each}
    </div>
    <GlobeSlot />
    {#if p?.id}
      <a class="card" href={placeLink(map, p.id, true)} aria-label="More about {p.name}">
        <div class="who">
          {#if p.flag}{#key sel}<Flag src={p.flag} class="f" />{/key}{/if}{#if el}<Tile symbol={el.symbol} number={el.number} colour={hues[el.group]} size={54} />{/if}
          <div><h1>{p.name}</h1><p class="muted">{p.capital ?? el?.note ?? p.group}</p></div>
          <span class="tag">{#if level}<Medal {level} size={26} />{flat ? '' : fading ? 'Fading' : LEVEL_NAMES[level]}{:else}<i style="background:var(--track)"></i>New{/if}</span>
          <svg class="ic muted" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg>
        </div>
        {#if known.length}<div class={['skills', { four: known.length > 3 }]} style="--n:{known.length}">{#each known as s (s.label)}<span class={{ none: !s.level, pale: s.pale }}>{#if s.level}<Medal level={s.level > 1 ? 2 : 1} size={20} />{:else}<i></i>{/if}{s.label}</span>{/each}</div>{/if}
      </a>
    {:else}
      <div class="card" aria-live="polite"><div class="who">
        {#if p}<div><h1>{p.name}</h1><p class="muted">{map === 'us' ? 'Not one of the 50 states' : 'Not one of the quiz countries'}</p></div>
        {:else}<div><h1>Tap {flat ? 'an' : 'a'} {one}</h1><p class="muted">{flat ? 'Pinch to zoom' : `Drag to ${map === 'us' ? 'move' : 'spin'}, pinch to zoom`}</p></div>{/if}
      </div></div>
    {/if}
    <Nav at="explore" {map} />
    {#if looking}<Search {map} onPick={found} onClose={() => (looking = false)} />{/if}
  {/if}
</section>

<style>
  .open { padding-bottom: 0; gap: 8px; }
  .open :global(> :first-child) { min-height: 120px; }
  .chips { pointer-events: auto; }
  .find { width: 48px; padding: 0; justify-content: center; }
  .card { flex: none; padding: 14px 14px 14px 16px; }
  .who { display: flex; align-items: center; gap: 14px; min-height: 48px; }
  .who :global(.f) { width: 64px; }
  .who div { flex: 1; min-width: 0; }
  .who .ic { width: 20px; height: 20px; flex: none; margin-left: -6px; }
  .skills { display: grid; grid-template-columns: repeat(var(--n), auto); justify-content: space-between; margin-top: 12px; padding-top: 12px; border-top: 1px solid var(--track); font-size: 0.9375rem; font-weight: 600; }
  .skills span { display: flex; align-items: center; gap: 7px; }
  .skills.four { font-size: min(0.875rem, 15px); }
  .skills.four span { gap: 4px; }
  .skills .none { color: var(--muted); font-weight: 500; }
  .skills .pale { opacity: .5; }
  .skills i { width: 16px; height: 16px; margin: 0 2px; border-radius: 50%; border: 2px solid var(--track); }
  h1 { font-size: 1.1875rem; font-weight: 700; letter-spacing: -.01em; line-height: 1.2; display: -webkit-box; -webkit-line-clamp: 2; line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
  p { font-size: 1rem; margin-top: 2px; }
  .tag { display: flex; align-items: center; gap: 7px; font-size: 0.8125rem; font-weight: 600; color: var(--muted); max-width: 92px; line-height: 1.25; }
  .tag i { width: 10px; height: 10px; border-radius: 50%; flex: none; }
</style>
