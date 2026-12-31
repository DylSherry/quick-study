<script lang="ts">
  import { paused, forget } from './paused.svelte'
  import { lessonLink, roundLink, type MapId } from './router.svelte'
  import Ring from './Ring.svelte'
  /** big: the main button in Play. */
  let { big = false }: { big?: boolean } = $props()
  const p = $derived(paused.it), href = $derived(!p ? '' : p.kind === 'lesson' ? lessonLink(p.topic as MapId, p.n) : roundLink(p.topic, p.mode, p.group))
  const part = $derived(!p ? 0 : p.kind === 'lesson' ? p.at / p.steps.length : p.done / p.total)
  const what = $derived(!p ? '' : p.kind === 'lesson' ? `Lesson: ${p.label}` : `${p.label}, ${p.done} of ${p.total} done`)
</script>

{#if p && big}
  <a class="big primary next" {href}><svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor" aria-hidden="true"><path d="M7 4.500v15l13-7.500z" /></svg><span><b>Carry on</b><small>{what}</small></span></a>
{:else if p}
  <div class="card">
    <a {href}><Ring value={part} color="var(--accent)" track="var(--accent-track)" text="" /><span class="t"><b>Carry on</b><span class="muted">{what}</span></span></a>
    <button class="muted" aria-label="Drop this round" onclick={forget}><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7l10 10M17 7L7 17" /></svg></button>
  </div>
{/if}

<style>
  .next { flex: none; display: flex; align-items: center; gap: 14px; height: auto; min-height: 68px; padding: 10px 22px; text-align: left; text-decoration: none; justify-content: flex-start; }
  .next span { display: flex; flex-direction: column; gap: 1px; min-width: 0; }
  .next b { font-size: 1.1875rem; }
  .next small { font-size: 0.9375rem; font-weight: 500; }
  .card { display: flex; align-items: center; flex: none; padding: 0; }
  .card a { flex: 1; min-width: 0; display: flex; align-items: center; gap: 14px; padding: 13px 0 13px 14px; color: var(--text); text-decoration: none; }
  .t { min-width: 0; display: flex; flex-direction: column; gap: 3px; font-size: 0.9375rem; }
  .t b { font-size: 1.125rem; }
  .t .muted { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .card button { width: 52px; height: 60px; display: grid; place-items: center; }
</style>
