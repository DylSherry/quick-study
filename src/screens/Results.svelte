<script lang="ts">
  import Flag from '../lib/Flag.svelte'
  import Medal from '../lib/Medal.svelte'
  import type { Level } from '../core/knowledge'
  import type { Won } from './Round.svelte'
  export type Miss = { title: string; image: string | null; given: string; fixed?: boolean }
  let { score, total, misses, won, rose = [], beaten = [], best = 0, world = 0, back, added = {}, unit, again = 'Play again', onAgain, onDone }: { score: number; total: number; misses: Miss[]; won: Won[]; beaten?: Won[]; world?: number; rose?: (Won & { level: Level })[]; best?: number; again?: string; added?: Record<string, number>; back: number; unit: string; onAgain: () => void; onDone: () => void } = $props()
  const N = 60
  const tick = (i: number) => { const a = ((i + 0.5) / N) * 2 * Math.PI, f = (r: number) => `${110 + Math.sin(a) * r} ${110 - Math.cos(a) * r}`; return `M${f(88)}L${f(101)}` }
  const one = (n: number) => (n === 1 ? unit.replace(/ies$/, 'y').replace(/s$/, '') : unit)
  const NAMES: Record<string, string> = { flags: 'flag', capitals: 'capital', find: 'place', symbols: 'symbol', outlines: 'shape' }
  const plus = $derived(Object.keys(NAMES).filter((k) => added[k]).map((k) => `${added[k]} ${NAMES[k]}${added[k] > 1 ? 's' : ''}`).join(', '))
  const count = (n: number) => `${n} ${one(n)}`
</script>

{#snippet group(title: string, list: Won[], note: string, level: Level = 0)}
  <div class="card">
    <h2 class="ttl">{#if level}<Medal {level} />{/if}{title}</h2>
    <div class="won">{#each list as w (w.id)}<span>{#if w.image}<Flag src={w.image} class="w" />{/if}{w.name}</span>{/each}</div>
    {#if note}<p class="muted">{note}</p>{/if}
  </div>
{/snippet}

<div class="dial">
  <svg viewBox="0 0 220 220" stroke-width="5" stroke-linecap="round" aria-hidden="true">{#each { length: N } as _, i}<path d={tick(i)} class={{ on: i < Math.round((score / total) * N) }} style="animation-delay:{i * 9}ms" />{/each}</svg>
  <h1>{score}</h1><span class="muted">out of {total}</span>
</div>

<div class="list">
  {#if beaten.length}{@render group('No longer tricky', beaten, '')}{/if}
  {#if won.length}{@render group(`${won.length} new ${one(won.length)}`, won, `${world ? `Your ${unit === 'countries' ? 'world' : unit}: ${world}. ` : ''}Right again tomorrow makes ${won.length === 1 ? 'it' : 'them'} silver.`, 1)}{/if}
  {#if best}<div class="card"><h2>New best run: {best} in a row</h2></div>{/if}
  {#each [3, 2] as const as l (l)}{@const up = rose.filter((r) => r.level === l)}{#if up.length}{@render group(l === 3 ? 'Now gold' : 'Now silver', up, '', l)}{/if}{/each}
  {#if plus}<div class="card"><h2>{plus} added</h2></div>{/if}
  {#if back}<div class="card"><h2>{count(back)} refreshed</h2></div>{/if}
  {#if misses.length}
    <div class="card">
      <h2 class="muted">Worth another look</h2>
      {#each misses as m}
        <div class="miss">{#if m.image}<Flag src={m.image} class="m" />{/if}<div><b>{m.title}</b><span class="muted">{m.given}{m.fixed ? ', then got it' : ''}</span></div></div>
      {/each}
    </div>
  {/if}
</div>

<div class="acts">
  <button class="big" onclick={onDone}>Done</button>
  <button class="big primary" onclick={onAgain}>{again}</button>
</div>

<style>
  .dial { position: relative; flex: none; width: 200px; height: 200px; margin: 6px auto 2px; border-radius: 50%; background: var(--surface); box-shadow: var(--shadow-lg); display: flex; flex-direction: column; align-items: center; justify-content: center; font-weight: 600; }
  .dial svg { position: absolute; inset: 0; }
  .dial path { stroke: var(--track); }
  .dial path.on { stroke: var(--good); animation: tick .25s backwards; }
  @keyframes tick { from { stroke: var(--track); } }
  h1 { font-size: 64px; line-height: 1; letter-spacing: -.04em; }
  h2 { font-size: 1.0625rem; font-weight: 700; }
  .list { flex: 1; min-height: 0; overflow-y: auto; display: flex; flex-direction: column; gap: 12px; margin: 0 -16px; padding: 2px 16px 18px; }
  .ttl { display: flex; align-items: center; gap: 9px; }
  .won { display: flex; flex-wrap: wrap; gap: 9px 14px; margin-top: 11px; }
  .won span { display: flex; align-items: center; gap: 8px; font-size: 0.9375rem; font-weight: 600; }
  .won :global(.w) { width: 32px; border-radius: 5px; }
  p { font-size: 0.9375rem; margin-top: 11px; }
  .miss { display: flex; align-items: center; gap: 14px; margin-top: 12px; }
  .miss :global(.m) { width: 60px; }
  .miss div { display: flex; flex-direction: column; gap: 2px; }
  .miss b { font-size: 1.125rem; }
  .miss span { font-size: 0.9375rem; }
  .acts { display: flex; gap: 10px; flex: none; }
  .acts .big { flex: 1; }
  .acts .big + .big { flex: 2; }
</style>
