'use client';

/**
 * Campus Navigation App – Main Page
 *
 * Architecture:
 * - Fully client-side, no auth, no backend
 * - Data loaded lazily from /public/data/
 * - URL param ?from=bloco_id triggers QR-code mode
 * - All state managed here and passed down as props
 */

import { useState, useEffect, useCallback, Suspense } from 'react';
import dynamic from 'next/dynamic';
import { useSearchParams } from 'next/navigation';

import SearchBar from '@/components/SearchBar';
import InfoCard from '@/components/InfoCard';
import VideoModal from '@/components/VideoModal';
import { useGeolocation } from '@/hooks/useGeolocation';
import { useOrientation } from '@/hooks/useOrientation';
import { fullSearch } from '@/utils/search';
import type { Room, Building, BuildingsGeoJSON, SearchResult } from '@/types';

// Leaflet cannot render on server – dynamic import with no SSR
const Map = dynamic(() => import('@/components/Map'), {
  ssr: false,
  loading: () => (
    <div
      style={{
        width: '100%',
        height: '100%',
        background: '#e8eaed',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        color: '#888',
        fontFamily: 'inherit',
        fontSize: '0.9rem',
        gap: '0.5rem',
      }}
    >
      <span style={{ animation: 'fadeIn 0.5s ease infinite alternate' }}>🗺</span>
      Carregando mapa…
    </div>
  ),
});

// ─── Main component ─────────────────────────────────────────────────────────

