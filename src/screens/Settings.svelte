<script lang="ts">
  import { settings, saveSettings } from '../lib/settings.svelte'
  import { days, saveBackup, restoreBackup, startOver } from '../lib/progress.svelte'
  import { guide, installed, shareApp, where } from '../lib/install.svelte'
  import { VERSION, BUILT, update, checkForUpdate } from '../lib/update.svelte'
  import { onMount } from 'svelte'
  import { offline, checkOffline, fillOffline } from '../lib/offline.svelte'
  import { canBuzz, buzz } from '../lib/buzz'
  import { dress } from '../lib/stage.svelte'
  const themes = [['system', 'Auto'], ['light', 'Light'], ['dark', 'Dark']] as const
  const set = (v: (typeof themes)[number][0]) => { settings.theme = v; saveSettings(); dress('world') }
  let note = $state(''), sure = $state(false)
  // Keep counting until everything is on the phone.
  onMount(() => { checkOffline(); fillOffline(); const t = setInterval(() => { if (!offline.total || offline.saved < offline.total) checkOffline() }, 700); return () => clearInterval(t) })
  const ready = $derived(offline.total > 0 && offline.saved >= offline.total)
  let shared = $state('')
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
  <label class="card row"><span><b>Intro cards</b><small class="muted">See new ones before they're asked</small></span><input type="checkbox" bind:checked={settings.intro} onchange={saveSettings} /></label>
  <label class="card row"><span><b>Sounds</b><small class="muted">Notes that climb with your run</small></span><input type="checkbox" bind:checked={settings.sound} onchange={saveSettings} /></label>
  {#if canBuzz}<label class="card row"><span><b>Vibration</b><small class="muted">A small buzz on each answer</small></span><input type="checkbox" bind:checked={settings.buzz} onchange={() => { saveSettings(); buzz(15) }} /></label>{/if}
  <button class="card row wide" onclick={async () => (shared = await shareApp())}><span><b>Share with friends</b><small class="muted">{shared || 'They get steps to add it to their phone'}</small></span><svg class="ic muted" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V3.500M8 7l4-3.800L16 7M7 11H5.500v9.500h13V11H17" /></svg></button>
  {#if !installed}<button class="card row wide" onclick={() => (guide.open = true)}><b>Add to home screen</b><svg class="ic muted" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg></button>{/if}
  <div class="card back">
    <span><b>Backup</b><small class="muted">{when}</small></span>
    <div><button class="pill" onclick={async () => { if (await saveBackup()) note = where.startsWith('ios') ? 'Saved.' : 'Saved to your downloads.' }}>Save</button><label class="pill">Restore<input type="file" accept=".json,application/json,text/plain" onchange={restore} /></label></div>
    {#if note}<p class="muted" role="status">{note}</p>{/if}
  </div>
  <div class="card row" role="status"><span><b>Offline</b><small class="muted">{ready ? 'Ready. Works without internet' : offline.none ? 'This browser needs internet' : offline.total ? `Saving ${offline.saved} of ${offline.total}. Keep the app open` : 'Getting ready'}</small></span>{#if ready}<svg class="ic" style="color:var(--good)" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.500l4.500 4.500L19 7.500" /></svg>{/if}</div>
  <a class="card row" href="#/countries"><b>Countries and capitals</b><svg class="ic muted" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg></a>
  <a class="card row" href="#/privacy"><b>Privacy</b><svg class="ic muted" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg></a>
  <a class="card row" href="#/credits"><b>Credits</b><svg class="ic muted" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg></a>
  {#if sure}<div class="card back" role="alertdialog" aria-label="Start over">
    <span><b>Start over?</b><small class="muted">All your countries, states, elements, lessons and medals go. Only a backup can bring them back.</small></span>
    <div><button class="pill" onclick={() => (sure = false)}>Keep it</button><button class="pill gone" onclick={startOver}>Delete progress</button></div>
  </div>{:else}<button class="card row wide" onclick={() => (sure = true)}><b>Start over</b><svg class="ic muted" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg></button>{/if}
  <button class="ver muted" onclick={checkForUpdate}><b>Version {VERSION}</b><span>{BUILT}</span><span class="st" role="status">{update.note || 'Tap to check for updates'}</span></button>
</section>

<style>
  .round { color: var(--text); }
  .scroll { padding-bottom: calc(20px + env(safe-area-inset-bottom)); }
  .row { display: flex; justify-content: space-between; align-items: center; min-height: 72px; font-size: 1.0625rem; }
  span { display: flex; flex-direction: column; gap: 2px; }
  .row > .ic { flex: none; margin-left: 10px; }
  small { font-size: 0.9375rem; overflow-wrap: anywhere; }
  .ver { align-self: center; padding: 14px 24px; font-size: 0.875rem; text-align: center; line-height: 1.5; }
  .ver b { font-size: 1rem; color: var(--text); display: block; }
  .ver span { display: block; }
  .st { color: var(--accent); font-weight: 600; margin-top: 4px; }
  .wide { width: 100%; flex: none; }
  .seg { display: flex; background: var(--soft); border-radius: 22px; padding: 3px; }
  .seg button { height: 40px; padding: 0 14px; border-radius: 20px; font-weight: 600; font-size: 0.9375rem; color: var(--muted); }
  .seg [aria-pressed='true'] { background: var(--strong); color: var(--on-strong); }
  .back { font-size: 1.0625rem; }
  .back div { display: flex; gap: 10px; margin-top: 14px; }
  .back p { font-size: 0.9375rem; margin-top: 12px; }
  .pill { flex: 1; height: 48px; border-radius: 24px; background: var(--soft); font: 600 1rem var(--font); display: grid; place-items: center; cursor: pointer; position: relative; }
  .gone { background: var(--bad-soft); color: var(--bad-text); }
  .pill input { position: absolute; inset: 0; width: 100%; height: 100%; opacity: 0; cursor: pointer; }
  .pill:focus-within { outline: 3px solid var(--accent); outline-offset: 2px; }
  [type='checkbox'] { appearance: none; -webkit-appearance: none; width: 56px; height: 34px; border-radius: 17px; background: var(--track); position: relative; margin: 0; cursor: pointer; transition: background .2s; flex: none; }
  [type='checkbox']::after { content: ''; position: absolute; left: 4px; top: 4px; width: 26px; height: 26px; border-radius: 50%; background: #fff; transition: transform .2s; }
  [type='checkbox']:checked { background: var(--accent); }
  [type='checkbox']:checked::after { transform: translateX(22px); }
</style>
