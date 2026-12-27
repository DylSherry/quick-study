<script lang="ts">
  import { ink } from '../globe/palette'
  import type { RGB } from '../globe/engine'
  /** An element's square. Leave the colour out while it's a question: the family would be a clue. */
  let { symbol, number = 0, colour = null, size = 60 }: { symbol: string; number?: number; colour?: RGB | null; size?: number } = $props()
</script>

<span class="tile" style="--s:{size}px;{colour ? `background:rgb(${colour.join(' ')});color:${ink(colour)}` : ''}">{#if number}<small>{number}</small>{/if}{symbol}</span>

<style>
  .tile { position: relative; flex: none; display: grid; place-items: center; width: var(--s); height: var(--s); border-radius: calc(var(--s) * .2); background: var(--soft); color: var(--text); font-size: calc(var(--s) * .46); font-weight: 700; letter-spacing: -.02em; line-height: 1; transition: background .2s, color .2s; }
  small { position: absolute; top: 9%; left: 11%; margin: 0; font-size: max(10px, calc(var(--s) * .14)); font-weight: 600; opacity: .85; letter-spacing: 0; }
</style>
