const BY_ZONE: Record<string, string> = { Africa: 'Africa', Europe: 'Europe', America: 'Americas', Asia: 'Asia', Australia: 'Oceania', Pacific: 'Oceania' }
/** A guess at the continent someone knows best, from their time zone. */
export const homeRegion = (zone: string) => BY_ZONE[zone.split('/')[0]] ?? 'Africa'
