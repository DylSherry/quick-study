<script lang="ts">
  import { notes } from '../core/notes'
  import factText from '../data/country-facts.txt?raw'
  import capitalText from '../data/capital-notes.txt?raw'
  import facts from '../globe/facts.json'
  import { ATLASES, elements, type AtlasId } from '../lib/stage.svelte'
  import { progress } from '../lib/progress.svelte'
  import { canAsk } from '../core/round'
  import { levelOf, itemState, isYours, LEVEL_NAMES } from '../core/knowledge'
  import { lookalikes } from '../core/lookalikes'
  import { people } from '../core/format'
  import { mixupsOf } from '../lib/mixups'
  import { hue } from '../globe/palette'
  import { swap, placeLink } from '../lib/router.svelte'
  import Flag from '../lib/Flag.svelte'
  import Tile from '../lib/Tile.svelte'
  import Medal from '../lib/Medal.svelte'

  let { map, id, onClose }: { map: AtlasId; id: string; onClose: () => void } = $props()
  type Fact = { pop: number; near: string[]; capital?: string }
  const FACT = map === 'geography' ? notes(factText) : {}, CAPITAL = map === 'geography' ? notes(capitalText) : {}
  const F = facts as Record<string, Fact>
  // svelte-ignore state_referenced_locally
  const { places, indexOf, ids, topic, skills } = ATLASES[map]
  const at = (x: string) => places[indexOf.get(x)!]
  const el = $derived(elements.find((e) => e.id === id)), family = $derived(el ? elements.filter((e) => e.group === el.group && e.id !== id).map((e) => e.id!) : [])
  const p = $derived(at(id)), f = $derived(F[id] ?? { pop: 0, near: [] }), now = Date.now()
  const rank = $derived(ids.filter((x) => F[x]?.pop > f.pop).length + 1)
  const mine = $derived(mixupsOf(id).filter((x) => indexOf.has(x)))
  // Flags you have actually confused come first, then ones that look alike.
  const alike = $derived(map !== 'geography' ? [] : [...new Set([...mine, ...lookalikes(id)])].slice(0, 4))
  const record = $derived(skills.filter((s) => canAsk(id, s.id)).map((s) => {
    const it = progress.data[`${topic}/${s.id}/${id}`], st = itemState(it, now), level = levelOf(it, now)
    return { ...s, level, right: it?.right ?? 0, seen: it?.seen ?? 0, note: st === 'fading' ? 'Fading' : isYours(st) ? LEVEL_NAMES[skills.length > 1 ? Math.min(2, level) : level] : it?.seen ? 'Forgotten' : 'Not yet' }
  }))
</script>

