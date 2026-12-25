<script lang="ts">
  import { getTopic } from '../lib/topicStore'
  import { progress } from '../lib/progress.svelte'
  import { tally } from '../core/knowledge'
  import { roundLink } from '../lib/router.svelte'
  import TopBar from '../lib/TopBar.svelte'
  import Ring from '../lib/Ring.svelte'
  const topic = getTopic('birds')
</script>

<section class="screen">
  <TopBar at="birds" />
  {#await topic then t}
    {@const n = tally(progress.data, 'birds', ['id'], t.items.map((i) => i.id), Date.now())}
    <div class="card ring"><Ring value={n.have / t.items.length} soon={(n.have + n.coming) / t.items.length} size={200} width={16} font={52} color="var(--accent)" track="var(--accent-track)" text={String(n.have)} /><p class="muted">of {t.items.length} birds you know right now</p></div>
    {#if n.fading.length || n.coming}<a class="card" href={roundLink('birds', 'today')}><b>Today's 10</b></a>{/if}
    <div class="acts"><a class="big" href="#/learn/birds">Browse</a><a class="big primary" href={roundLink('birds', 'id')}>Play</a></div>
  {:catch}<p class="muted">Birds didn't load. Check your connection.</p>{/await}
</section>

<style>
  .ring { flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 20px; font-size: 17px; }
  .acts { display: flex; gap: 10px; }
  .acts a { flex: 1; display: grid; place-items: center; text-decoration: none; color: var(--text); }
  .acts .primary { flex: 2; color: var(--on-accent); }
</style>
