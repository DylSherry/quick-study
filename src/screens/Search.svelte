<script lang="ts">
  import { onMount } from 'svelte'
  import { getTopic } from '../lib/topicStore'
  import { ATLASES, elements, type AtlasId } from '../lib/stage.svelte'
  import { search, type Findable } from '../core/search'
  import Flag from '../lib/Flag.svelte'
  import Tile from '../lib/Tile.svelte'

  let { map, onPick, onClose }: { map: AtlasId; onPick: (id: string) => void; onClose: () => void } = $props()
  // svelte-ignore state_referenced_locally
  const { places, indexOf, topic, one, unit, hues } = ATLASES[map]
  let all = $state.raw<Findable[]>(places.filter((p) => p.id) as unknown as Findable[]), typed = $state(''), box: HTMLInputElement
  const found = $derived(search(all, typed)), place = (id: string) => places[indexOf.get(id)!], el = (id: string) => elements[indexOf.get(id)!]
  onMount(() => { box.focus(); getTopic(topic).then((t) => (all = t.items as unknown as Findable[])).catch(() => { /* names still work */ }) })
</script>

<svelte:window onkeydown={(e) => e.key === 'Escape' && onClose()} />
<div class="panel" role="dialog" aria-label="Search">
  <form class="in" onsubmit={(e) => { e.preventDefault(); if (found[0]) onPick(found[0].id) }}>
    <button type="button" class="round" aria-label="Close" onclick={onClose}><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg></button>
    <input bind:this={box} bind:value={typed} type="search" placeholder={map === 'geography' ? 'Country or capital' : map === 'elements' ? 'Element or symbol' : 'State'} aria-label="Search {unit}" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="go" />
  </form>
  <div class="list" aria-live="polite">
    {#each found as f (f.id)}
      <button class="card" onclick={() => onPick(f.id)}>{#if place(f.id).flag}<Flag src={place(f.id).flag!} class="sf" />{:else if map === 'elements'}<Tile symbol={el(f.id).symbol} number={el(f.id).number} colour={hues[el(f.id).group]} size={44} />{/if}<span><b>{f.name}</b><span class="muted">{f.capital ?? place(f.id).group}</span></span></button>
    {:else}{#if typed.trim()}<p class="muted">No {one} called that</p>{/if}{/each}
  </div>
</div>

<style>
  .panel { position: fixed; inset: 0; z-index: 5; background: var(--bg); pointer-events: auto; padding: calc(16px + env(safe-area-inset-top)) max(16px, calc(50% - 304px)) 0; display: flex; flex-direction: column; gap: 14px; }
  .in { display: flex; gap: 10px; flex: none; }
  input { flex: 1; min-width: 0; height: 52px; border-radius: 26px; border: 2px solid transparent; background: var(--surface); box-shadow: var(--shadow); color: var(--text); font: 600 1.125rem var(--font); padding: 0 20px; outline: none; -webkit-appearance: none; appearance: none; }
  input:focus { border-color: var(--accent); }
  input::placeholder { color: var(--muted); font-weight: 400; }
  .list { flex: 1; min-height: 0; overflow-y: auto; margin: 0 -16px; padding: 2px 16px calc(24px + env(safe-area-inset-bottom)); display: flex; flex-direction: column; gap: 9px; }
  .card { flex: none; display: flex; align-items: center; gap: 14px; min-height: 64px; padding: 9px 14px; border-radius: 20px; }
  .card :global(.sf) { width: 52px; }
  .card span { display: flex; flex-direction: column; gap: 2px; font-size: 0.9375rem; }
  b { font-size: 1.0625rem; }
  p { text-align: center; padding: 28px 0; font-size: 1.0625rem; }
</style>
