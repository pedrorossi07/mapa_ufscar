import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const inputPath = process.argv[2];
const outputPath = process.argv[3] ?? 'public/data/buildings.geojson';

if (!inputPath) {
  console.error('Usage: node scripts/merge-generated-buildings.mjs <input.geojson> [output.geojson]');
  process.exit(1);
}

function slugify(value) {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
}

function samePoint(a, b) {
  return Array.isArray(a) && Array.isArray(b) && a[0] === b[0] && a[1] === b[1];
}

function closeRing(points) {
  if (!Array.isArray(points) || points.length < 3) return null;

  const ring = points.map((point) => [point[0], point[1]]);
  if (!samePoint(ring[0], ring[ring.length - 1])) {
    ring.push([...ring[0]]);
  }

  return ring;
}

function normalizeGeometry(geometry) {
  if (!geometry) return null;

  if (geometry.type === 'Polygon') {
    const rings = geometry.coordinates.map(closeRing).filter(Boolean);
    return rings.length > 0 ? { type: 'Polygon', coordinates: rings } : null;
  }

  if (geometry.type === 'MultiPolygon') {
    const polygons = geometry.coordinates
      .map((polygon) => polygon.map(closeRing).filter(Boolean))
      .filter((polygon) => polygon.length > 0);
    return polygons.length > 0 ? { type: 'MultiPolygon', coordinates: polygons } : null;
  }

  if (geometry.type === 'LineString') {
    const ring = closeRing(geometry.coordinates);
    return ring ? { type: 'Polygon', coordinates: [ring] } : null;
  }

  return null;
}

function featureName(feature, fallbackIndex) {
  return feature.properties?.nome || feature.properties?.name || `Predio sem nome ${fallbackIndex + 1}`;
}

function makeId(name, fallbackIndex, usedIds) {
  const baseId = slugify(name) || `predio_sem_nome_${fallbackIndex + 1}`;
  let id = baseId;
  let suffix = 2;

  while (usedIds.has(id)) {
    id = `${baseId}_${suffix}`;
    suffix += 1;
  }

  usedIds.add(id);
  return id;
}

const existing = JSON.parse(readFileSync(resolve(outputPath), 'utf8'));
const generated = JSON.parse(readFileSync(resolve(inputPath), 'utf8'));
const usedIds = new Set(existing.features.map((feature) => feature.properties?.id).filter(Boolean));
const usedNames = new Set(
  existing.features
    .map((feature) => slugify(feature.properties?.nome ?? ''))
    .filter(Boolean)
);

const imported = generated.features.flatMap((feature, index) => {
  if (feature.type !== 'Feature') return [];

  const geometry = normalizeGeometry(feature.geometry);
  if (!geometry) return [];

  const name = featureName(feature, index);
  const nameKey = slugify(name);
  if (nameKey && usedNames.has(nameKey)) return [];

  if (nameKey) usedNames.add(nameKey);

  return {
    type: 'Feature',
    properties: {
      id: makeId(name, index, usedIds),
      nome: name,
      descricao: '',
      sem_nome: !feature.properties?.nome && !feature.properties?.name,
      origem: 'geojson_importado',
      import_id: feature.id,
    },
    geometry,
  };
});

const output = {
  type: 'FeatureCollection',
  features: [...existing.features, ...imported].sort((a, b) =>
    a.properties.nome.localeCompare(b.properties.nome, 'pt-BR')
  ),
};

writeFileSync(resolve(outputPath), `${JSON.stringify(output, null, 2)}\n`, 'utf8');

console.log(`Imported ${imported.length} buildings into ${outputPath}`);
