<script lang="ts">
  import { getTopic, quizModes } from '../lib/topicStore'
  import { topicMastery, progress } from '../lib/progress.svelte'
  import { go } from '../lib/router.svelte'

  let { topic }: { topic: string } = $props()
  const p = $derived(getTopic(topic))
  let group = $state<string | null>(null)
  import { pct } from '../lib/format'
</script>

<section class="screen">
  {#await p then t}
    <div class="topbar">
      <button class="icon-btn" aria-label="Back" onclick={() => go('#/')}>
        <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M15 6l-6 6 6 6"/></svg>
      </button>
      <h1>{t.manifest.name}</h1>
    </div>

    <div class="chips" role="group" aria-label="Filter">
      <button class="chip" aria-pressed={group === null} onclick={() => (group = null)}>All</button>
      {#each t.manifest.groups as g}
        <button class="chip" aria-pressed={group === g} onclick={() => (group = g)}>{g}</button>
      {/each}
    </div>

    {#each t.manifest.modes as m}
      {@const items = group ? t.items.filter((i) => i.group === group) : t.items}
      {@const isQuiz = quizModes(t.manifest).includes(m)}
      {@const mastery = (void progress.data, topicMastery(topic, [m.id], items.map((i) => i.id)))}
      <a class="card mode" href="#/t/{topic}/{m.id}{group ? `?group=${encodeURIComponent(group)}` : ''}">
        <span class="label">{m.label}</span>
        {#if isQuiz}
          <span class="pct">{pct(mastery)}</span>
          <div class="bar wide"><span style="width: {pct(mastery)}"></span></div>
        {:else}
          <span class="muted">Browse</span>
        {/if}
      </a>
    {/each}
  {/await}
</section>

<style>
  .chips { display: flex; gap: var(--space-2); overflow-x: auto; padding-bottom: var(--space-1); scrollbar-width: none; }
  .chip { flex: none; min-height: 40px; padding: 0 var(--space-4); border-radius: 20px; border: 1px solid var(--border); background: var(--surface); color: var(--text); font: 600 14px var(--font-ui); }
  .chip[aria-pressed='true'] { background: var(--accent); border-color: var(--accent); color: var(--on-accent); }
  .mode { text-decoration: none; color: inherit; padding: 20px; display: grid; grid-template-columns: 1fr auto; gap: var(--space-2); align-items: center; }
  .label { font: 700 18px var(--font-display); }
  .pct { font: 700 18px var(--font-display); color: var(--accent); }
  .wide { grid-column: 1 / -1; }
</style>
