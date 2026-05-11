import { readFileSync, writeFileSync } from 'node:fs';

const inputPath = 'export.geojson';
const outputPath = 'public/data/buildings.geojson';

function slugify(value) {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
}

function osmNumericId(osmId) {
  return String(osmId ?? '').replace(/^(way|relation|node)\//, '');
}

function coordinates(feature) {
  const result = [];

  function walk(value) {
    if (typeof value?.[0] === 'number') {
      result.push(value);
      return;
    }

    value?.forEach(walk);
  }

  walk(feature.geometry?.coordinates);
  return result;
}

function centroid(feature) {
  const points = coordinates(feature);
  if (points.length === 0) return null;

  const totals = points.reduce(
    (acc, [lng, lat]) => ({ lat: acc.lat + lat, lng: acc.lng + lng }),
    { lat: 0, lng: 0 }
  );

  return {
    lat: totals.lat / points.length,
    lng: totals.lng / points.length,
  };
}

function buildingName(properties) {
  return (
    properties.name ||
    properties['name:pt'] ||
    properties.short_name ||
    properties['addr:housename'] ||
    ''
  );
}

function buildingDescription(properties) {
  const parts = [];

  if (properties.short_name && properties.short_name !== properties.name) {
    parts.push(properties.short_name);
  }

  if (properties.operator) {
    parts.push(properties.operator);
  }

  if (properties.building && properties.building !== 'yes') {
    parts.push(`building=${properties.building}`);
  }

  return parts.join(' - ');
}

function isInsideCampusSearchArea(feature) {
  const center = centroid(feature);
  if (!center) return false;

  return (
    center.lat >= -21.9908 &&
    center.lat <= -21.9762 &&
    center.lng >= -47.8868 &&
    center.lng <= -47.8791
  );
}

function isCampusBuilding(feature) {
  const properties = feature.properties ?? {};
  const name = buildingName(properties).toLowerCase();
  const operator = String(properties.operator ?? '').toLowerCase();
  const website = String(properties.website ?? '').toLowerCase();
  const building = String(properties.building ?? '').toLowerCase();
  const amenity = String(properties.amenity ?? '').toLowerCase();

  const excludedBuildings = new Set([
    'apartments',
    'residential',
    'retail',
  ]);

  const excludedAmenities = new Set([
    'bar',
    'bank',
    'clinic',
    'fast_food',
    'fuel',
    'police',
  ]);

  if (excludedBuildings.has(building) || excludedAmenities.has(amenity)) {
    return false;
  }

  if (building === 'university' || amenity === 'university') {
    return true;
  }

  if (!name && isInsideCampusSearchArea(feature) && ['yes', 'roof'].includes(building)) {
    return true;
  }

  if (operator.includes('centro de ') || operator.includes('ufscar')) {
    return true;
  }

  if (website.includes('ufscar.br')) {
    return true;
  }

  return [
    'anfiteatro',
    'aulas teoricas',
    'aulas teóricas',
    'biblioteca',
    'departamento',
    'divisao',
    'divisão',
    'edufscar',
    'laboratorio',
    'laboratório',
    'nucleo',
    'núcleo',
    'portaria',
    'prefeitura universitaria',
    'prefeitura universitária',
    'pro-reitoria',
    'pró-reitoria',
    'reitoria',
    'restaurante universitario',
    'restaurante universitário',
    'sintufscar',
    'teatro florestan',
    'unidade saude escola',
    'unidade saúde escola',
    'vestiarios',
    'vestiários',
  ].some((token) => name.includes(token));
}

const source = JSON.parse(readFileSync(inputPath, 'utf8'));
const usedIds = new Map();

const features = source.features
  .filter((feature) => {
    return (
      feature.type === 'Feature' &&
      feature.geometry &&
      ['Polygon', 'MultiPolygon'].includes(feature.geometry.type) &&
      isCampusBuilding(feature)
    );
  })
  .map((feature) => {
    const properties = feature.properties ?? {};
    const osmId = properties['@id'];
    const name = buildingName(properties) || `Prédio sem nome ${osmNumericId(osmId)}`;
    const baseId = slugify(properties.short_name || name) || `osm_${osmNumericId(properties['@id'])}`;
    const nextCount = (usedIds.get(baseId) ?? 0) + 1;
    usedIds.set(baseId, nextCount);

    const id = nextCount === 1 ? baseId : `${baseId}_${nextCount}`;

    return {
      type: 'Feature',
      properties: {
        id,
        nome: name,
        descricao: buildingDescription(properties),
        sem_nome: !buildingName(properties),
        osm_id: osmId,
        short_name: properties.short_name,
      },
      geometry: feature.geometry,
    };
  })
  .sort((a, b) => a.properties.nome.localeCompare(b.properties.nome, 'pt-BR'));

const output = {
  type: 'FeatureCollection',
  features,
};

writeFileSync(outputPath, `${JSON.stringify(output, null, 2)}\n`, 'utf8');

console.log(`Converted ${features.length} named buildings to ${outputPath}`);
