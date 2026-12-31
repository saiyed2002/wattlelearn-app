import React from 'react';
import { StyleSheet, View, ViewStyle } from 'react-native';
import { radius, shadows, spacing } from '../theme/tokens';
import { useSurfaceTheme } from '../theme/surfaceMode';

interface PaperCardProps {
  elevated?: boolean;
  compact?: boolean;
  accentColor?: string;
  style?: ViewStyle;
  children: React.ReactNode;
}

/**
 * Unified content card that adapts automatically to the active SurfaceTheme
 * (warm white in hubs; ACARA paper tints and crisp borders in practice/assessment).
 */
export const PaperCard: React.FC<PaperCardProps> = ({
  elevated = true,
  compact = false,
  accentColor,
  style,
  children,
}) => {
  const surface = useSurfaceTheme();

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: surface.cardBg,
          borderColor: surface.cardBorder,
          padding: compact ? spacing.md : spacing.lg,
          borderRadius: surface.mode === 'assessment' ? radius.md : radius.lg,
        },
        elevated && surface.mode !== 'assessment' && shadows.card,
        accentColor ? { borderWidth: 2, borderColor: accentColor } : null,
        style,
      ]}
    >
      {children}
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
  },
});
