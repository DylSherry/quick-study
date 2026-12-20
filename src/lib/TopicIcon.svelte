<script lang="ts">
  let { id }: { id: string } = $props()
</script>

<span class="tile" style="background: var(--topic-{id}, var(--accent))" aria-hidden="true">
  <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    {#if id === 'geography'}
      <circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18" />
    {:else if id === 'birds'}
      <path d="M16 7h.01M3.4 18H12a8 8 0 0 0 8-8V7a4 4 0 0 0-7.3-2.2L2 20" /><path d="M20 7l2 .5-2 .5M10 18v3M14 17.7V21" />
    {:else}
      <path d="M4 19V5a2 2 0 0 1 2-2h12v18H6a2 2 0 0 1-2-2zM8 7h6" />
    {/if}
  </svg>
</span>

<style>
  .tile { width: 56px; height: 56px; flex: none; border-radius: 14px; color: #fff; display: grid; place-items: center; }
</style>
