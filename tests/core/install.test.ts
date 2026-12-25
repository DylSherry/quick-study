import { test, expect } from 'vitest'
import { platform } from '../../src/core/install'
const A = 'Mozilla/5.0 (Linux; Android 15; SM-S921B) AppleWebKit/537.36 (KHTML, like Gecko)', I = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko)'
test.each([
  ['iPhone Safari 26', `${I} Version/26.1 Mobile/15E148 Safari/604.1`, 'ios-safari-26'],
  ['iPhone Safari 18', `${I} Version/18.6 Mobile/15E148 Safari/604.1`, 'ios-safari'],
  ['iPhone Chrome', `${I} CriOS/143.0.0.0 Mobile/15E148 Safari/604.1`, 'ios-other'],
  ['iPhone Firefox', `${I} FxiOS/145.0 Mobile/15E148 Safari/605.1.15`, 'ios-other'],
  ['Instagram on iPhone', `${I} Mobile/15E148 Instagram 400.0.0`, 'ios-inapp'],
  ['Android Chrome', `${A} Chrome/143.0.0.0 Mobile Safari/537.36`, 'android-chrome'],
  ['Samsung Internet', `${A} SamsungBrowser/29.0 Chrome/136.0.0.0 Mobile Safari/537.36`, 'android-samsung'],
  ['Android Firefox', 'Mozilla/5.0 (Android 15; Mobile; rv:146.0) Gecko/146.0 Firefox/146.0', 'android-firefox'],
  ['Facebook on Android', `${A} Version/4.0 Chrome/143.0.0.0 Mobile Safari/537.36 [FBAN/EMA;FBAV/500]`, 'android-inapp'],
  ['Android web view', 'Mozilla/5.0 (Linux; Android 15; SM-S921B; wv) AppleWebKit/537.36 Version/4.0 Chrome/143.0.0.0 Mobile Safari/537.36', 'android-inapp'],
  ['Windows', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/143.0.0.0 Safari/537.36', 'desktop'],
])('%s', (_, ua, want) => expect(platform(ua, 5)).toBe(want))
test('an iPad pretending to be a Mac is still an iPad', () => {
  const mac = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Safari/605.1.15'
  expect(platform(mac, 5)).toBe('ios-safari-26')
  expect(platform(mac, 0)).toBe('desktop')
})
