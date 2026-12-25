export type Platform = 'ios-safari-26' | 'ios-safari' | 'ios-other' | 'ios-inapp' | 'android-chrome' | 'android-samsung' | 'android-firefox' | 'android-inapp' | 'desktop'

/** Which "add to home screen" steps this phone and browser need. */
export function platform(ua: string, touchPoints: number): Platform {
  const ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && touchPoints > 1)
  const inApp = /Instagram|FBAN|FBAV|FB_IAB|Messenger|Snapchat|TikTok|musical_ly|BytedanceWebview|LinkedInApp|Line\//i.test(ua)
  if (ios) {
    if (inApp || !/Safari\//.test(ua)) return 'ios-inapp'
    if (/CriOS|FxiOS|EdgiOS|OPiOS|OPT\/|DuckDuckGo|Brave/.test(ua)) return 'ios-other'
    // Safari no longer tells the truth about the iOS version, but does about its own.
    return Number(/Version\/(\d+)/.exec(ua)?.[1] ?? 0) >= 26 ? 'ios-safari-26' : 'ios-safari'
  }
  if (!/Android/.test(ua)) return 'desktop'
  if (inApp || /; wv\)/.test(ua)) return 'android-inapp'
  if (/SamsungBrowser/.test(ua)) return 'android-samsung'
  return /Firefox/.test(ua) ? 'android-firefox' : 'android-chrome'
}
