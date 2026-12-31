<script lang="ts">
  import { days, saveBackup, remindLater } from './progress.svelte'
  import { ago } from '../core/reminder'
  import { dayKey } from '../core/days'
  let { onDone }: { onDone: () => void } = $props()
  let saved = $state(false)
  // svelte-ignore state_referenced_locally
  const when = ago(days.backup, dayKey(new Date()))
  async function save() { if (await saveBackup()) { saved = true; setTimeout(onDone, 1600) } }
</script>

<div class="card bk" role="status">
  {#if saved}<svg class="ic ok" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.500l4.500 4.500L19 7.500" /></svg><span><b>Backed up</b></span>
  {:else}
    <span><b>Back up progress</b><small class="muted">{when}</small></span>
    <button class="save" onclick={save}>Save</button>
    <button class="x muted" aria-label="Not now" onclick={() => { remindLater(); onDone() }}><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg></button>
  {/if}
</div>

<style>
  .bk { flex: none; display: flex; align-items: center; gap: 6px; min-height: 78px; padding: 12px 6px 12px 18px; }
  span { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; }
  b { font-size: 1.0625rem; letter-spacing: -.01em; }
  small { font-size: 0.875rem; }
  .save { height: 44px; padding: 0 18px; border-radius: 22px; background: var(--accent); color: var(--on-accent); font-weight: 700; font-size: 1rem; }
  .x { width: 40px; height: 44px; display: grid; place-items: center; }
  .x .ic { width: 20px; height: 20px; }
  .ok { color: var(--good); width: 28px; height: 28px; margin-right: 8px; }
</style>
