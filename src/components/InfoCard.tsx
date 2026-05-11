'use client';

import { Room, Building } from '@/types';

interface InfoCardProps {
  room: Room;
  building: Building;
  onOpenVideo: () => void;
  onClose: () => void;
}

export default function InfoCard({ room, building, onOpenVideo, onClose }: InfoCardProps) {
  return (
    <div
      style={{
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        zIndex: 500,
        padding: '0 1rem 1rem',
        animation: 'slideUp 0.28s cubic-bezier(0.34,1.56,0.64,1)',
      }}
    >
      <div
        style={{
          background: 'rgba(255,255,255,0.97)',
          backdropFilter: 'blur(20px)',
          borderRadius: '1.25rem',
          boxShadow: '0 -2px 40px rgba(0,0,0,0.12), 0 4px 20px rgba(0,0,0,0.08)',
          padding: '1.25rem 1.25rem 1rem',
          maxWidth: '480px',
          margin: '0 auto',
        }}
      >
        {/* Header row */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.875rem' }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <h2
              style={{
                margin: 0,
                fontSize: '1.15rem',
                fontWeight: 700,
                color: '#0a0a0a',
                fontFamily: 'inherit',
                lineHeight: 1.3,
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
              }}
            >
              {room.nome}
            </h2>
            <p
              style={{
                margin: '0.2rem 0 0',
                fontSize: '0.8rem',
                color: '#666',
                fontFamily: 'inherit',
              }}
            >
              {building.properties.nome}
            </p>
          </div>
          <button
            onClick={onClose}
            aria-label="Fechar informações"
            style={{
              background: '#f0f0f0',
              border: 'none',
              cursor: 'pointer',
              width: '1.875rem',
              height: '1.875rem',
              borderRadius: '50%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '0.875rem',
              color: '#888',
              flexShrink: 0,
              marginLeft: '0.75rem',
              transition: 'background 0.15s',
            }}
            onMouseEnter={(e) => (e.currentTarget.style.background = '#e4e4e4')}
            onMouseLeave={(e) => (e.currentTarget.style.background = '#f0f0f0')}
          >
            ✕
          </button>
        </div>

        {/* Pills row */}
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '1rem' }}>
          <Pill icon="🏢" label={room.andar} />
          {room.descricao && <Pill icon="ℹ️" label={room.descricao} />}
        </div>

        {/* CTA button */}
        {room.video ? (
          <button
            onClick={onOpenVideo}
            style={{
              width: '100%',
              padding: '0.875rem',
              background: '#0a0a0a',
              color: '#fff',
              border: 'none',
              borderRadius: '0.875rem',
              fontSize: '0.925rem',
              fontWeight: 600,
              fontFamily: 'inherit',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '0.5rem',
              transition: 'background 0.15s, transform 0.1s',
            }}
            onMouseEnter={(e) => (e.currentTarget.style.background = '#222')}
            onMouseLeave={(e) => (e.currentTarget.style.background = '#0a0a0a')}
            onMouseDown={(e) => (e.currentTarget.style.transform = 'scale(0.98)')}
            onMouseUp={(e) => (e.currentTarget.style.transform = 'scale(1)')}
          >
            <span>▶</span> Ver caminho
          </button>
        ) : (
          <p
            style={{
              textAlign: 'center',
              fontSize: '0.8rem',
              color: '#aaa',
              margin: 0,
              fontFamily: 'inherit',
            }}
          >
            Vídeo de caminho não disponível
          </p>
        )}
      </div>
    </div>
  );
}

function Pill({ icon, label }: { icon: string; label: string }) {
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '0.3rem',
        background: '#f4f4f4',
        color: '#444',
        borderRadius: '2rem',
        padding: '0.3rem 0.7rem',
        fontSize: '0.75rem',
        fontFamily: 'inherit',
        maxWidth: '100%',
        overflow: 'hidden',
        textOverflow: 'ellipsis',
        whiteSpace: 'nowrap',
      }}
    >
      <span>{icon}</span>
      <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{label}</span>
    </span>
  );
}
