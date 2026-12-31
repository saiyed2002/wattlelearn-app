import React from 'react';
import { StyleSheet, View, ViewStyle } from 'react-native';
import { BotanicalBackdrop } from './BotanicalBackdrop';
import { PaperTintId } from '../theme/tokens';
import {
  SurfaceContextMode,
  SurfaceProvider,
  TextScaleMode,
  buildSurfaceTheme,
} from '../theme/surfaceMode';

interface SurfaceShellProps {
  mode: SurfaceContextMode;
  tintId?: PaperTintId;
  textScale?: TextScaleMode;
  backdropVariant?: 'teal' | 'cream' | 'gold' | 'reading';
  backdropHeight?: number;
  style?: ViewStyle;
  children: React.ReactNode;
}

/**
 * Top-level screen wrapper that enforces WattleLearn's two-surface rule:
 * renders decorative botanical backdrops only in 'hub' mode while keeping
 * 'practice' and 'assessment' surfaces calm, tinted, and distraction-free.
 */
export const SurfaceShell: React.FC<SurfaceShellProps> = ({
  mode,
  tintId = 'white',
  textScale = 'standard',
  backdropVariant = 'cream',
  backdropHeight = 220,
  style,
  children,
}) => {
  const theme = buildSurfaceTheme(mode, tintId, textScale);

  return (
    <SurfaceProvider mode={mode} tintId={tintId} textScale={textScale}>
      <View style={[styles.root, { backgroundColor: theme.canvasBg }, style]}>
        {theme.allowBackdrop && (
          <BotanicalBackdrop variant={backdropVariant} height={backdropHeight} />
        )}
        <View style={styles.content}>{children}</View>
      </View>
    </SurfaceProvider>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    position: 'relative',
  },
  content: {
    flex: 1,
    zIndex: 1,
  },
});
