<script lang="ts">
  import type { Snippet } from 'svelte'
  import { stage, globe, globeSlot } from './stage.svelte'
  /** Something to sit in the bottom left corner. */
  let { corner }: { corner?: Snippet } = $props()
</script>

<div class="slot" {@attach globeSlot}>
  {#if stage.status === 'no-webgl'}<p>This browser can't draw the globe. The quizzes still work.</p>
  {:else if stage.status === 'failed'}<p>The globe didn't load. It will try again when you're online.</p>{/if}
  {#if corner}<div class="corner">{@render corner()}</div>{/if}
  {#if stage.lean !== 'up'}
    <button class="round north" onclick={() => globe?.level()} aria-label="Turn north back to the top">
      <svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true" style="transform: rotate({stage.lean === 'down' ? 180 : 0}deg)"><path fill="#ef4444" d="M12 3l5 9H7z" /><path fill="var(--muted)" d="M12 21l5-9H7z" /></svg>
    </button>
  {/if}
</div>

<style>
  .slot { position: relative; flex: 1; min-height: 0; display: grid; place-items: center; text-align: center; color: var(--muted); padding: 0; }
  .corner { position: absolute; left: -4px; bottom: -2px; }
  .north { position: absolute; right: 0; bottom: 0; }
</style>
