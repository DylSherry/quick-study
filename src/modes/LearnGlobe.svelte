<script lang="ts">
  import Globe from './Globe.svelte'
  import type { Item } from '../core/questions'
  import type { GeoFeature } from '../core/globeHit'
  import { smallPoints } from '../lib/geo'
  import { asset } from '../lib/asset'

  let { items, world }: { items: Item[]; world: GeoFeature[] } = $props()
  let selected = $state<Item | null>(null)
  const points = $derived(smallPoints(items))
</script>

<Globe features={world} {points} highlight={selected?.id ?? null} onTap={(id) => (selected = items.find((c) => c.id === id) ?? null)} />

<div class="card info" aria-live="polite">
  {#if selected}
    <img src={asset(selected.flag as string)} alt="" />
    <div>
      <strong>{selected.name}</strong>
      <span class="muted">Capital: {selected.capital}</span>
      <span class="muted">{selected.group}</span>
    </div>
  {:else}
    <span class="muted">Tap any country to see its flag and capital.</span>
  {/if}
</div>

<style>
  .info { display: flex; gap: var(--space-3); align-items: center; min-height: 92px; }
  img { width: 80px; aspect-ratio: 4 / 3; object-fit: cover; border-radius: 6px; }
  div > div { display: flex; flex-direction: column; gap: 2px; }
  strong { font-size: 20px; }
</style>
