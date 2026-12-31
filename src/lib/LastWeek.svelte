<script lang="ts" module>
  import { log } from './progress.svelte'
  import { monday, weekSum } from '../core/log'
  import { dayKey } from '../core/days'
  const KEY = 'study.week.v1', here = () => dayKey(monday(new Date()))
  /** Once a week, if there was anything last week. */
  export const weekDue = () => { try { return localStorage.getItem(KEY) !== here() && weekSum(log.data, new Date(), 1).right > 0 } catch { return false } }
  const seen = () => { try { localStorage.setItem(KEY, here()) } catch { /* shows again */ } }
</script>

<script lang="ts">
  let { onDone }: { onDone: () => void } = $props()
  const w = weekSum(log.data, new Date(), 1), before = weekSum(log.data, new Date(), 2)
</script>

<div class="card lw" role="status">
  <div class="t"><b>Last week</b>{#if before.right && w.right > before.right}<span class="up">Up {w.right - before.right} on the one before</span>{/if}</div>
  <button class="x muted" aria-label="Close" onclick={() => { seen(); onDone() }}><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg></button>
  <p><span><b>{w.days}</b> {w.days === 1 ? 'day' : 'days'}</span><span><b>{w.right}</b> right</span><span><b>{w.fresh}</b> new</span></p>
</div>

<style>
  .lw { flex: none; display: grid; grid-template-columns: 1fr auto; padding: 10px 6px 13px 18px; align-items: center; }
  .t { display: flex; align-items: baseline; gap: 10px; }
  .t b { font-size: 1.0625rem; }
  .up { color: var(--good); font-size: 0.875rem; font-weight: 600; }
  .x { width: 40px; height: 36px; display: grid; place-items: center; }
  .x .ic { width: 20px; height: 20px; }
  p { grid-column: 1 / -1; display: flex; gap: 22px; color: var(--muted); font-size: 1rem; }
  p b { color: var(--text); font-size: 1.25rem; font-variant-numeric: tabular-nums; }
</style>
