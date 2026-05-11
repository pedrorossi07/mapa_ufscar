import { useState, useEffect } from 'react';
import { OrientationState } from '@/types';

export function useOrientation(): OrientationState {
  const [state, setState] = useState<OrientationState>({
    heading: null,
    supported: false,
  });

  useEffect(() => {
    // Check for DeviceOrientationEvent support
    if (typeof window === 'undefined' || !('DeviceOrientationEvent' in window)) {
      return;
    }

    setState((s) => ({ ...s, supported: true }));

    const handleOrientation = (event: DeviceOrientationEvent) => {
      // `webkitCompassHeading` exists on iOS; standard uses `alpha`
      const iosHeading = (event as DeviceOrientationEvent & { webkitCompassHeading?: number })
        .webkitCompassHeading;

      if (iosHeading !== undefined && iosHeading !== null) {
        setState({ heading: iosHeading, supported: true });
      } else if (event.alpha !== null) {
        // alpha = rotation around Z axis; convert to compass heading
        setState({ heading: (360 - event.alpha) % 360, supported: true });
      }
    };

    window.addEventListener('deviceorientation', handleOrientation, true);
    return () => {
      window.removeEventListener('deviceorientation', handleOrientation, true);
    };
  }, []);

  return state;
}
