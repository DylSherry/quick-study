<script lang="ts">
  import { getTopic } from '../lib/topicStore'
  import PhotoLearn from '../modes/PhotoLearn.svelte'
  let { topic }: { topic: string } = $props()
  const data = $derived(getTopic(topic))
</script>

<section class="screen scroll">
  <div class="bar-top"><a class="round" style="color: inherit" href="#/birds" aria-label="Back"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg></a><h1>Browse</h1></div>
  {#await data then t}<PhotoLearn items={t.items} />{:catch}<p class="muted">This didn't load. Check your connection.</p>{/await}
</section>
