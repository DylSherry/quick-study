<script lang="ts">
  import { settings, saveSettings } from '../lib/settings.svelte'
  import { dress } from '../lib/stage.svelte'
  const themes = [['system', 'Auto'], ['light', 'Light'], ['dark', 'Dark']] as const
  const set = (v: (typeof themes)[number][0]) => { settings.theme = v; saveSettings(); dress('world') }
</script>

<section class="screen scroll">
  <div class="bar-top"><a class="round" href="#/" aria-label="Back"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg></a><h1>Settings</h1></div>
  <div class="card row"><b>Look</b><div class="seg">{#each themes as [v, l] (v)}<button aria-pressed={settings.theme === v} onclick={() => set(v)}>{l}</button>{/each}</div></div>
  <label class="card row"><span><b>Timer</b><small class="muted">15 seconds a question</small></span><input type="checkbox" bind:checked={settings.timer} onchange={saveSettings} /></label>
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
  input { appearance: none; -webkit-appearance: none; width: 56px; height: 34px; border-radius: 17px; background: var(--track); position: relative; margin: 0; cursor: pointer; transition: background .2s; flex: none; }
  input::after { content: ''; position: absolute; left: 4px; top: 4px; width: 26px; height: 26px; border-radius: 50%; background: #fff; transition: transform .2s; }
  input:checked { background: var(--accent); }
  input:checked::after { transform: translateX(22px); }
</style>
