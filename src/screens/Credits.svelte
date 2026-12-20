<script lang="ts">
  import { getAllTopics } from '../lib/topicStore'
  import { go } from '../lib/router.svelte'
  const photosP = getAllTopics().then((ts) => ts.flatMap((t) => t.items.flatMap((i) => ((i.photos as any[]) ?? []).map((p) => ({ ...p, name: i.name })))))
</script>

<section class="screen">
  <div class="topbar">
    <button class="icon-btn" aria-label="Back" onclick={() => go('#/settings')}><svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M15 6l-6 6 6 6"/></svg></button>
    <h1>Credits</h1>
  </div>
  <ul class="card list">
    <li>Map data: Natural Earth (public domain), via world-atlas</li>
    <li>Flags: flag-icons by Lipis (MIT)</li>
    <li>Country codes: i18n-iso-countries (MIT)</li>
  </ul>
  {#await photosP then photos}
    {#if photos.length}
      <h2>Bird photos (iNaturalist)</h2>
      <ul class="card list">
        {#each photos as p}<li>{p.name}: <a href={p.url} target="_blank" rel="noopener">{p.credit}</a> · {p.licence}</li>{/each}
      </ul>
    {/if}
  {/await}
</section>

<style>
  .list { margin: 0; padding-left: var(--space-6); display: flex; flex-direction: column; gap: var(--space-2); font-size: 14px; }
  h2 { font-size: 18px; margin: var(--space-3) 0 0; }
  a { color: var(--accent); }
</style>
