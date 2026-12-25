<script lang="ts" module>
  /** fixed: missed at first, then right when it came back. */
  export type Mark = 'good' | 'bad' | 'fixed'
</script>

<script lang="ts">
  let { results, total, asking = true }: { results: Mark[]; total: number; asking?: boolean } = $props()
  const segs = $derived(Array.from({ length: total }, (_, i) => results[i] ?? (asking && i === results.length ? 'now' : '')))
  const n = (m: Mark) => results.filter((r) => r === m).length
</script>

<div class="segbar" role="progressbar" aria-valuemin="0" aria-valuemax={total} aria-valuenow={results.length} aria-label="{n('good')} right, {n('bad')} wrong, {n('fixed')} fixed">
  {#each segs as s}<span class={s}></span>{/each}
</div>
