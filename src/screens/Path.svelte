<script lang="ts">
  import { onMount } from 'svelte'
  import { COURSES, isDone, nextLesson, order } from '../core/lessons'
  import { progress } from '../lib/progress.svelte'
  import { ATLASES, elements, type AtlasId } from '../lib/stage.svelte'
  import { hue } from '../globe/palette'
  import { lessonLink, tabLink } from '../lib/router.svelte'
  import Flag from '../lib/Flag.svelte'
  let { map }: { map: AtlasId } = $props()
  // svelte-ignore state_referenced_locally
  const course = COURSES[map], { places, indexOf, first } = ATLASES[map], list = order(course, first)
  const el = new Map(elements.map((e) => [e.id, e])), at = (id: string) => places[indexOf.get(id)!]
  const next = $derived(nextLesson(progress.data, course, first)), done = $derived(course.filter((l) => isDone(progress.data, l)).length)
  // Start where you left off.
  onMount(() => { if (list.indexOf(next) > 2) document.querySelector('.now')?.scrollIntoView({ block: 'center' }) })
</script>

<section class="screen scroll">
  <div class="bar-top"><a class="round" href={tabLink(map, 'home')} aria-label="Back"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg></a><h1>Learn</h1><span class="muted n"><b>{done}</b> / {course.length}</span></div>
  {#each list as i, k (i)}
    {@const l = course[i]}{@const ok = isDone(progress.data, l)}
    {#if l.part && l.part !== course[list[k - 1]]?.part}{@const own = course.filter((x) => x.part === l.part)}<h2><i style="background:{hue(l.part)}"></i>{l.part}<span class="muted">{own.filter((x) => isDone(progress.data, x)).length} / {own.length}</span></h2>{/if}
    <a class={['card', { now: i === next, ok }]} href={lessonLink(map, i)}>
      <span class="dot">{#if ok}<svg class="ic" viewBox="0 0 24 24" aria-label="Done"><path d="M5 12.500l4.500 4.500L19 7.500" /></svg>{:else}{k + 1}{/if}</span>
      <span class="t"><b>{l.title}</b>
        {#if map === 'elements'}<span class="syms">{#each l.ids as id (id)}<i style="--c:{hue(el.get(id)!.group)}">{el.get(id)!.symbol}</i>{/each}</span>
        {:else if map === 'geography'}<span class="syms">{#each l.ids as id (id)}<Flag src={at(id).flag!} alt={at(id).name} class="f" />{/each}</span>
        {:else}<span class="muted names">{l.ids.map((id) => at(id).name).join(', ')}</span>{/if}
      </span>
      <svg class="ic muted" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg>
    </a>
  {/each}
</section>

<style>
  .scroll { padding-bottom: calc(24px + env(safe-area-inset-bottom)); }
  .n { font-size: 1.0625rem; padding-right: 4px; }
  .n b { font-size: 1.375rem; color: var(--text); }
  .card { display: flex; align-items: center; gap: 14px; padding: 13px 14px; }
  .now { box-shadow: 0 0 0 2.500px var(--accent), var(--shadow); }
  .dot { flex: none; width: 38px; height: 38px; border-radius: 50%; display: grid; place-items: center; background: var(--soft); font-weight: 700; }
  .now .dot { background: var(--accent); color: var(--on-accent); }
  .ok .dot { background: var(--good); color: var(--on-good); }
  .dot .ic { stroke-width: 3; }
  .t { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 7px; }
  .t b { font-size: 1.0625rem; }
  h2 { display: flex; align-items: center; gap: 9px; font-size: 1.125rem; padding: 14px 4px 0; }
  h2 i { width: 12px; height: 12px; border-radius: 50%; }
  h2 span { margin-left: auto; font-size: 0.9375rem; font-weight: 600; }
  .names { font-size: 0.875rem; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .syms :global(.f) { width: 31px; border-radius: 5px; }
  .syms { display: flex; gap: 5px; }
  .syms i { font-style: normal; font-weight: 700; font-size: 0.875rem; min-width: 33px; text-align: center; padding: 3px 5px; border-radius: 8px; background: color-mix(in srgb, var(--c) 24%, transparent); }
</style>
