import type { Idea } from './types';
import { wishesInCity, type MapPlace } from './map-geography';

/** Region membership must come from a resolved city/region ID, never a bounding box. */
export function wishesInPlace(place: MapPlace, ideas: Idea[], cities: MapPlace[] = []): Idea[] {
  if (place.level === 'city') return wishesInCity(place, ideas);
  const members = new Set(cities.filter(city => city.country === place.country && city.regionId === place.id && city.locationId).map(city => city.locationId));
  const matches = ideas.filter(idea => {
    const location = idea.location;
    if (!location || location.country !== place.country) return false;
    if (place.level === 'country') return true;
    return location.level === 'city' ? members.has(location.id) : location.level === 'region' && location.id === place.id;
  });
  return [...new Map(matches.map(idea => [idea.id, idea])).values()];
}
