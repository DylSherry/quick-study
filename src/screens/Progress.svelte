<script lang="ts">
  import { ATLASES, askable, type AtlasId } from '../lib/stage.svelte'
  import { progress } from '../lib/progress.svelte'
  import { tally } from '../core/knowledge'
  import { hue } from '../globe/palette'
  import { roundLink } from '../lib/router.svelte'
  import Medal from '../lib/Medal.svelte'
  import { levels, run } from '../lib/wins.svelte'
  import { LEVEL_NAMES } from '../core/knowledge'
  import Ring from '../lib/Ring.svelte'
  import { log } from '../lib/progress.svelte'
  import { weekSum } from '../core/log'
  import Week from '../lib/Week.svelte'
  import Nav from '../lib/Nav.svelte'

  let { map }: { map: AtlasId } = $props()
  // svelte-ignore state_referenced_locally
  const { places, ids: all, modes: M, topic, hues, skills, title } = ATLASES[map], many = skills.length > 1, now = Date.now()
  const modes = $derived(skills.map((k) => ({ ...k, of: askable(all, k.id).length, ...tally(progress.data, topic, [k.id], all, now) })))
  // Only ever goes up. A typed answer is also recorded as a flag, so leave typing out or it counts twice.
  const rights = $derived(Object.entries(progress.data).reduce((n, [k, p]) => (skills.some((x) => k.startsWith(`${topic}/${x.id}/`)) ? n + p.right : n), 0))
  const week = $derived(weekSum(log.data, new Date())), last = $derived(weekSum(log.data, new Date(), 1))
  const medals = $derived(levels(map))
  const world = $derived(tally(progress.data, topic, M, all, now))
  const conts = $derived(Object.keys(hues).map((g) => {
    const ids = places.filter((p) => p.group === g).map((p) => p.id!), t = tally(progress.data, topic, M, ids, now)
    return { g, total: ids.length, have: t.have, bars: modes.map((m) => ({ c: many ? `var(--${m.c})` : hue(g), k: tally(progress.data, topic, [m.id], ids, now).have / Math.max(1, askable(ids, m.id).length) })) }
  }))
</script>

<section class="screen scroll">
  <div class="bar-top"><h1>Progress</h1></div>
  {#if many}<div class="card rings" style="--n:{modes.length}">
    {#each modes as m (m.id)}
      <a href={roundLink(topic, m.id)} aria-label="{m.plural}: {m.have} of {m.of}. Play">
        <Ring value={m.have / m.of} size={modes.length > 3 ? 64 : 78} width={modes.length > 3 ? 8 : 9} font={modes.length > 3 ? 19 : 22} color="var(--{m.c})" track="var(--{m.c}-track)" text={String(m.have)} />
        <span>{m.plural}</span>
      </a>
    {/each}
  </div>{/if}
  <div class={['card conts', { many, long: map === 'elements' }]}>
    <div class="head"><h2>{title}</h2><span class="muted"><b>{world.have}</b> / {all.length}</span></div>
    {#each conts as c (c.g)}
      <a href={roundLink(topic, many ? 'mix' : 'find', c.g)}>
        <b>{c.g}</b>
        <span class="bars" aria-hidden="true">{#each c.bars as b (b.c)}<i><i style="width:{b.k ? Math.max(6, b.k * 100) : 0}%;background:{b.c}"></i></i>{/each}</span>
        <span class="muted"><b>{c.have}</b> / {c.total}</span>
      </a>
    {/each}
  </div>
  <div class="card medals">
    {#each [3, 2, 1] as const as l (l)}<div><Medal level={l} size={40} /><b>{medals[l]}</b><span class="muted">{LEVEL_NAMES[l]}</span></div>{/each}
    <p class="muted">Bronze: got it right. Silver: still knew it another day. {map === 'elements' ? 'Gold: symbol and place both silver.' : many ? 'Gold: flag, capital and place all silver.' : "Gold: it's stuck for weeks."}</p>
  </div>
  <div class="card best"><div><b>{rights}</b><span class="muted">Right answers</span></div><div><b>{run.best}</b><span class="muted">Best run</span></div></div>
  <Week />
  {#if week.right || last.right}<div class="card best three"><p>This week{#if last.right}<span class="muted">, and last</span>{/if}</p>
    {#each [['Days', week.days, last.days], ['Right', week.right, last.right], ['New', week.fresh, last.fresh]] as const as [l, a, b] (l)}<div><b>{a}</b><span class="muted">{l}</span>{#if last.right}<span class="was">{b}</span>{/if}</div>{/each}
  </div>{/if}
  <div class="dock"><Nav at="progress" {map} /></div>
</section>

<style>
  .bar-top { height: 52px; padding-left: 4px; }
  .rings { display: grid; grid-template-columns: repeat(var(--n), minmax(0, 1fr)); padding: 17px 8px 14px; }
  a { color: inherit; text-decoration: none; }
  .rings a { display: flex; flex-direction: column; align-items: center; gap: 9px; font-weight: 600; font-size: 0.9375rem; }
  .conts { padding: 15px 16px 9px; }
  .head { display: flex; justify-content: space-between; align-items: baseline; margin-bottom: 4px; }
  h2 { font-size: 1.0625rem; font-weight: 700; }
  .conts a { display: grid; grid-template-columns: minmax(78px, 5.2rem) 1fr 3.7rem; gap: 10px; align-items: center; min-height: 46px; font-size: 0.9375rem; }
  .conts.long a { grid-template-columns: minmax(138px, 8.7rem) 1fr 3.7rem; }
  .bars { display: flex; flex-direction: column; gap: 4px; }
  .bars > i { height: 5px; border-radius: 3px; background: var(--track); overflow: hidden; }
  .conts:not(.many) .bars > i { height: 9px; border-radius: 5px; }
  .conts:not(.many) .bars i i { border-radius: 5px; }
  .bars i i { display: block; height: 100%; border-radius: 3px; }
  .conts a > b { font-weight: 600; }
  .conts a > .muted { white-space: nowrap; text-align: right; font-variant-numeric: tabular-nums; }
  span b { color: var(--text); }
  .medals { display: grid; grid-template-columns: repeat(3, 1fr); gap: 0 8px; padding: 18px 16px 15px; }
  .medals div { display: flex; flex-direction: column; align-items: center; font-size: 0.875rem; font-weight: 600; }
  .medals div b { font-size: 1.375rem; margin-top: 7px; font-variant-numeric: tabular-nums; }
  .medals p { grid-column: 1 / -1; font-size: 0.875rem; line-height: 1.4; margin-top: 13px; text-align: center; }
  .best { display: grid; grid-template-columns: 1fr 1fr; padding: 14px 16px; text-align: center; font-size: 0.875rem; font-weight: 600; }
  .best div { display: flex; flex-direction: column; }
  .best b { font-size: 1.625rem; letter-spacing: -.02em; font-variant-numeric: tabular-nums; }
  .three { grid-template-columns: repeat(3, 1fr); }
  .three p { grid-column: 1 / -1; text-align: left; font-size: 1.0625rem; font-weight: 700; margin-bottom: 8px; }
  .was { color: var(--muted); font-variant-numeric: tabular-nums; border-top: 1px solid var(--track); margin: 6px auto 0; padding-top: 4px; min-width: 44px; }
  .dock { position: fixed; left: 0; right: 0; bottom: 0; max-width: var(--wide); margin: 0 auto; padding: 0 16px calc(16px + env(safe-area-inset-bottom)); }
</style>
