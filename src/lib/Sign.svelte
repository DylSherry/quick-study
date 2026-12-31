<!-- Right or wrong as a shape, for anyone who can't tell the green from the red. -->
<script lang="ts">
  let { ok }: { ok: boolean } = $props()
</script>

<svg class={{ ok }} viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><circle cx="12" cy="12" r="11" /><path d={ok ? 'M7 12.500l3.500 3.500L17 8.800' : 'M8 8l8 8M16 8l-8 8'} /></svg>

<style>
  svg { position: absolute; right: -5px; top: -7px; animation: sign .2s cubic-bezier(.2, 1.6, .4, 1); }
  circle { fill: var(--bad); }
  .ok circle { fill: var(--good); }
  path { fill: none; stroke: #fff; stroke-width: 2.800; stroke-linecap: round; stroke-linejoin: round; }
  .ok path { stroke: var(--on-good); }
  @keyframes sign { from { transform: scale(.4); } }
</style>
