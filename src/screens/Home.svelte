<script lang="ts">
  import { getAllTopics, quizModes } from '../lib/topicStore'
  import { topicMastery, progress } from '../lib/progress.svelte'
  import { go } from '../lib/router.svelte'

  const topicsP = getAllTopics()
  import { pct } from '../lib/format'
</script>

<section class="screen">
  <div class="topbar">
    <h1>Study</h1>
    <button class="icon-btn" aria-label="Settings" onclick={() => go('#/settings')}>
      <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>
    </button>
  </div>

  {#await topicsP}
    <p class="muted">Loading…</p>
  {:then topics}
    {#each topics as t (t.manifest.id)}
      {@const m = (void progress.data, topicMastery(t.manifest.id, quizModes(t.manifest).map((x) => x.id), t.items.map((i) => i.id)))}
      <a class="card topic" href="#/t/{t.manifest.id}">
        <div class="row"><span class="name">{t.manifest.name}</span><span class="pct">{pct(m)}</span></div>
        <div class="bar"><span style="width: {pct(m)}"></span></div>
        <span class="muted small">{t.manifest.modes.map((x) => x.label).join(' · ')}</span>
      </a>
    {/each}
  {:catch}
    <p class="muted">Couldn't load topics. Check your connection and reopen the app.</p>
  {/await}
</section>

<style>
  .topic { text-decoration: none; color: inherit; display: flex; flex-direction: column; gap: var(--space-3); }
  .row { display: flex; justify-content: space-between; align-items: baseline; }
  .name { font-size: 20px; font-weight: 700; }
  .pct { font-size: 22px; font-weight: 800; color: var(--accent); }
  .small { font-size: 13px; }
</style>
