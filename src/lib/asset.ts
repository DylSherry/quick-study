/** Data files store root-relative paths ("/flags/fr.svg"); prefix with the app's base URL. */
export const asset = (p: string) => import.meta.env.BASE_URL + p.replace(/^\//, '')
