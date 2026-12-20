<script lang="ts">
  import { router } from './lib/router.svelte'
  import { applyTheme } from './lib/settings.svelte'
  import Home from './screens/Home.svelte'
  import Topic from './screens/Topic.svelte'
  import Play from './screens/Play.svelte'
  import Settings from './screens/Settings.svelte'
  import Credits from './screens/Credits.svelte'

  applyTheme()
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applyTheme)
  const r = $derived(router.route)
</script>

{#if r.name === 'home'}<Home />
{:else if r.name === 'topic'}<Topic topic={r.topic} />
{:else if r.name === 'play'}{#key `${r.topic}/${r.modeId}/${r.group}`}<Play topic={r.topic} modeId={r.modeId} group={r.group} />{/key}
{:else if r.name === 'settings'}<Settings />
{:else}<Credits />{/if}
