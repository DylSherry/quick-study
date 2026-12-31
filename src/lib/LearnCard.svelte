<script lang="ts">
  import { COURSES, isDone, nextLesson } from '../core/lessons'
  import { progress } from './progress.svelte'
  import { ATLASES, type AtlasId } from './stage.svelte'
  import { learnLink } from './router.svelte'
  import Ring from './Ring.svelte'
  /** pill: a round button that fits the corner beside the globe, where a card would crowd it out. */
  let { map, pill = false }: { map: AtlasId; pill?: boolean } = $props()
  const course = $derived(COURSES[map]), done = $derived(course.filter((l) => isDone(progress.data, l)).length), next = $derived(nextLesson(progress.data, course, ATLASES[map].first))
</script>

{#if pill}
<a class="pill" href={learnLink(map)}><svg class="prog" viewBox="0 0 60 60" aria-hidden="true"><circle cx="30" cy="30" r="27.500" stroke="var(--violet-track)" /><circle cx="30" cy="30" r="27.500" stroke="var(--violet)" pathLength="100" stroke-dasharray="{(done / course.length) * 100} 100" stroke-linecap={done ? 'round' : 'butt'} transform="rotate(-90 30 30)" /></svg><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 6.500C10.500 5 8 4.500 4 4.500v13.500c4 0 6.500.500 8 2 1.500-1.500 4-2 8-2V4.500c-4 0-6.500.500-8 2zM12 6.500V20" /></svg>Learn</a>
{:else}
<a class="card" href={learnLink(map)}>
  <Ring value={done / course.length} color="var(--violet)" track="var(--violet-track)" text={String(done)} />
  <span class="t"><b>Learn</b><span class="muted">{next < 0 ? 'All lessons done' : course[next].title}</span></span>
  <svg class="ic muted" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg>
</a>
{/if}

<style>
  .card { display: flex; align-items: center; gap: 14px; padding: 13px 14px; flex: none; }
  .t { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 3px; font-size: 0.9375rem; }
  .t b { font-size: 1.125rem; }
  .pill { position: relative; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 1px; width: 60px; height: 60px; border-radius: 50%; background: var(--surface); box-shadow: var(--shadow); color: var(--text); font-size: 0.8125rem; font-weight: 700; text-decoration: none; }
  .pill .ic { width: 20px; height: 20px; color: var(--violet); }
  .prog { position: absolute; inset: 0; fill: none; stroke-width: 4; }
</style>