{#snippet links(list: string[])}
  <div class="links">{#each list as x (x)}<button onclick={() => swap(placeLink(map, x, true))}>{#if at(x).flag}<Flag src={at(x).flag!} class="s" />{:else if el}<b>{elements.find((e) => e.id === x)!.symbol}</b>{:else}<i style="background:{hue(at(x).group!)}"></i>{/if}{at(x).name}</button>{/each}</div>
{/snippet}

<div class="page">
  <header>
    <h1>{p.name}</h1>
    <button class="round" aria-label="Close" onclick={onClose}><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg></button>
  </header>
  {#if el}
  <div class="top el">
    <Tile symbol={el.symbol} number={el.number} colour={ATLASES.elements.hues[el.group]} size={108} />
    <dl>
      <div><dt>Known for</dt><dd>{el.note}</dd></div>
      {#if el.from}<div><dt>Symbol</dt><dd>From {el.from}</dd></div>{/if}
      <div><dt>Family</dt><dd><i style="background:{hue(el.group)}"></i>{el.group}</dd></div>
    </dl>
  </div>
  {:else}
  <div class={['top', { flagless: !p.flag }]}>
    {#if p.flag}<Flag src={p.flag} alt="Flag of {p.name}" class="big-flag" />{/if}
    <dl>
      <div><dt>Capital</dt><dd>{p.capital ?? f.capital}</dd></div>
      <div><dt>{map === 'us' ? 'Region' : 'Continent'}</dt><dd><i style="background:{hue(p.group!)}"></i>{p.group}</dd></div>
      <div><dt>People</dt><dd>{people(f.pop)}</dd><small>#{rank} of {ids.length}</small></div>
    </dl>
  </div>
  {#if FACT[id]}<div class="card fact"><p>{FACT[id]}</p>{#if CAPITAL[id]}<p class="muted"><b>{p.capital}</b> {CAPITAL[id]}</p>{/if}</div>{/if}
  {/if}
  <h2>Your record</h2>
  <div class="card rec">
    {#each record as r (r.id)}
      <div>{#if r.level}<Medal level={skills.length > 1 && r.level > 2 ? 2 : r.level} size={26} />{:else}<i class="none"></i>{/if}<b>{r.label}</b><span class="muted">{r.note}</span><span class="n">{r.seen ? `${r.right} of ${r.seen} right` : ''}</span></div>
    {/each}
  </div>
  {#if el}<h2>Same family</h2>{@render links(family)}
  {:else}<h2>Neighbours</h2>
  {#if f.near.length}{@render links(f.near)}{:else}<p class="muted">{map === 'us' ? 'No other state touches it.' : 'None. No land borders.'}</p>{/if}{/if}
  {#if alike.length}<h2>{mine.length ? 'Easy to mix up' : 'Similar flags'}</h2>{@render links(alike)}{/if}
</div>

<style>
  .page { flex: none; height: 64%; margin: 0 -16px; overflow-y: auto; overscroll-behavior: contain; background: var(--bg); border-radius: 30px 30px 0 0; box-shadow: var(--shadow-lg); padding: 0 16px calc(24px + env(safe-area-inset-bottom)); pointer-events: auto; position: relative; z-index: 1; animation: up .32s cubic-bezier(.2, .9, .25, 1); }
  @keyframes up { from { transform: translateY(40px); opacity: 0; } }
  header { position: sticky; top: 0; z-index: 1; background: var(--bg); display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 16px 0 12px 4px; }
  h1 { font-size: 1.6875rem; line-height: 1.12; letter-spacing: -.025em; overflow-wrap: anywhere; min-width: 0; }
  h2 { font-size: 0.9375rem; font-weight: 600; color: var(--muted); margin: 20px 0 9px; padding-left: 4px; }
  p { padding-left: 4px; font-size: 1rem; }
  .top { display: grid; grid-template-columns: 150px 1fr; gap: 18px; align-items: center; }
  .top :global(.big-flag) { width: 150px; border-radius: 14px; }
  .flagless { grid-template-columns: 1fr; padding-top: 2px; }
  dl { margin: 0; display: flex; flex-direction: column; gap: 9px; min-width: 0; }
  .flagless dl { display: grid; grid-template-columns: repeat(3, auto); justify-content: space-between; padding: 0 4px; align-items: start; }
  dt { font-size: 0.8125rem; color: var(--muted); }
  dd { font-size: 1.0625rem; font-weight: 700; line-height: 1.2; margin: 1px 0 0; display: flex; align-items: center; gap: 7px; }
  dd i, .links i { width: 10px; height: 10px; border-radius: 50%; flex: none; }
  small { font-size: 0.8125rem; color: var(--muted); }
  .fact { margin-top: 16px; }
  .fact p { padding: 0; font-size: 1.0625rem; font-weight: 600; line-height: 1.35; }
  .fact .muted { font-size: 0.9375rem; font-weight: 400; margin-top: 8px; }
  .fact .muted b { display: block; font-size: 0.8125rem; }
  .rec { display: flex; flex-direction: column; gap: 13px; }
  .rec div { display: flex; align-items: center; gap: 10px; font-size: 1rem; }
  .rec .none { width: 22px; height: 22px; margin: 0 2px; border-radius: 50%; border: 2px solid var(--track); flex: none; }
  .rec span { font-size: 0.9375rem; }
  .rec .n { margin-left: auto; font-variant-numeric: tabular-nums; font-weight: 600; white-space: nowrap; }
  .top.el { grid-template-columns: auto 1fr; align-items: start; }
  .links b { color: var(--muted); }
  .links { display: flex; flex-wrap: wrap; gap: 8px; }
  .links button { height: 44px; display: flex; align-items: center; gap: 9px; padding: 0 15px 0 11px; border-radius: 22px; background: var(--surface); box-shadow: var(--shadow); font-size: 0.9375rem; font-weight: 600; }
  .links :global(.s) { width: 28px; border-radius: 4px; }
</style>
