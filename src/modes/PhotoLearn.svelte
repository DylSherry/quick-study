<script lang="ts">
  import type { Item } from '../core/questions'
  import { asset } from '../lib/asset'
  let { items }: { items: Item[] } = $props()
</script>

<ul class="grid">
  {#each items as b}
    {@const p = (b.photos as any[])[0]}
    <li class="card bird">
      <img src={asset(p.file)} alt={b.name as string} loading="lazy" />
      <strong>{b.name}</strong>
      <em class="muted">{b.scientific}</em>
      <small class="muted">{p.credit} · {p.licence}</small>
    </li>
  {/each}
</ul>

<style>
  .grid { list-style: none; padding: 0; margin: 0; display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: var(--space-2); }
  .bird { padding: var(--space-2); display: flex; flex-direction: column; gap: 2px; }
  img { width: 100%; aspect-ratio: 1; object-fit: cover; border-radius: calc(var(--radius) - 4px); }
  small { font-size: 10px; }
</style>
