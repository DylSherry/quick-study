<script lang="ts">
  import { guide, where, closeGuide, promptInstall, LINK } from '../lib/install.svelte'
  import { asset } from '../lib/asset'

  type Step = { icon?: 'dots' | 'dotsv' | 'share' | 'add' | 'menu'; text: string; bold?: string; after?: string }
  const ADD: Step = { icon: 'add', text: 'Scroll down and tap', bold: 'Add to Home Screen' }
  const DONE: Step = { text: 'Tap', bold: 'Add' }
  const ios = where.startsWith('ios')
  const steps: Step[] = {
    'ios-safari-26': [{ icon: 'dots', text: 'Tap the', bold: 'three dots', after: 'next to the address bar' }, { icon: 'share', text: 'Tap', bold: 'Share' }, ADD, { text: 'Leave', bold: 'Open as Web App', after: 'on, then tap Add' }],
    'ios-safari': [{ icon: 'share', text: 'Tap', bold: 'Share', after: 'in the toolbar' }, ADD, DONE],
    'ios-other': [{ icon: 'share', text: 'Tap', bold: 'Share', after: 'in the address bar or menu' }, ADD, DONE],
    'ios-inapp': [{ icon: 'dots', text: 'Open the menu and choose', bold: 'Open in Safari', after: 'or your browser' }, { text: 'These steps will be waiting there' }],
    'android-chrome': [{ icon: 'dotsv', text: 'Tap the', bold: 'three dots', after: 'at the top right' }, { icon: 'add', text: 'Tap', bold: 'Add to Home screen' }, { text: 'Tap', bold: 'Install' }],
    'android-samsung': [{ icon: 'menu', text: 'Tap the', bold: 'menu', after: 'at the bottom right' }, { icon: 'add', text: 'Tap', bold: 'Add page to' }, { text: 'Choose', bold: 'Home screen' }],
    'android-firefox': [{ icon: 'dotsv', text: 'Tap the', bold: 'three dots', after: 'next to the address bar' }, { icon: 'add', text: 'Tap', bold: 'Add app to Home screen' }, DONE],
    'android-inapp': [{ icon: 'dotsv', text: 'Open the menu and choose', bold: 'Open in browser' }, { text: 'These steps will be waiting there' }],
    desktop: [{ text: 'Open this link on your phone:', bold: LINK.replace('https://', '') }],
  }[where] as Step[]
  const note = where === 'android-chrome' ? 'Don\'t see it? You may be inside another app like WhatsApp. Tap the three dots, then Open in Chrome.'
    : ios && where !== 'ios-inapp' ? 'Do this before you play. On iPhone, the app and the browser keep separate progress.' : ''
  const D = { share: 'M12 15V3.500M8 7l4-3.800L16 7M7 11H5.500v9.500h13V11H17', add: 'M4 7.500A3.500 3.500 0 0 1 7.500 4h9A3.500 3.500 0 0 1 20 7.500v9a3.500 3.500 0 0 1-3.500 3.500h-9A3.500 3.500 0 0 1 4 16.500zM12 8.500v7M8.500 12h7', menu: 'M4 7h16M4 12h16M4 17h16', dots: 'M5 12h.01M12 12h.01M19 12h.01', dotsv: 'M12 5v.01M12 12v.01M12 19v.01' }
</script>

<div class="wrap" role="dialog" aria-modal="true" aria-label="Add Quick Study to your phone">
  <div class="in">
    <div class="hero"><img src={asset('/icons/globe-192.png')} alt="" width="92" height="92" /><h1>Quick Study</h1><p class="muted">Countries, flags, US states and elements</p></div>
    {#if guide.added}
      <div class="card done"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.500l4.500 4.500L19 7.500" /></svg><b>Added</b><p class="muted">Close this and open Quick Study from your home screen.</p></div>
    {:else if guide.canPrompt}
      <p class="lead">Put it on your home screen. It opens full screen and works offline.</p>
    {:else}
      <div class="card">
        <h2>{where === 'desktop' ? 'Made for your phone' : 'Add it to your home screen'}</h2>
        <ol>
          {#each steps as s, i}
            <li><span class="n">{i + 1}</span><span class="tx">{s.text}{#if s.bold}&nbsp;<b>{s.bold}</b>{/if}{#if s.after}&nbsp;{s.after}{/if}</span>
              {#if s.icon}<span class="pic"><svg class={['ic', { dots: s.icon.startsWith('dots') }]} viewBox="0 0 24 24" aria-hidden="true"><path d={D[s.icon]} /></svg></span>{/if}</li>
          {/each}
        </ol>
      </div>
      {#if note}<p class="muted note">{note}</p>{/if}
    {/if}
    <div class="acts">
      {#if guide.canPrompt && !guide.added}<button class="big primary" onclick={promptInstall}>Add to my phone</button>{/if}
      <button class={['big', { plain: true }]} onclick={closeGuide}>{guide.added ? 'Close' : 'Just play here'}</button>
    </div>
  </div>
</div>

<style>
  .wrap { position: fixed; inset: 0; z-index: 10; background: var(--bg); overflow-y: auto; }
  .in { max-width: var(--wide); min-height: 100%; margin: 0 auto; padding: calc(28px + env(safe-area-inset-top)) 20px calc(20px + env(safe-area-inset-bottom)); display: flex; flex-direction: column; gap: 20px; }
  .hero { text-align: center; margin: auto 0 4px; }
  .hero img { border-radius: 24px; box-shadow: var(--shadow-lg); display: block; margin: 0 auto 16px; }
  h1 { font-size: 1.875rem; letter-spacing: -.03em; }
  .hero p { font-size: 1.0625rem; margin-top: 4px; }
  h2 { font-size: 1.125rem; }
  .card { padding: 18px; }
  ol { list-style: none; margin: 14px 0 0; padding: 0; display: flex; flex-direction: column; gap: 14px; }
  li { display: flex; align-items: center; gap: 12px; min-height: 44px; }
  .n { flex: none; width: 30px; height: 30px; border-radius: 50%; background: var(--accent); color: var(--on-accent); font-weight: 700; font-size: 0.9375rem; display: grid; place-items: center; }
  .tx { flex: 1; font-size: 1.0625rem; line-height: 1.35; overflow-wrap: anywhere; }
  .pic { flex: none; width: 44px; height: 44px; border-radius: 13px; background: var(--soft); display: grid; place-items: center; }
  .dots { stroke-width: 3.6; }
  .note { font-size: 0.9375rem; line-height: 1.4; text-align: center; padding: 0 6px; }
  .lead { text-align: center; font-size: 1.125rem; line-height: 1.4; }
  .done { text-align: center; font-size: 1.125rem; }
  .done .ic { width: 44px; height: 44px; margin: 0 auto 6px; color: var(--good); }
  .done p { font-size: 1rem; margin-top: 4px; line-height: 1.4; }
  .acts { margin-top: auto; display: flex; flex-direction: column; gap: 10px; }
  .plain { background: none; box-shadow: none; color: var(--muted); height: 52px; font-size: 1.0625rem; }
</style>
