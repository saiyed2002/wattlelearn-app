import { useEffect, useState } from 'react';
import { AccessibilityInfo, Easing, Platform } from 'react-native';
import { motion } from './tokens';

/**
 * Shared React Native Easing curves derived from design tokens.
 */
export const motionEasing = {
  easeOut: Easing.bezier(...motion.bezier.easeOut),
  easeInOut: Easing.bezier(...motion.bezier.easeInOut),
  easeDrawer: Easing.bezier(...motion.bezier.easeDrawer),
} as const;

/**
 * Tracks OS/browser reduced-motion preference on both Native and Web.
 * Components must soften or skip transform/decorative loops when true.
 */
export function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState<boolean>(() => {
    if (Platform.OS === 'web' && typeof window !== 'undefined' && window.matchMedia) {
      return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    }
    return false;
  });

  useEffect(() => {
    let mounted = true;

    if (Platform.OS === 'web' && typeof window !== 'undefined' && window.matchMedia) {
      const mql = window.matchMedia('(prefers-reduced-motion: reduce)');
      setReduced(mql.matches);
      const onChange = (e: MediaQueryListEvent) => {
        if (mounted) setReduced(e.matches);
      };
      mql.addEventListener?.('change', onChange);
      return () => {
        mounted = false;
        mql.removeEventListener?.('change', onChange);
      };
    }

    AccessibilityInfo.isReduceMotionEnabled()
      .then((enabled) => {
        if (mounted) setReduced(enabled);
      })
      .catch(() => {});

    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', (enabled) => {
      if (mounted) setReduced(enabled);
    });

    return () => {
      mounted = false;
      sub.remove();
    };
  }, []);

  return reduced;
}

/**
 * Gates hover effects strictly to fine-pointer desktop devices on Web so
 * touch taps never trigger sticky hover states.
 */
export function usePointerHover(): boolean {
  const [canHover, setCanHover] = useState<boolean>(() => {
    if (Platform.OS === 'web' && typeof window !== 'undefined' && window.matchMedia) {
      return window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    }
    return false;
  });

  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined' || !window.matchMedia) {
      return;
    }
    const mql = window.matchMedia('(hover: hover) and (pointer: fine)');
    setCanHover(mql.matches);
    const onChange = (e: MediaQueryListEvent) => setCanHover(e.matches);
    mql.addEventListener?.('change', onChange);
    return () => mql.removeEventListener?.('change', onChange);
  }, []);

  return canHover;
}
