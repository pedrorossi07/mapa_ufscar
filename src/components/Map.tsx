'use client';

import { useEffect, useRef } from 'react';
import type { Map as LeafletMap, GeoJSON as LeafletGeoJSON, LayerGroup } from 'leaflet';
import { BuildingsGeoJSON, Building, GeolocationState } from '@/types';

// IMPORTANTE: O CSS é essencial para o Leaflet não quebrar visualmente

import 'leaflet/dist/leaflet.css';

interface MapProps {
  geojson: BuildingsGeoJSON;
  selectedBuilding: Building | null;
  onBuildingClick: (building: Building) => void;
  geolocation: GeolocationState;
  orientationHeading: number | null;
  qrBuildingId: string | null;
}

const STYLES = {
  default: { fillColor: '#3b82f6', fillOpacity: 0.15, color: '#2563eb', weight: 1.5, opacity: 0.5 },
  hover: { fillColor: '#2563eb', fillOpacity: 0.3, color: '#1d4ed8', weight: 2, opacity: 0.8 },
  selected: { fillColor: '#1d4ed8', fillOpacity: 0.45, color: '#1e40af', weight: 2.5, opacity: 1 },
  qr: { fillColor: '#16a34a', fillOpacity: 0.35, color: '#15803d', weight: 2.5, opacity: 1 },
} as const;

const CAMPUS_CENTER: [number, number] = [-21.9840, -47.8965];
const DEFAULT_ZOOM = 17;
const EARTH_RADIUS_METERS = 6371000;

function escapeHtml(value: string) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function getBuildingPhoto(building: Building) {
  return (
    building.properties.foto ??
    building.properties.foto_url ??
    building.properties.image ??
    null
  );
}

function createBuildingPopupHtml(building: Building) {
  const name = escapeHtml(building.properties.nome);
  const photo = getBuildingPhoto(building);
  const imageHtml = photo
    ? `<img class="building-popup__image" src="${escapeHtml(photo)}" alt="Entrada do prédio ${name}" />`
    : `<div class="building-popup__placeholder" aria-hidden="true">${name.slice(0, 2).toUpperCase()}</div>`;

  return `
    <article class="building-popup">
      ${imageHtml}
      <div class="building-popup__body">
        <p class="building-popup__eyebrow">Prédio selecionado</p>
        <h2 class="building-popup__title">${name}</h2>
      </div>
    </article>
  `;
}

