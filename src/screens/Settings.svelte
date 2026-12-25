<script lang="ts">
  import { settings, saveSettings } from '../lib/settings.svelte'
  import { days, downloadBackup, restoreBackup } from '../lib/progress.svelte'
  import { dress } from '../lib/stage.svelte'
  const themes = [['system', 'Auto'], ['light', 'Light'], ['dark', 'Dark']] as const
  const set = (v: (typeof themes)[number][0]) => { settings.theme = v; saveSettings(); dress('world') }
  let note = $state('')
  async function restore(e: Event & { currentTarget: HTMLInputElement }) {
    const f = e.currentTarget.files?.[0], input = e.currentTarget
    if (!f) return
    try { await restoreBackup(f); note = 'Backup restored.'; dress('world') } catch (x) { note = (x as Error).message }
    input.value = ''
  }
  const when = $derived(days.backup ? `Last saved ${new Date(`${days.backup}T12:00`).toLocaleDateString('en-ZA', { day: 'numeric', month: 'long' })}` : 'Your progress is only on this phone')
</script>

<section class="screen scroll">
  <div class="bar-top"><a class="round" href="#/" aria-label="Back"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg></a><h1>Settings</h1></div>
  <div class="card row"><b>Look</b><div class="seg">{#each themes as [v, l] (v)}<button aria-pressed={settings.theme === v} onclick={() => set(v)}>{l}</button>{/each}</div></div>
  <label class="card row"><span><b>Timer</b><small class="muted">15 seconds a question</small></span><input type="checkbox" bind:checked={settings.timer} onchange={saveSettings} /></label>
  <div class="card back">
    <span><b>Backup</b><small class="muted">{when}</small></span>
    <div><button class="pill" onclick={() => { downloadBackup(); note = 'Saved to your downloads.' }}>Save</button><label class="pill">Restore<input type="file" accept=".json,application/json,text/plain" onchange={restore} /></label></div>
    {#if note}<p class="muted" role="status">{note}</p>{/if}
  </div>
  <a class="card row" href="#/credits"><b>Credits</b><svg class="ic muted" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg></a>
</section>

<style>
  .round { color: var(--text); }
  .row { display: flex; justify-content: space-between; align-items: center; min-height: 72px; font-size: 17px; }
  span { display: flex; flex-direction: column; gap: 2px; }
  small { font-size: 15px; }
  .seg { display: flex; background: var(--soft); border-radius: 22px; padding: 3px; }
  .seg button { height: 40px; padding: 0 14px; border-radius: 20px; font-weight: 600; font-size: 15px; color: var(--muted); }
  .seg [aria-pressed='true'] { background: var(--strong); color: var(--on-strong); }
  .back { font-size: 17px; }
  .back div { display: flex; gap: 10px; margin-top: 14px; }
  .back p { font-size: 15px; margin-top: 12px; }
  .pill { flex: 1; height: 48px; border-radius: 24px; background: var(--soft); font: 600 16px var(--font); display: grid; place-items: center; cursor: pointer; position: relative; }
  .pill input { position: absolute; inset: 0; width: 100%; height: 100%; opacity: 0; cursor: pointer; }
  .pill:focus-within { outline: 3px solid var(--accent); outline-offset: 2px; }
  [type='checkbox'] { appearance: none; -webkit-appearance: none; width: 56px; height: 34px; border-radius: 17px; background: var(--track); position: relative; margin: 0; cursor: pointer; transition: background .2s; flex: none; }
  [type='checkbox']::after { content: ''; position: absolute; left: 4px; top: 4px; width: 26px; height: 26px; border-radius: 50%; background: #fff; transition: transform .2s; }
  [type='checkbox']:checked { background: var(--accent); }
  [type='checkbox']:checked::after { transform: translateX(22px); }
</style>
