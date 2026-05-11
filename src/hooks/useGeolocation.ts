import { useState, useEffect, useCallback } from 'react';
import { GeolocationState } from '@/types';

const ACCURACY_THRESHOLD_METERS = 50;

export function useGeolocation(): GeolocationState & { retry: () => void } {
  const [state, setState] = useState<GeolocationState>({
    lat: null,
    lng: null,
    accuracy: null,
    error: null,
    loading: false,
  });

  const watchIdRef = { current: 0 };

  const start = useCallback(() => {
    if (!navigator.geolocation) {
      setState((s) => ({
        ...s,
        error: 'Geolocalização não suportada neste dispositivo.',
        loading: false,
      }));
      return;
    }

    setState((s) => ({ ...s, loading: true, error: null }));

    watchIdRef.current = navigator.geolocation.watchPosition(
      (pos) => {
        setState({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          accuracy: pos.coords.accuracy,
          error:
            pos.coords.accuracy > ACCURACY_THRESHOLD_METERS
              ? `Precisão baixa: ±${Math.round(pos.coords.accuracy)}m`
              : null,
          loading: false,
        });
      },
      (err) => {
        const messages: Record<number, string> = {
          1: 'Permissão de localização negada.',
          2: 'Localização indisponível.',
          3: 'Tempo limite de localização expirado.',
        };
        setState((s) => ({
          ...s,
          error: messages[err.code] ?? 'Erro de geolocalização.',
          loading: false,
        }));
      },
      {
        enableHighAccuracy: true,
        maximumAge: 5000,
        timeout: 10000,
      }
    );
  }, []);

  useEffect(() => {
    start();
    return () => {
      if (watchIdRef.current) {
        navigator.geolocation.clearWatch(watchIdRef.current);
      }
    };
  }, [start]);

  return { ...state, retry: start };
}
