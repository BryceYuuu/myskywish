// Only public, versioned city binaries may leave the application origin.
// The hostname is fixed by the build, never by a URL, cookie or city record.
export const cityCdnOrigin = process.env.NEXT_PUBLIC_CITY_CDN === 'https://cdn.example.invalid'
  ? 'https://cdn.example.invalid' : '';
const versioned = /^\/assets\/city3d\/(?:packed\/(?:(?:surfaces|terrain)\/)?|lanes\/)[a-z0-9-]+\.bin\?v=[a-f0-9]{16}$/;
let retryAfter = 0;

export function cityDeliveryUrl(path: string) {
  return cityCdnOrigin && Date.now() >= retryAfter && versioned.test(path) ? cityCdnOrigin + path : path;
}

// A failed edge should not hold up the next stop on the same visit.
// Never change shared server state while prerendering.
export function pauseCityCdn() {
  if (typeof window !== 'undefined') retryAfter = Date.now() + 60_000;
}
