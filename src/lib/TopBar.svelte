<script lang="ts">
  import { loadTopicIndex } from '../core/topics'
  let { at }: { at: 'world' | 'birds' } = $props()
  const topics = loadTopicIndex(import.meta.env.BASE_URL).catch(() => [] as string[])
</script>

<header>
  {#await topics then ids}
    {#if ids.includes('birds')}
      <div class="switch"><a href="#/" aria-current={at === 'world' ? 'page' : undefined}>World</a><a href="#/birds" aria-current={at === 'birds' ? 'page' : undefined}>Birds</a></div>
    {:else}<strong>Quick Study</strong>{/if}
  {/await}
  <a class="round" href="#/settings" aria-label="Settings"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h9M19 7h1M4 17h1M11 17h9" /><circle cx="16" cy="7" r="2.5" /><circle cx="8" cy="17" r="2.5" /></svg></a>
</header>

<style>
  header { display: flex; justify-content: space-between; align-items: center; min-height: 52px; flex: none; }
  strong { font-size: 22px; letter-spacing: -.02em; padding-left: 4px; }
  .round { color: var(--text); margin-left: auto; }
  .switch { display: flex; background: var(--surface); border-radius: 26px; padding: 4px; box-shadow: var(--shadow); }
  .switch a { height: 44px; border-radius: 22px; padding: 0 20px; display: grid; place-items: center; text-decoration: none; font-weight: 600; font-size: 16px; color: var(--muted); }
  .switch a[aria-current] { background: var(--strong); color: var(--on-strong); }
</style>
