<script lang="ts">
  import { untrack } from 'svelte'
  import { stage, globe, dress, closeUp, atlas, elements, showAll } from '../lib/stage.svelte'
  import { hue } from '../globe/palette'
  import GlobeSlot from '../lib/GlobeSlot.svelte'
  import Flag from '../lib/Flag.svelte'
  import Tile from '../lib/Tile.svelte'
  let { id, focus, onNext }: { id: string; focus: 'flag' | 'capital' | 'place'; onNext: () => void } = $props()
  const { places, indexOf, hues: HUES } = atlas()
  const p = $derived(places[indexOf.get(id)!]), el = $derived(elements.find((e) => e.id === id))

  $effect(() => {
    if (stage.status !== 'ready' || !globe) return
    const g = globe, i = indexOf.get(id)!
    untrack(() => { g.onTap = () => {}; g.select(-1); dress('plain'); if (el) showAll(); g.flyTo(i, closeUp(p)) })
    // Light it up as the globe arrives.
    const t = setTimeout(() => { g.paint(i, HUES[p.group!], true); g.select(i) }, 420)
    return () => clearTimeout(t)
  })
</script>

<GlobeSlot />
{#key id}
  <div class="card meet">
    {#if p.flag}<Flag src={p.flag} class={focus === 'flag' ? 'f' : 'f small'} />{/if}
    {#if el}<Tile symbol={el.symbol} number={el.number} colour={HUES[el.group]} size={84} />{/if}
    <div class="t">
      <h1>{p.name}</h1>
      {#if p.capital}<p class={{ strong: focus === 'capital' }}><span class="muted">Capital</span> {p.capital}</p>{/if}
      {#if el}<p>{el.note}</p>{#if el.from}<p class="muted">{el.symbol} is from {el.from}</p>{/if}{/if}
      <p><i style="background:{hue(p.group!)}"></i>{p.group}</p>
    </div>
  </div>
{/key}
<button class="big primary" onclick={onNext}>Got it</button>

<style>
  .meet { flex: none; display: flex; align-items: center; gap: 18px; padding: 16px; animation: in .3s cubic-bezier(.2, .9, .25, 1); }
  @keyframes in { from { transform: translateY(14px); opacity: 0; } }
  .meet :global(.f) { width: 128px; border-radius: 13px; }
  .meet :global(.f.small) { width: 92px; }
  .t { min-width: 0; flex: 1; }
  h1 { font-size: 1.4375rem; line-height: 1.12; letter-spacing: -.02em; overflow-wrap: break-word; }
  p { font-size: 1rem; line-height: 1.3; margin-top: 6px; }
  .strong { font-size: 1.1875rem; font-weight: 700; }
  .strong span { font-weight: 400; font-size: 1rem; }
  i { display: inline-block; width: 10px; height: 10px; border-radius: 50%; margin-right: 7px; }
  .big { flex: none; }
</style>
