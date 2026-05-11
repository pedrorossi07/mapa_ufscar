'use client';

import { useEffect, useRef, useState } from 'react';

interface VideoModalProps {
  videoUrl: string;
  title: string;
  onClose: () => void;
}

export default function VideoModal({ videoUrl, title, onClose }: VideoModalProps) {
  const overlayRef = useRef<HTMLDivElement>(null);
  const [loadError, setLoadError] = useState(false);
  const [loaded, setLoaded] = useState(false);

  // Close on Escape key
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [onClose]);

  // Prevent body scroll while modal is open
  useEffect(() => {
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = ''; };
  }, []);

  // Detect YouTube vs direct video
  const isYouTube = videoUrl.includes('youtube.com') || videoUrl.includes('youtu.be');

  // Add autoplay to YouTube embeds
  const embedUrl = isYouTube
    ? videoUrl + (videoUrl.includes('?') ? '&' : '?') + 'autoplay=1&rel=0'
    : videoUrl;

  const handleOverlayClick = (e: React.MouseEvent) => {
    if (e.target === overlayRef.current) onClose();
  };

  return (
    <div
      ref={overlayRef}
      onClick={handleOverlayClick}
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(0,0,0,0.82)',
        zIndex: 1000,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '1rem',
        animation: 'fadeIn 0.2s ease',
      }}
    >
      <div
        style={{
          background: '#0d0d0d',
          borderRadius: '1rem',
          overflow: 'hidden',
          width: '100%',
          maxWidth: '800px',
          boxShadow: '0 25px 80px rgba(0,0,0,0.8)',
          animation: 'slideUp 0.25s ease',
        }}
      >
        {/* Header */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '0.875rem 1.25rem',
            borderBottom: '1px solid rgba(255,255,255,0.08)',
          }}
        >
          <p style={{ color: '#fff', fontFamily: 'inherit', fontSize: '0.875rem', margin: 0, opacity: 0.7 }}>
            Como chegar
          </p>
          <h3
            style={{
              color: '#fff',
              fontFamily: 'inherit',
              fontSize: '0.95rem',
              fontWeight: 600,
              margin: 0,
              flex: 1,
              textAlign: 'center',
              padding: '0 1rem',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}
          >
            {title}
          </h3>
          <button
            onClick={onClose}
            aria-label="Fechar vídeo"
            style={{
              background: 'rgba(255,255,255,0.1)',
              border: 'none',
              color: '#fff',
              cursor: 'pointer',
              width: '2rem',
              height: '2rem',
              borderRadius: '50%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '1.1rem',
              flexShrink: 0,
              transition: 'background 0.15s',
            }}
            onMouseEnter={(e) => (e.currentTarget.style.background = 'rgba(255,255,255,0.2)')}
            onMouseLeave={(e) => (e.currentTarget.style.background = 'rgba(255,255,255,0.1)')}
          >
            ✕
          </button>
        </div>

        {/* Video area */}
        <div style={{ position: 'relative', paddingBottom: '56.25%', background: '#111' }}>
          {!loaded && !loadError && (
            <div
              style={{
                position: 'absolute',
                inset: 0,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'rgba(255,255,255,0.4)',
                fontSize: '0.875rem',
                fontFamily: 'inherit',
              }}
            >
              Carregando vídeo…
            </div>
          )}

          {loadError ? (
            <div
              style={{
                position: 'absolute',
                inset: 0,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.75rem',
                padding: '2rem',
                color: 'rgba(255,255,255,0.5)',
                fontFamily: 'inherit',
                textAlign: 'center',
              }}
            >
              <span style={{ fontSize: '2.5rem' }}>🎬</span>
              <p style={{ margin: 0, fontSize: '0.9rem' }}>
                Não foi possível carregar o vídeo.
                <br />
                Verifique sua conexão ou tente novamente.
              </p>
              <a
                href={videoUrl}
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  color: '#4a9eff',
                  textDecoration: 'none',
                  fontSize: '0.8rem',
                  marginTop: '0.5rem',
                }}
              >
                Abrir vídeo externamente →
              </a>
            </div>
          ) : isYouTube ? (
            <iframe
              src={embedUrl}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              onLoad={() => setLoaded(true)}
              onError={() => setLoadError(true)}
              style={{
                position: 'absolute',
                inset: 0,
                width: '100%',
                height: '100%',
                border: 'none',
              }}
            />
          ) : (
            <video
              src={videoUrl}
              controls
              autoPlay
              onLoadedData={() => setLoaded(true)}
              onError={() => setLoadError(true)}
              style={{
                position: 'absolute',
                inset: 0,
                width: '100%',
                height: '100%',
                objectFit: 'contain',
                background: '#000',
              }}
            />
          )}
        </div>
      </div>
    </div>
  );
}
