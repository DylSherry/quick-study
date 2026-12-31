/** Not progress, so it stays: how the app is set up, and what has already been shown. */
const KEEP = ['study.settings.v1', 'study.install.v1', 'study.welcome.v1', 'study.lessons.split', 'study.tips.v1']

/** What starting over takes away. Anything new counts as progress unless it is listed above. */
export const cleared = (keys: string[]) => keys.filter((k) => k.startsWith('study.') && !KEEP.includes(k))
