<script lang="ts">
  import { settings, saveSettings } from '../lib/settings.svelte'
  import { go } from '../lib/router.svelte'
</script>

<section class="screen">
  <div class="topbar">
    <button class="icon-btn" aria-label="Back" onclick={() => go('#/')}><svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M15 6l-6 6 6 6"/></svg></button>
    <h1>Settings</h1>
  </div>
  <div class="card">
    <label for="theme">Theme</label>
    <select id="theme" bind:value={settings.theme} onchange={saveSettings}>
      <option value="system">Match phone</option><option value="light">Light</option><option value="dark">Dark</option>
    </select>
  </div>
  <label class="card toggle">
    <span>Timer (15 s per question)</span>
    <input type="checkbox" bind:checked={settings.timer} onchange={saveSettings} />
  </label>
  <a class="card link" href="#/credits">Credits &amp; licences</a>
</section>

<style>
  .card { display: flex; justify-content: space-between; align-items: center; min-height: 60px; font-size: 17px; }
  select { font: inherit; padding: var(--space-2); border-radius: 8px; border: 1px solid var(--border); background: var(--surface-2); color: var(--text); }
  input[type='checkbox'] { width: 24px; height: 24px; accent-color: var(--accent); }
  .link { color: inherit; text-decoration: none; }
</style>
