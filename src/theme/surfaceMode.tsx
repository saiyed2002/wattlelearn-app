import React, { createContext, useContext, useMemo } from 'react';
import {
  colors,
  layout,
  PaperTintId,
  PaperTintPreset,
  paperTints,
} from './tokens';

/**
 * Context-sensitive UI complexity modes sharing one unified WattleLearn brand:
 * - hub: Playful dashboards, subject cards, Quest Path, and celebrations
 * - practice: Calm study drills with clean question cards and non-punitive feedback
 * - assessment: Distraction-free NAPLAN mock simulation & writing studio
 */
export type SurfaceContextMode = 'hub' | 'practice' | 'assessment';
export type TextScaleMode = 'standard' | 'large';

export interface SurfaceTheme {
  mode: SurfaceContextMode;
  tintId: PaperTintId;
  tint: PaperTintPreset;
  textScale: TextScaleMode;
  fontMultiplier: number;
  allowBackdrop: boolean;
  allowMascot: boolean;
  allowDelightMotion: boolean;
  canvasBg: string;
  cardBg: string;
  cardBorder: string;
  ink: string;
  inkSoft: string;
  maxContentWidth: number;
}

const DEFAULT_THEME = buildSurfaceTheme('hub', 'white', 'standard');

export function buildSurfaceTheme(
  mode: SurfaceContextMode,
  tintId: PaperTintId = 'white',
  textScale: TextScaleMode = 'standard'
): SurfaceTheme {
  const activeTintId: PaperTintId = mode === 'hub' ? 'white' : tintId;
  const tint = paperTints[activeTintId];

  return {
    mode,
    tintId: activeTintId,
    tint,
    textScale,
    fontMultiplier: textScale === 'large' ? 1.15 : 1,
    allowBackdrop: mode === 'hub',
    allowMascot: mode === 'hub',
    allowDelightMotion: mode !== 'assessment',
    canvasBg: mode === 'hub' ? colors.bg : tint.canvas,
    cardBg: mode === 'hub' ? colors.surface : tint.surface,
    cardBorder: mode === 'hub' ? colors.border : tint.border,
    ink: mode === 'hub' ? colors.ink : tint.ink,
    inkSoft: mode === 'hub' ? colors.inkSoft : tint.inkSoft,
    maxContentWidth: layout.maxContentWidth,
  };
}

const SurfaceContext = createContext<SurfaceTheme>(DEFAULT_THEME);

interface SurfaceProviderProps {
  mode: SurfaceContextMode;
  tintId?: PaperTintId;
  textScale?: TextScaleMode;
  children: React.ReactNode;
}

/**
 * Provides context-sensitive surface rules to child components without
 * changing WattleLearn's brand palette or typography system.
 */
export const SurfaceProvider: React.FC<SurfaceProviderProps> = ({
  mode,
  tintId = 'white',
  textScale = 'standard',
  children,
}) => {
  const value = useMemo(
    () => buildSurfaceTheme(mode, tintId, textScale),
    [mode, tintId, textScale]
  );

  return (
    <SurfaceContext.Provider value={value}>{children}</SurfaceContext.Provider>
  );
};

export function useSurfaceTheme(): SurfaceTheme {
  return useContext(SurfaceContext);
}
