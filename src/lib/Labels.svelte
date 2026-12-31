<script lang="ts">
  // Names on the globe during lessons. They ride along as it moves, and settle where they don't cover each other.
  import { globe, labels, atlas, type Label } from './stage.svelte'
  import { Table } from '../globe/table'
  type Box = { x: number; y: number; w: number; h: number }
  let els: Record<string, HTMLElement> = $state({})
  const RANK = { ask: 0, main: 1, near: 2 }

  $effect(() => {
    if (!globe || globe instanceof Table) return
    const g = globe, { places, indexOf } = atlas(), wide = (l: Label) => places[indexOf.get(l.id)!].wide ?? 0
    // The one asked first, then the group, smallest first, since those have the fewest places to go.
    const list = [...labels.list].sort((a, b) => RANK[a.kind] - RANK[b.kind] || wide(a) - wide(b))
    const size = new Map(list.map((l) => { const e = els[l.id]; return [l.id, { w: e?.offsetWidth ?? 0, h: e?.offsetHeight ?? 0 }] }))
    /** Which way each one sits from its place, or null while there's no room for it. */
    let side = new Map<string, [number, number] | null>(), zoom = 0, still: ReturnType<typeof setTimeout> | undefined
    const at = (l: Label) => { const p = places[indexOf.get(l.id)!]; return { ...g.project(...p.center!), wide: (p.wide ?? 0) } }
    const settle = () => {
      const used: Box[] = []
      side = new Map()
      // A name lying over a different place would teach the wrong thing.
      const marks = list.filter((l) => l.kind !== 'near').map((l) => ({ id: l.id, ...at(l) }))
      for (const l of list) {
        const p = at(l), { w, h } = size.get(l.id)!, r = Math.max(7, h / 2 + 5)
        // Big places wear their name; small ones have it beside them.
        const roomy = g.sizeOf(indexOf.get(l.id)!) > w * 0.75
        const spots: [number, number][] = l.kind === 'ask' ? [g.sizeOf(indexOf.get(l.id)!) > 20 ? [0, 0] : [0, -19]] : [...(roomy ? [[0, 0] as [number, number]] : []), [0, r + h / 2 - 4], [0, -(r + h / 2 - 4)], [w / 2 + r, 0], [-(w / 2 + r), 0], [w / 2 + 4, r + 4], [-(w / 2 + 4), r + 4], [w / 2 + 4, -(r + 4)], [-(w / 2 + 4), -(r + 4)],
          // Crowded: step further out, all the way round.
          ...[16, 30, 46].flatMap((o) => Array.from({ length: 12 }, (_, k): [number, number] => { const t = (k * Math.PI) / 6; return [Math.sin(t) * (w / 2 + o), Math.cos(t) * (h / 2 + o)] }))]
        const clash = ([dx, dy]: [number, number]) => { const b = { x: p.x + dx - w / 2, y: p.y + dy - h / 2, w, h }; return marks.some((m) => m.id !== l.id && m.x > b.x - 3 && m.x < b.x + w + 3 && m.y > b.y - 3 && m.y < b.y + h + 3) || b.x < 2 || b.x + w > innerWidth - 2 || used.some((u) => b.x < u.x + u.w + 2 && u.x < b.x + b.w + 2 && b.y < u.y + u.h - 1 && u.y < b.y + b.h - 1) }
        const pick = p.front > 0.12 ? (spots.find((s) => !clash(s)) ?? (l.kind === 'near' ? null : spots[0])) : null
        side.set(l.id, pick)
        if (pick) used.push({ x: p.x + pick[0] - w / 2, y: p.y + pick[1] - h / 2, w, h })
      }
    }
    const follow = () => {
      for (const l of list) {
        const e = els[l.id], s = side.get(l.id), p = at(l)
        if (!e) continue
        e.style.opacity = s && p.front > 0.05 ? '1' : '0'
        if (s) e.style.transform = `translate(${Math.round((p.x + s[0]) * 2) / 2}px,${Math.round((p.y + s[1]) * 2) / 2}px) translate(-50%,-50%)`
      }
      // Work out the best spots again whenever it comes to rest at a new distance.
      clearTimeout(still); still = setTimeout(() => { if (Math.abs(g.zoom - zoom) > 0.02) { zoom = g.zoom; settle(); follow() } }, 60)
    }
    settle(); zoom = 0; follow()
    g.onDraw = follow
    return () => { clearTimeout(still); if (g.onDraw === follow) g.onDraw = null }
  })
</script>

<div class="labels" aria-hidden="true">{#each labels.list as l (l.id)}<span class={l.kind} data-id={l.id} bind:this={els[l.id]}>{l.text}</span>{/each}</div>

<style>
  .labels { position: fixed; inset: 0; pointer-events: none; overflow: hidden; }
  span { position: absolute; left: 0; top: 0; opacity: 0; transition: opacity .18s; width: max-content; max-width: 122px; text-align: center; text-wrap: balance; line-height: 1.1; font-size: 0.875rem; font-weight: 700; color: var(--text); --o: var(--bg); text-shadow: 0 0 2px var(--o), 1px 0 1px var(--o), -1px 0 1px var(--o), 0 1px 1px var(--o), 0 -1px 1px var(--o), 1px 1px 1px var(--o), -1px -1px 1px var(--o), 0 0 5px var(--o); }
  .near { font-size: 0.8125rem; font-weight: 600; color: var(--muted); }
  .ask { font-size: 1.375rem; font-weight: 800; color: var(--accent); }
</style>
