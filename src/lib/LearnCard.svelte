<script lang="ts">
  import { LESSONS, isDone, nextLesson } from '../core/lessons'
  import { progress } from './progress.svelte'
  import Ring from './Ring.svelte'
  const done = $derived(LESSONS.filter((l) => isDone(progress.data, l)).length), next = $derived(nextLesson(progress.data))
</script>

<a class="card" href="#/elements/learn">
  <Ring value={done / LESSONS.length} color="var(--violet)" track="var(--violet-track)" text={String(done)} />
  <span class="t"><b>Learn</b><span class="muted">{next < 0 ? 'All lessons done' : LESSONS[next].title}</span></span>
  <svg class="ic muted" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg>
</a>

<style>
  .card { display: flex; align-items: center; gap: 14px; padding: 13px 14px; flex: none; }
  .t { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 3px; font-size: 15px; }
  .t b { font-size: 18px; }
</style>