function CampusNavApp() {
  const searchParams = useSearchParams();

  // Data
  const [rooms, setRooms] = useState<Room[]>([]);
  const [geojson, setGeojson] = useState<BuildingsGeoJSON | null>(null);
  const [dataError, setDataError] = useState<string | null>(null);

  // Navigation state
  const [searchResult, setSearchResult] = useState<SearchResult | null>(null);
  const [selectedMapBuilding, setSelectedMapBuilding] = useState<Building | null>(null);
  const [videoOpen, setVideoOpen] = useState(false);

  // QR code mode: ?from=bloco_id
  const [qrBuildingId, setQrBuildingId] = useState<string | null>(null);
  const [qrMessage, setQrMessage] = useState<string | null>(null);

  // Sensors
  const geolocation = useGeolocation();
  const { heading: orientationHeading } = useOrientation();

  // ── Load data ──────────────────────────────────────────────────────────────
  useEffect(() => {
    const load = async () => {
      try {
        const [roomsRes, geojsonRes] = await Promise.all([
          fetch('/data/salas.json'),
          fetch('/data/buildings.geojson'),
        ]);

        if (!roomsRes.ok || !geojsonRes.ok) throw new Error('Falha ao carregar dados');

        const [roomsData, geoData] = await Promise.all([
          roomsRes.json(),
          geojsonRes.json(),
        ]);

        setRooms(roomsData);
        setGeojson(geoData);
      } catch (err) {
        console.error('Data load error:', err);
        setDataError('Não foi possível carregar os dados do campus. Verifique sua conexão.');
      }
    };
    load();
  }, []);

  // ── Handle QR code URL param ───────────────────────────────────────────────
  useEffect(() => {
    const fromParam = searchParams.get('from');
    if (!fromParam || !geojson) return;

    const building = geojson.features.find((f) => f.properties.id === fromParam);
    if (building) {
      setQrBuildingId(fromParam);
      setQrMessage(`📍 Você está aqui: ${building.properties.nome}`);
    }
  }, [searchParams, geojson]);

  // ── Search handler ─────────────────────────────────────────────────────────
  const handleRoomSelect = useCallback(
    (room: Room) => {
      if (!geojson) return;
      const result = fullSearch(room.nome, rooms, geojson);
      setSearchResult(result);
      setSelectedMapBuilding(null);
      setVideoOpen(false);
    },
    [rooms, geojson]
  );

  const handleBuildingClick = useCallback((building: Building) => {
    setSelectedMapBuilding(building);
    setSearchResult(null);
    setVideoOpen(false);
  }, []);

  // ── Video ──────────────────────────────────────────────────────────────────
  const handleOpenVideo = useCallback(() => setVideoOpen(true), []);
  const handleCloseVideo = useCallback(() => setVideoOpen(false), []);
  const handleCloseCard = useCallback(() => { setSearchResult(null); setVideoOpen(false); }, []);

  // ─── Render ───────────────────────────────────────────────────────────────
  return (
    <main style={{ width: '100vw', height: '100dvh', position: 'relative', overflow: 'hidden' }}>

      {/* Map – fills entire viewport */}
      {geojson && (
        <div style={{ position: 'absolute', inset: 0, zIndex: 0 }}>
          <Map
            geojson={geojson}
            selectedBuilding={searchResult?.building ?? selectedMapBuilding}
            onBuildingClick={handleBuildingClick}
            geolocation={geolocation}
            orientationHeading={orientationHeading}
            qrBuildingId={qrBuildingId}
          />
        </div>
      )}

      {/* Loading skeleton while GeoJSON loads */}
      {!geojson && !dataError && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            zIndex: 0,
            background: 'linear-gradient(135deg, #e8eaed 0%, #dde1e7 100%)',
          }}
        />
      )}

      {/* Search bar */}
      <SearchBar rooms={rooms} onSelect={handleRoomSelect} />

      {/* QR code banner */}
      {qrMessage && (
        <div
          style={{
            position: 'absolute',
            top: '5rem',
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: 600,
            background: 'rgba(22,163,74,0.92)',
            backdropFilter: 'blur(12px)',
            color: '#fff',
            fontFamily: 'inherit',
            fontSize: '0.875rem',
            fontWeight: 500,
            padding: '0.6rem 1.25rem',
            borderRadius: '2rem',
            boxShadow: '0 4px 20px rgba(22,163,74,0.3)',
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            animation: 'slideUp 0.3s ease',
            whiteSpace: 'nowrap',
          }}
        >
          {qrMessage}
          <button
            onClick={() => { setQrMessage(null); setQrBuildingId(null); }}
            style={{
              background: 'rgba(255,255,255,0.25)',
              border: 'none',
              color: '#fff',
              cursor: 'pointer',
              width: '1.25rem',
              height: '1.25rem',
              borderRadius: '50%',
              fontSize: '0.7rem',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              marginLeft: '0.25rem',
            }}
          >
            ✕
          </button>
        </div>
      )}

      {/* Geolocation status */}
      {geolocation.error && (
        <div
          style={{
            position: 'absolute',
            bottom: searchResult ? '13rem' : '1.5rem',
            left: '1rem',
            zIndex: 500,
            background: 'rgba(255,255,255,0.92)',
            backdropFilter: 'blur(12px)',
            borderRadius: '0.75rem',
            padding: '0.6rem 0.875rem',
            boxShadow: '0 2px 12px rgba(0,0,0,0.1)',
            fontSize: '0.75rem',
            fontFamily: 'inherit',
            color: '#c2410c',
            display: 'flex',
            alignItems: 'center',
            gap: '0.4rem',
            maxWidth: '200px',
            transition: 'bottom 0.3s ease',
          }}
        >
          <span>⚠️</span>
          <span>{geolocation.error}</span>
        </div>
      )}

      {/* Data error overlay */}
      {dataError && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            zIndex: 700,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: 'rgba(255,255,255,0.9)',
            backdropFilter: 'blur(8px)',
          }}
        >
          <div
            style={{
              textAlign: 'center',
              padding: '2rem',
              maxWidth: '320px',
              fontFamily: 'inherit',
            }}
          >
            <p style={{ fontSize: '2rem', marginBottom: '1rem' }}>⚠️</p>
            <p style={{ fontWeight: 600, fontSize: '1rem', color: '#0a0a0a', marginBottom: '0.5rem' }}>
              Erro ao carregar
            </p>
            <p style={{ fontSize: '0.875rem', color: '#666', lineHeight: 1.5 }}>{dataError}</p>
            <button
              onClick={() => window.location.reload()}
              style={{
                marginTop: '1.5rem',
                padding: '0.75rem 1.5rem',
                background: '#0a0a0a',
                color: '#fff',
                border: 'none',
                borderRadius: '0.75rem',
                fontFamily: 'inherit',
                fontWeight: 600,
                fontSize: '0.9rem',
                cursor: 'pointer',
              }}
            >
              Tentar novamente
            </button>
          </div>
        </div>
      )}

      {/* InfoCard – slides up from bottom when a room is selected */}
      {searchResult && !videoOpen && (
        <InfoCard
          room={searchResult.room}
          building={searchResult.building}
          onOpenVideo={handleOpenVideo}
          onClose={handleCloseCard}
        />
      )}

      {/* VideoModal */}
      {videoOpen && searchResult?.room.video && (
        <VideoModal
          videoUrl={searchResult.room.video}
          title={searchResult.room.nome}
          onClose={handleCloseVideo}
        />
      )}

      {/* Campus branding badge */}
      <div
        style={{
          position: 'absolute',
          top: '1rem',
          right: '1rem',
          zIndex: 550,
          background: 'rgba(255,255,255,0.9)',
          backdropFilter: 'blur(12px)',
          borderRadius: '0.75rem',
          padding: '0.4rem 0.75rem',
          boxShadow: '0 2px 12px rgba(0,0,0,0.08)',
          display: 'flex',
          alignItems: 'center',
          gap: '0.4rem',
        }}
      >
        <span style={{ fontSize: '1rem' }}>🎓</span>
        <span
          style={{
            fontFamily: 'inherit',
            fontSize: '0.75rem',
            fontWeight: 600,
            color: '#0a0a0a',
            letterSpacing: '-0.01em',
          }}
        >
          Campus Nav
        </span>
      </div>
    </main>
  );
}

// Wrap in Suspense for useSearchParams
export default function Page() {
  return (
    <Suspense fallback={<div style={{ width: '100vw', height: '100dvh', background: '#e8eaed' }} />}>
      <CampusNavApp />
    </Suspense>
  );
}
