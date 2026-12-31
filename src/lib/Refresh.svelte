<script lang="ts">
  import { roundLink } from './router.svelte'
  let { n, topic }: { n: number; topic: string } = $props()
</script>

<a href={roundLink(topic, 'refresh')}><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 11a8 8 0 1 0-2.300 6.300M20 5v6h-6" /></svg>Refresh {n} fading</a>

<style>
  a { display: inline-flex; align-items: center; gap: 7px; height: 36px; margin: 5px 0 0 -4px; padding: 0 14px 0 11px; border-radius: 18px; background: var(--surface); box-shadow: var(--shadow); color: var(--text); text-decoration: none; font-size: 0.9375rem; font-weight: 600; position: relative; }
  a::after { content: ''; position: absolute; inset: -5px 0; }
  .ic { width: 17px; height: 17px; color: var(--accent); }
</style>
