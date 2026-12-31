<script lang="ts">
  import { getAllTopics } from '../lib/topicStore'
  const photos = getAllTopics().then((ts) => ts.flatMap((t) => t.items.flatMap((i) => ((i.photos as any[]) ?? []).map((p) => ({ ...p, name: i.name })))))
</script>

<section class="screen scroll">
  <div class="bar-top"><a class="round" href="#/settings" aria-label="Back"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg></a><h1>Credits</h1></div>
  <div class="card">
    <p>Map: Natural Earth (public domain), via world-atlas</p>
    <p>US states: US Census Bureau (public domain), via us-atlas</p>
    <p>Population: World Bank, World Development Indicators (CC BY 4.0), US Census Bureau and Natural Earth</p>
    <p>Flags: flag-icons by Lipis (MIT)</p>
    <p>Country codes: i18n-iso-countries (MIT)</p>
    <p>Font: Inter (SIL Open Font License)</p>
    <p>Software: Svelte (MIT), earcut (ISC), fflate (MIT)</p>
  </div>
  {#await photos then ps}{#if ps.length}<div class="card">{#each ps as p}<p>{p.name}: <a href={p.url} target="_blank" rel="noopener">{p.credit}</a> · {p.licence}</p>{/each}</div>{/if}{:catch}<!-- offline: the list above still shows -->{/await}
</section>

<style>
  .round { color: var(--text); }
  p { font-size: 0.9375rem; line-height: 1.45; }
  p + p { margin-top: 10px; }
</style>
