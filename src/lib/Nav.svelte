<script lang="ts">
  import { tabLink, type MapId } from './router.svelte'
  let { at, map }: { at: 'home' | 'explore' | 'progress'; map: MapId } = $props()
  const tabs = [
    { id: 'home', label: 'Home', d: 'M4 10.6 12 4l8 6.600V19a1 1 0 0 1-1 1h-4.500v-5.500h-5V20H5a1 1 0 0 1-1-1z' },
    { id: 'explore', label: 'Explore', d: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM3 12h18M12 3c3.500 3 3.500 15 0 18M12 3c-3.500 3-3.500 15 0 18' },
    { id: 'progress', label: 'Progress', d: 'M5 20v-6M12 20V5M19 20v-9' },
  ] as const
  /** Elements are explored on a table, not a globe. */
  const GRID = 'M4 4h5v5H4zM15 4h5v5h-5zM4 15h5v5H4zM15 15h5v5h-5z'
</script>

<nav aria-label="Main">
  <div class="tabs">
    {#each tabs as t (t.id)}
      <a href={tabLink(map, t.id)} aria-current={at === t.id ? 'page' : undefined}><svg class={['ic', { fill: t.id === 'home' && at === 'home' }]} viewBox="0 0 24 24" aria-hidden="true"><path d={t.id === 'explore' && map === 'elements' ? GRID : t.d} /></svg>{t.label}</a>
    {/each}
  </div>
  <a class="play" href={tabLink(map, 'play')}><svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M6 3.500v17a1 1 0 0 0 1.500.9l14-8.500a1 1 0 0 0 0-1.800l-14-8.500A1 1 0 0 0 6 3.500z" /></svg>Play</a>
</nav>

<style>
  nav { display: flex; gap: 10px; align-items: center; margin-top: auto; flex: none; position: relative; z-index: 2; }
  .tabs { flex: 1; display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); background: var(--surface); border-radius: 32px; padding: 5px; box-shadow: var(--shadow-lg); }
  a { text-decoration: none; -webkit-user-select: none; user-select: none; transition: transform .12s; }
  a:active { transform: scale(.96); }
  .tabs a { height: 54px; border-radius: 27px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 3px; font-size: min(0.8125rem, 13.8px); font-weight: 600; color: var(--muted); }
  .tabs a[aria-current] { background: var(--soft); color: var(--text); }
  .fill { fill: currentColor; }
  .play { width: 104px; height: 64px; border-radius: 32px; background: var(--accent); color: var(--on-accent); box-shadow: var(--shadow-play); display: flex; align-items: center; justify-content: center; gap: 8px; font-size: min(1.125rem, 19.1px); font-weight: 700; }
</style>
