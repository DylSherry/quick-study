<script lang="ts">
  let { value, soon = 0, size = 48, width = 6, color, track, text = '', tick = false, font = 17 }: { value: number; soon?: number; size?: number; width?: number; color: string; track: string; text?: string; tick?: boolean; font?: number } = $props()
  const r = $derived((size - width) / 2), c = $derived(2 * Math.PI * r)
</script>

<svg width={size} height={size} viewBox="0 0 {size} {size}" fill="none" stroke-width={width} stroke-linecap="round" aria-hidden="true">
  <circle cx={size / 2} cy={size / 2} {r} stroke={track} />
  {#if soon > value}<circle class="arc" cx={size / 2} cy={size / 2} {r} stroke={color} opacity=".38" stroke-dasharray="{Math.min(1, soon) * c} {c * 2}" transform="rotate(-90 {size / 2} {size / 2})" />{/if}
  {#if value > 0}<circle class="arc" cx={size / 2} cy={size / 2} {r} stroke={color} stroke-dasharray="{Math.min(1, value) * c} {c * 2}" transform="rotate(-90 {size / 2} {size / 2})" />{/if}
  {#if tick}<path d="M{size * 0.33} {size * 0.52}l{size * 0.12} {size * 0.12} {size * 0.22}-{size * 0.25}" stroke={color} stroke-width="4" stroke-linejoin="round" />{/if}
  <text x={size / 2} y={size / 2} dy=".36em" text-anchor="middle" font-size={font} font-weight="700" fill="currentColor" stroke="none">{text}</text>
</svg>

<style>
  svg { display: block; flex: none; font-variant-numeric: tabular-nums; }
  .arc { transition: stroke-dasharray .6s cubic-bezier(.2, .8, .2, 1); }
</style>
