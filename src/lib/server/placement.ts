import { BlockList, isIP } from 'node:net';
import { LOCATIONS } from '../locations';
import type { PlacementResult, Place } from '../types';

const reserved = new BlockList();
for (const [network, prefix] of [
  ['0.0.0.0', 8], ['10.0.0.0', 8], ['100.64.0.0', 10], ['127.0.0.0', 8],
  ['169.254.0.0', 16], ['172.16.0.0', 12], ['192.0.0.0', 24], ['192.0.2.0', 24],
  ['192.168.0.0', 16], ['198.18.0.0', 15], ['198.51.100.0', 24], ['203.0.113.0', 24],
  ['224.0.0.0', 4], ['240.0.0.0', 4],
] as const) reserved.addSubnet(network, prefix, 'ipv4');
reserved.addSubnet('2001:db8::', 32, 'ipv6');
const publicV6 = new BlockList(); publicV6.addSubnet('2000::', 3, 'ipv6');
export function isPublicNetworkAddress(address: string): boolean {
  const version = isIP(address);
  if (!version || address.includes('%')) return false;
  if (version === 4) return !reserved.check(address, 'ipv4');
  // Accept mapped IPv4 only if the embedded address is itself routable.
  if (/^::ffff:/i.test(address)) {
    const tail = address.slice(7);
    if (isIP(tail) === 4) return isPublicNetworkAddress(tail);
    const parts = tail.split(':');
    if (parts.length === 2 && parts.every(p => /^[0-9a-f]{1,4}$/i.test(p))) {
      const high = parseInt(parts[0], 16), low = parseInt(parts[1], 16);
      return isPublicNetworkAddress(`${high >> 8}.${high & 255}.${low >> 8}.${low & 255}`);
    }
    return false;
  }
  return publicV6.check(address, 'ipv6') && !reserved.check(address, 'ipv6');
}
function unavailable(): PlacementResult {
  return { location: null, source: 'unavailable', message: '暂时无法识别网络出口地区，仍可发布；这盏灯不会被放到虚构地点。' };
}
function kilometers(lat: number, lng: number, place: Place) {
  const rad = Math.PI / 180;
  const a = Math.sin((place.lat - lat) * rad / 2) ** 2 + Math.cos(lat * rad) * Math.cos(place.lat * rad) * Math.sin((place.lng - lng) * rad / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.sqrt(Math.min(1, Math.max(0, a))));
}
/** Trust is established by server deployment configuration, never by an incoming "provider" header. */
export function resolvePlacement(request?: Request, env: Record<string, string | undefined> = process.env): PlacementResult {
  if (!request || env.GEOIP_PROVIDER !== 'vercel' || env.VERCEL !== '1' || !['production', 'preview'].includes(env.VERCEL_ENV || '')) return unavailable();
  const hostname = new URL(request.url).hostname.replace(/^\[|\]$/g, '');
  if (hostname === 'localhost' || hostname.endsWith('.localhost') || isIP(hostname) && !isPublicNetworkAddress(hostname)) return unavailable();
  // Vercel creates/overwrites this header at its edge. Never fall back to arbitrary X-Forwarded-For.
  // https://vercel.com/docs/headers/request-headers#x-vercel-forwarded-for
  const networkAddress = request.headers.get('x-vercel-forwarded-for')?.trim();
  if (!networkAddress || !isPublicNetworkAddress(networkAddress)) return unavailable();
  const countryCode = request.headers.get('x-vercel-ip-country')?.trim().toUpperCase();
  if (!countryCode || !/^[A-Z]{2}$/.test(countryCode)) return unavailable();
  const country = LOCATIONS.find(p => p.level === 'country' && p.country === countryCode);
  if (!country) return unavailable();
  let location = country;
  const latitude = request.headers.get('x-vercel-ip-latitude');
  const longitude = request.headers.get('x-vercel-ip-longitude');
  if (latitude?.trim() && longitude?.trim()) {
    const lat = Number(latitude), lng = Number(longitude);
    if (Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180) {
      const nearest = LOCATIONS.filter(p => p.level === 'city' && p.country === countryCode)
        .map(place => ({ place, distance: kilometers(lat, lng, place) })).sort((a, b) => a.distance - b.distance)[0];
      if (nearest && nearest.distance <= 40) location = nearest.place;
    }
  }
  // Only our maintained representative point is returned. Neither IP nor edge coordinates are retained.
  return { location, source: 'ip', message: '地区根据网络出口 IP 自动归属，仅为区域示意；可能受代理或 VPN 影响，不代表你的实际位置。' };
}
