<script lang="ts">
  let { results, total }: { results: boolean[]; total: number } = $props()
  const segs = $derived(Array.from({ length: total }, (_, i) => (i < results.length ? (results[i] ? 'good' : 'bad') : i === results.length ? 'now' : '')))
</script>

<div class="segbar" role="progressbar" aria-valuemin="0" aria-valuemax={total} aria-valuenow={results.length} aria-label="{results.filter(Boolean).length} right, {results.filter((r) => !r).length} wrong">
  {#each segs as s}<span class={s}></span>{/each}
</div>
