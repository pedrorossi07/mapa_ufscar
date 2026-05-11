'use client';

import { useState, useCallback, useRef, useEffect } from 'react';
import { Room } from '@/types';
import { searchRooms } from '@/utils/search';

interface SearchBarProps {
  rooms: Room[];
  onSelect: (room: Room) => void;
}

const DEBOUNCE_MS = 200;

export default function SearchBar({ rooms, onSelect }: SearchBarProps) {
  const [query, setQuery] = useState('');
  const [suggestions, setSuggestions] = useState<Room[]>([]);
  const [open, setOpen] = useState(false);
  const [activeIdx, setActiveIdx] = useState(-1);
  const inputRef = useRef<HTMLInputElement>(null);
  const debounceTimer = useRef<ReturnType<typeof setTimeout>>();

  // Debounced search
  const handleChange = useCallback(
    (value: string) => {
      setQuery(value);
      setActiveIdx(-1);
      clearTimeout(debounceTimer.current);

      if (value.trim().length === 0) {
        setSuggestions([]);
        setOpen(false);
        return;
      }

      debounceTimer.current = setTimeout(() => {
        const results = searchRooms(rooms, value).slice(0, 8); // cap at 8
        setSuggestions(results);
        setOpen(results.length > 0);
      }, DEBOUNCE_MS);
    },
    [rooms]
  );

  // Keyboard navigation for suggestions
  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!open || suggestions.length === 0) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIdx((i) => Math.min(i + 1, suggestions.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIdx((i) => Math.max(i - 1, -1));
    } else if (e.key === 'Enter') {
      if (activeIdx >= 0) {
        selectRoom(suggestions[activeIdx]);
      } else if (suggestions.length > 0) {
        selectRoom(suggestions[0]);
      }
    } else if (e.key === 'Escape') {
      setOpen(false);
      inputRef.current?.blur();
    }
  };

  const selectRoom = (room: Room) => {
    setQuery(room.nome);
    setSuggestions([]);
    setOpen(false);
    onSelect(room);
  };

  // Close dropdown on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (inputRef.current && !inputRef.current.closest('[data-search-root]')?.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  return (
    <div
      data-search-root="true"
      style={{
        position: 'absolute',
        top: '1rem',
        left: '50%',
        transform: 'translateX(-50%)',
        width: 'calc(100% - 2rem)',
        maxWidth: '480px',
        zIndex: 600,
      }}
    >
      {/* Input */}
      <div
        style={{
          background: 'rgba(255,255,255,0.97)',
          backdropFilter: 'blur(20px)',
          borderRadius: open && suggestions.length > 0 ? '1rem 1rem 0 0' : '1rem',
          boxShadow: '0 4px 30px rgba(0,0,0,0.14)',
          display: 'flex',
          alignItems: 'center',
          padding: '0 1rem',
          gap: '0.75rem',
          transition: 'border-radius 0.15s',
        }}
      >
        <span style={{ fontSize: '1rem', opacity: 0.4, flexShrink: 0 }}>🔍</span>
        <input
          ref={inputRef}
          type="search"
          value={query}
          onChange={(e) => handleChange(e.target.value)}
          onKeyDown={handleKeyDown}
          onFocus={() => suggestions.length > 0 && setOpen(true)}
          placeholder="Buscar sala, laboratório..."
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          style={{
            flex: 1,
            border: 'none',
            background: 'transparent',
            outline: 'none',
            fontSize: '1rem',
            fontFamily: 'inherit',
            color: '#0a0a0a',
            padding: '0.9rem 0',
            WebkitAppearance: 'none',
          }}
        />
        {query.length > 0 && (
          <button
            onClick={() => { setQuery(''); setSuggestions([]); setOpen(false); inputRef.current?.focus(); }}
            aria-label="Limpar busca"
            style={{
              background: '#e8e8e8',
              border: 'none',
              cursor: 'pointer',
              width: '1.5rem',
              height: '1.5rem',
              borderRadius: '50%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '0.7rem',
              color: '#555',
              flexShrink: 0,
            }}
          >
            ✕
          </button>
        )}
      </div>

      {/* Suggestions dropdown */}
      {open && suggestions.length > 0 && (
        <div
          role="listbox"
          style={{
            background: 'rgba(255,255,255,0.97)',
            backdropFilter: 'blur(20px)',
            borderRadius: '0 0 1rem 1rem',
            boxShadow: '0 8px 30px rgba(0,0,0,0.12)',
            overflow: 'hidden',
            borderTop: '1px solid rgba(0,0,0,0.06)',
          }}
        >
          {suggestions.map((room, idx) => (
            <button
              key={room.id}
              role="option"
              aria-selected={idx === activeIdx}
              onMouseDown={() => selectRoom(room)} // mousedown fires before blur
              style={{
                width: '100%',
                textAlign: 'left',
                background: idx === activeIdx ? '#f5f5f5' : 'transparent',
                border: 'none',
                cursor: 'pointer',
                padding: '0.75rem 1rem',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.125rem',
                borderBottom: idx < suggestions.length - 1 ? '1px solid rgba(0,0,0,0.04)' : 'none',
                transition: 'background 0.1s',
              }}
              onMouseEnter={(e) => (e.currentTarget.style.background = '#f5f5f5')}
              onMouseLeave={(e) => (e.currentTarget.style.background = idx === activeIdx ? '#f5f5f5' : 'transparent')}
            >
              <span
                style={{
                  fontFamily: 'inherit',
                  fontSize: '0.9rem',
                  fontWeight: 500,
                  color: '#0a0a0a',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}
              >
                {room.nome}
              </span>
              <span
                style={{
                  fontFamily: 'inherit',
                  fontSize: '0.75rem',
                  color: '#888',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}
              >
                {room.andar} · {room.predio_id.replace('_', ' ').toUpperCase()}
              </span>
            </button>
          ))}
        </div>
      )}

      {/* Not found message */}
      {open === false && query.trim().length > 1 && suggestions.length === 0 && (
        <div
          style={{
            background: 'rgba(255,255,255,0.97)',
            backdropFilter: 'blur(20px)',
            borderRadius: '0 0 1rem 1rem',
            boxShadow: '0 8px 30px rgba(0,0,0,0.1)',
            padding: '1rem',
            textAlign: 'center',
            color: '#888',
            fontSize: '0.85rem',
            fontFamily: 'inherit',
            borderTop: '1px solid rgba(0,0,0,0.06)',
          }}
        >
          Nenhuma sala encontrada para &ldquo;{query}&rdquo;
        </div>
      )}
    </div>
  );
}
