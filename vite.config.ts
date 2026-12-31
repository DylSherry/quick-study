import { svelte } from '@sveltejs/vite-plugin-svelte'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { defineConfig, type Plugin } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'
import pkg from './package.json' with { type: 'json' }

/** Builds every topic's questions into the app, so there is nothing to load and nothing to go missing offline. */
function topics(): Plugin {
  const id = '\0virtual:topics', dir = 'public/topics', json = (f: string) => JSON.parse(readFileSync(f, 'utf8'))
  return {
    name: 'topics',
    resolveId: (x) => (x === 'virtual:topics' ? id : undefined),
    load(x) {
      if (x !== id) return
      const all = readdirSync(dir).filter((t) => existsSync(`${dir}/${t}/manifest.json`)).map((t) => { const manifest = json(`${dir}/${t}/manifest.json`); return [t, { manifest, items: json(`${dir}/${t}/${manifest.itemsFile}`) }] })
      // A string to parse starts faster than the same thing written as code.
      return `export default JSON.parse(${JSON.stringify(JSON.stringify(Object.fromEntries(all)))})`
    },
  }
}

/** All the flags in one file, so a phone can save them in one go. */
function flagPack(): Plugin {
  return {
    name: 'flag-pack',
    apply: 'build',
    generateBundle() {
      const flags = (readdirSync('public/flags', { recursive: true }) as string[]).filter((f) => f.endsWith('.svg')).map((f) => [`flags/${f.replaceAll('\\', '/')}`, readFileSync(`public/flags/${f}`, 'utf8')])
      this.emitFile({ type: 'asset', fileName: 'flags/all.json', source: JSON.stringify(Object.fromEntries(flags)) })
    },
  }
}

/** Ask for the everyday lettering straight away, instead of after the styles have been read. */
function fontsFirst(base: string): Plugin {
  return {
    name: 'fonts-first',
    apply: 'build',
    transformIndexHtml: { order: 'post', handler: (_, { bundle }) => Object.keys(bundle ?? {}).filter((f) => /inter-latin-(400|600|700)-normal.*\.woff2$/.test(f)).map((f) => ({ tag: 'link', attrs: { rel: 'preload', as: 'font', type: 'font/woff2', href: base + f, crossorigin: '' }, injectTo: 'head' })) },
  }
}

export default defineConfig({
  base: process.env.BASE_PATH ?? '/',
  // Shown at the bottom of Settings.
  define: { __VERSION__: JSON.stringify(pkg.version), __BUILT__: JSON.stringify(new Date().toISOString()) },
  plugins: [
    svelte(),
    topics(),
    flagPack(),
    fontsFirst(process.env.BASE_PATH ?? '/'),
    VitePWA({
      registerType: 'autoUpdate',
      strategies: 'injectManifest',
      srcDir: 'src',
      filename: 'sw.js',
      manifest: {
        name: 'Quick Study',
        short_name: 'Quick Study',
        description: 'Learn countries, flags, capitals, US states and the periodic table.',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#0d1117',
        theme_color: '#0d1117',
        icons: [
          { src: 'icons/globe-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/globe-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icons/globe-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      injectManifest: {
        globPatterns: ['**/*.{js,css,html,svg,webp,png,bin,woff2}'],
        maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
      },
    }),
  ],
  resolve: process.env.VITEST ? { conditions: ['browser'] } : undefined,
  test: { environment: 'jsdom', include: ['tests/**/*.test.ts'] },
})
