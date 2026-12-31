// How soon to teach a place: 1 the ones most people have heard of, 3 the least known, 2 everything else.
const W1 = `eg za ng ke ma et gh dz tn mg tz zw so cd sd ug
gb fr de it es pt nl be ch at ie se no fi dk gr pl ru ua is hu cz ro hr
cn jp in kr kp id th vn ph pk bd sa ir iq il tr af ae sg my np qa sy
us ca mx br ar cl co pe cu jm ve ec uy cr pa ht
au nz fj pg`
const W3 = `st km gq gw cv dj ls sz bi gm cf tg bj ls sc mu
li sm ad md mc va xk me
bn tl bt kg tj bh mv om
kn ag dm lc vc gd bz gy sr bb
nr tv ki mh fm pw to sb vu`
const S1 = 'california texas florida new-york alaska hawaii washington nevada arizona colorado illinois michigan massachusetts georgia louisiana ohio pennsylvania utah'
const S3 = 'delaware rhode-island vermont new-hampshire connecticut north-dakota south-dakota nebraska iowa idaho west-virginia arkansas wyoming maryland'
const ids = (s: string, pre = '') => s.split(/\s+/).map((x) => pre + x)
const FAME = new Map<string, number>([...ids(W3).map((i) => [i, 3] as const), ...ids(S3, 'us-').map((i) => [i, 3] as const), ...ids(W1).map((i) => [i, 1] as const), ...ids(S1, 'us-').map((i) => [i, 1] as const)])
export const fame = (id: string) => FAME.get(id) ?? 2
export const famous = [...FAME.keys()]
