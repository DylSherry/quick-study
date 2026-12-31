<script lang="ts">
  import { weekOf } from '../core/days'
  import { days } from './progress.svelte'
  const week = $derived(weekOf(days.list, new Date()))
</script>

<div class="card week">
  {#each week as d (d.name)}
    <div class={{ today: d.today }}><span>{d.name}</span>
      <svg viewBox="0 0 30 30" width="30" height="30" role="img" aria-label={d.played ? 'Played' : 'Not played'}><circle cx="15" cy="15" r="13.5" class={{ on: d.played }} />{#if d.played}<path d="M9.500 15.500l4 4 7.500-8.500" />{/if}</svg>
    </div>
  {/each}
</div>

<style>
  .week { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); padding: 12px 12px 13px; flex: none; }
  div > div { display: flex; flex-direction: column; align-items: center; gap: 6px; font-size: 0.8125rem; font-weight: 600; color: var(--muted); }
  .today { color: var(--text); }
  circle { fill: none; stroke: var(--track); stroke-width: 2; }
  .today circle { stroke: var(--muted); }
  circle.on { fill: var(--accent); stroke: var(--accent); }
  path { fill: none; stroke: var(--on-accent); stroke-width: 3; stroke-linecap: round; stroke-linejoin: round; }
</style>
