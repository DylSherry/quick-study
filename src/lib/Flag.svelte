<script lang="ts">
  import { asset } from './asset'
  let { src, alt = '', class: cls = '' }: { src: string; alt?: string; class?: string } = $props()
  let tries = $state(0)
  // Patchy signal: try again a few times instead of leaving a gap.
  const failed = () => { if (tries < 4) setTimeout(() => tries++, 400 * 2 ** tries) }
</script>

<img class={['flag', cls]} src={asset(src) + (tries ? `?r=${tries}` : '')} {alt} onerror={failed} draggable="false" />

<style>
  .flag { aspect-ratio: 4 / 3; object-fit: cover; background: var(--soft); box-shadow: 0 0 0 1px rgb(20 30 50 / .1); border-radius: 9px; flex: none; }
</style>
