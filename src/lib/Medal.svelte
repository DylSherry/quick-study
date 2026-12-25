<script lang="ts">
  import type { Level } from '../core/knowledge'
  let { level, size = 24 }: { level: Level; size?: number } = $props()
  const C = { 1: ['#c27a44', '#8f5327', '#f3cfae'], 2: ['#a9b6c6', '#74839a', '#f2f6fa'], 3: ['#f2b01e', '#b97b06', '#fff0bf'] } as const
  const c = $derived(C[(level || 1) as 1 | 2 | 3])
</script>

<svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
  <circle cx="12" cy="12" r="11" fill={c[1]} /><circle cx="12" cy="12" r="8.6" fill={c[0]} />
  <path fill={c[2]} d="M12 6.400l1.650 3.500 3.850.500-2.800 2.650.700 3.800L12 15l-3.400 1.850.700-3.800-2.800-2.650 3.850-.500z" />
</svg>

<style>svg { flex: none; display: block; }</style>
