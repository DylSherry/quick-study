/** Lines of "id text", one per country. */
export const notes = (text: string): Record<string, string> => Object.fromEntries(text.split('\n').filter(Boolean).map((l) => [l.slice(0, 2), l.slice(3)]))