function distanceMeters(a: [number, number], b: [number, number]) {
  const toRad = (degrees: number) => (degrees * Math.PI) / 180;
  const lat1 = toRad(a[0]);
  const lat2 = toRad(b[0]);
  const deltaLat = toRad(b[0] - a[0]);
  const deltaLng = toRad(b[1] - a[1]);

  const h =
    Math.sin(deltaLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(deltaLng / 2) ** 2;

  return 2 * EARTH_RADIUS_METERS * Math.asin(Math.sqrt(h));
}

function pointAtDistance(
  center: [number, number],
  distance: number,
  bearingDegrees: number
): [number, number] {
  const toRad = (degrees: number) => (degrees * Math.PI) / 180;
  const toDeg = (radians: number) => (radians * 180) / Math.PI;
  const bearing = toRad(bearingDegrees);
  const angularDistance = distance / EARTH_RADIUS_METERS;
  const lat1 = toRad(center[0]);
  const lng1 = toRad(center[1]);

  const lat2 = Math.asin(
    Math.sin(lat1) * Math.cos(angularDistance) +
      Math.cos(lat1) * Math.sin(angularDistance) * Math.cos(bearing)
  );
  const lng2 =
    lng1 +
    Math.atan2(
      Math.sin(bearing) * Math.sin(angularDistance) * Math.cos(lat1),
      Math.cos(angularDistance) - Math.sin(lat1) * Math.sin(lat2)
    );

  return [toDeg(lat2), toDeg(lng2)];
}

export default function Map({
  geojson,
  selectedBuilding,
  onBuildingClick,
  geolocation,
  orientationHeading,
  qrBuildingId,
}: MapProps) {
  const mapRef = useRef<LeafletMap | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const geoLayerRef = useRef<LeafletGeoJSON | null>(null);
  const userMarkerRef = useRef<LayerGroup | null>(null);
  
  const selectedIdRef = useRef<string | null>(null);
  const qrIdRef = useRef<string | null>(null);

  // 1. Efeito de Inicialização (Corrigido para evitar "Already Initialized")
  useEffect(() => {
    if (typeof window === 'undefined' || !containerRef.current) return;

    let isCancelled = false;
    let mapInstance: LeafletMap | null = null;

    const init = async () => {
      const L = (await import('leaflet')).default;
      
      if (isCancelled || !containerRef.current) return;

      // Verifica se o container já tem um ID do Leaflet para não duplicar
      if ((containerRef.current as any)._leaflet_id) return;

      // Fix de ícones padrão
      // @ts-expect-error - internal property
      delete L.Icon.Default.prototype._getIconUrl;
      L.Icon.Default.mergeOptions({
        iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
        iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
        shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
      });

      mapInstance = L.map(containerRef.current, {
        center: CAMPUS_CENTER,
        zoom: DEFAULT_ZOOM,
        zoomControl: false,
        attributionControl: true,
      });

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap',
        maxZoom: 20,
      }).addTo(mapInstance);

      L.control.zoom({ position: 'bottomright' }).addTo(mapInstance);

      const geoLayer = L.geoJSON(geojson as any, {
        style: () => STYLES.default,
        onEachFeature: (feature, layer) => {
          const id = feature.properties?.id;
          const name = feature.properties?.nome;
          const hasRealName = !feature.properties?.sem_nome;
          if (name && hasRealName) {
            layer.bindTooltip(name, {
              className: 'campus-tooltip',
              sticky: true,
            });
          }
          layer.on('mouseover', () => {
            if (selectedIdRef.current !== id && qrIdRef.current !== id) {
              (layer as any).setStyle(STYLES.hover);
            }
          });
          layer.on('mouseout', () => {
            if (selectedIdRef.current !== id && qrIdRef.current !== id) {
              (layer as any).setStyle(STYLES.default);
            }
          });
          layer.on('click', () => {
            const building = feature as Building;
            onBuildingClick(building);
            layer.bindPopup(createBuildingPopupHtml(building), {
              className: 'building-popup-shell',
              closeButton: true,
              maxWidth: 280,
              minWidth: 220,
            });
            layer.openPopup();
          });
        },
      }).addTo(mapInstance);

      geoLayerRef.current = geoLayer;
      const bounds = geoLayer.getBounds();
      if (bounds.isValid()) {
        const campusBounds = bounds.pad(0.55);
        mapInstance.fitBounds(campusBounds, { padding: [24, 24] });

        mapInstance.createPane('campusMaskPane');
        const maskPane = mapInstance.getPane('campusMaskPane');
        if (maskPane) {
          maskPane.style.zIndex = '350';
        }

        const center = campusBounds.getCenter();
        const campusCenter: [number, number] = [center.lat, center.lng];
        const corners: Array<[number, number]> = [
          [campusBounds.getNorth(), campusBounds.getWest()],
          [campusBounds.getNorth(), campusBounds.getEast()],
          [campusBounds.getSouth(), campusBounds.getEast()],
          [campusBounds.getSouth(), campusBounds.getWest()],
        ];
        const radius =
          Math.max(...corners.map((corner) => distanceMeters(campusCenter, corner))) * 1.08;
        const visibleBounds = L.latLngBounds(
          pointAtDistance(campusCenter, radius, 225),
          pointAtDistance(campusCenter, radius, 45)
        );

        const worldRing: Array<[number, number]> = [
          [85, -180],
          [85, 180],
          [-85, 180],
          [-85, -180],
        ];
        const campusRing = Array.from({ length: 96 }, (_, index) =>
          pointAtDistance(campusCenter, radius, index * 3.75)
        ).reverse();

        L.polygon([worldRing, campusRing], {
          pane: 'campusMaskPane',
          stroke: false,
          fillColor: '#eef3ef',
          fillOpacity: 0.92,
          interactive: false,
        }).addTo(mapInstance);

        mapInstance.setMaxBounds(visibleBounds);
        mapInstance.options.maxBoundsViscosity = 1;
        mapInstance.setMinZoom(mapInstance.getZoom());
      }

      userMarkerRef.current = L.layerGroup().addTo(mapInstance);
      mapRef.current = mapInstance;
    };

    init();

    return () => {
      isCancelled = true;
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, [onBuildingClick]);

  // 2. Efeito para Destaque de Prédios (Seleção e QR)
  useEffect(() => {
    if (!geoLayerRef.current) return;

    const selectedId = selectedBuilding?.properties?.id ?? null;
    selectedIdRef.current = selectedId;
    qrIdRef.current = qrBuildingId;

    geoLayerRef.current.eachLayer((layer: any) => {
      const id = layer.feature?.properties?.id;
      if (id === qrBuildingId) {
        layer.setStyle(STYLES.qr);
      } else if (id === selectedId) {
        layer.setStyle(STYLES.selected);
      } else {
        layer.setStyle(STYLES.default);
      }
    });

    if (selectedBuilding && mapRef.current) {
      import('leaflet').then((L) => {
        const bounds = L.geoJSON(selectedBuilding.geometry as any).getBounds();
        if (bounds.isValid()) {
          mapRef.current?.fitBounds(bounds, { padding: [60, 60], maxZoom: 19 });
        }
      });
    }
  }, [selectedBuilding, qrBuildingId]);

  // 3. Efeito para Localização do Usuário
  useEffect(() => {
    if (!mapRef.current || !userMarkerRef.current || geolocation.lat === null || geolocation.lng === null) return;

    const updateLocation = async () => {
      const L = (await import('leaflet')).default;
      const group = userMarkerRef.current!;
      group.clearLayers();

      const lat = geolocation.lat;
      const lng = geolocation.lng;
      const accuracy = geolocation.accuracy;

      if (lat === null || lng === null) return;

      // Círculo de Precisão
      L.circle([lat, lng], {
        radius: accuracy ?? 20,
        fillColor: '#3b82f6',
        fillOpacity: 0.1,
        color: '#3b82f6',
        weight: 1,
        interactive: false,
      }).addTo(group);

      // Cone de Direção
      if (orientationHeading !== null) {
        const coneIcon = L.divIcon({
          html: `<div style="transform: rotate(${orientationHeading}deg); transform-origin: 50% 100%; width: 0; height: 0; border-left: 10px solid transparent; border-right: 10px solid transparent; border-bottom: 30px solid rgba(59,130,246,0.4);"></div>`,
          className: '',
          iconSize: [20, 30],
          iconAnchor: [10, 30],
        });
        L.marker([lat, lng], { icon: coneIcon, interactive: false }).addTo(group);
      }

      // Ponto Central (Dot)
      const dotIcon = L.divIcon({
        html: `<div style="width: 14px; height: 14px; background: #3b82f6; border: 2px solid white; border-radius: 50%; box-shadow: 0 0 5px rgba(0,0,0,0.3);"></div>`,
        className: '',
        iconSize: [14, 14],
        iconAnchor: [7, 7],
      });
      L.marker([lat, lng], { icon: dotIcon, interactive: false }).addTo(group);
    };

    updateLocation();
  }, [geolocation, orientationHeading]);

  return (
    <div
      ref={containerRef}
      style={{ width: '100%', height: '100%', position: 'absolute', inset: 0 }}
    />
  );
}
