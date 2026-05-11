// Core data types for the campus navigation app

export interface BuildingProperties {
  id: string;
  nome: string;
  descricao?: string;
  foto?: string;
  foto_url?: string;
  image?: string;
  sem_nome?: boolean;
}

export interface Building {
  type: 'Feature';
  properties: BuildingProperties;
  geometry: GeoJSON.Geometry;
}

export interface BuildingsGeoJSON {
  type: 'FeatureCollection';
  features: Building[];
}

export interface Room {
  id: string;
  nome: string;
  predio_id: string;
  andar: string;
  descricao?: string;
  video?: string;
}

export interface SearchResult {
  room: Room;
  building: Building;
}

export interface GeolocationState {
  lat: number | null;
  lng: number | null;
  accuracy: number | null;
  error: string | null;
  loading: boolean;
}

export interface OrientationState {
  heading: number | null;
  supported: boolean;
}
