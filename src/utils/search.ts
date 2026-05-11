import { Room, Building, SearchResult, BuildingsGeoJSON } from '@/types';
import { matchesQuery, compact } from './normalize';

/**
 * Searches rooms by name using multiple strategies:
 * 1. Compact match (e.g., "sala203" matches "Sala 203")
 * 2. Partial normalized match
 * Returns sorted results: exact compact matches first.
 */
export function searchRooms(rooms: Room[], query: string): Room[] {
  if (!query || query.trim().length === 0) return [];

  const compactQuery = compact(query);
  const results: Array<{ room: Room; score: number }> = [];

  for (const room of rooms) {
    const compactName = compact(room.nome);
    const compactId = compact(room.id);

    // Score: higher = better match
    let score = 0;

    if (compactName === compactQuery || compactId === compactQuery) {
      score = 100; // exact compact match
    } else if (compactName.startsWith(compactQuery) || compactId.startsWith(compactQuery)) {
      score = 80; // starts with query
    } else if (compactName.includes(compactQuery) || compactId.includes(compactQuery)) {
      score = 60; // compact contains query
    } else if (matchesQuery(room.nome, query)) {
      score = 40; // normalized partial match
    } else if (matchesQuery(room.id, query)) {
      score = 30;
    } else if (room.descricao && matchesQuery(room.descricao, query)) {
      score = 10; // description match
    }

    if (score > 0) {
      results.push({ room, score });
    }
  }

  // Sort by score descending
  return results
    .sort((a, b) => b.score - a.score)
    .map((r) => r.room);
}

/**
 * Resolves a room to its matching building feature.
 */
export function resolveBuilding(
  room: Room,
  geoJSON: BuildingsGeoJSON
): Building | null {
  return (
    geoJSON.features.find((f) => f.properties.id === room.predio_id) ?? null
  );
}

/**
 * Full search pipeline: query → rooms → buildings.
 * Returns the top matching result with its building.
 */
export function fullSearch(
  query: string,
  rooms: Room[],
  geoJSON: BuildingsGeoJSON
): SearchResult | null {
  const matchedRooms = searchRooms(rooms, query);
  if (matchedRooms.length === 0) return null;

  const topRoom = matchedRooms[0];
  const building = resolveBuilding(topRoom, geoJSON);
  if (!building) return null;

  return { room: topRoom, building };
}
