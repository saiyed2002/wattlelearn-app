import React, { useEffect, useRef } from 'react';
import { Animated, Dimensions, StyleSheet, View } from 'react-native';
import { colors } from '../theme/tokens';
import { useReducedMotion } from '../theme/motion';
import { useSurfaceTheme } from '../theme/surfaceMode';

const PALETTE = [colors.gold, colors.teal, colors.reading, colors.conventions, colors.writing, '#27C07D'];
const PIECE_COUNT = 26;

interface ConfettiBurstProps {
  active: boolean;
}

export const ConfettiBurst: React.FC<ConfettiBurstProps> = ({ active }) => {
  const reduced = useReducedMotion();
  const surface = useSurfaceTheme();
  const shouldPlay = active && !reduced && surface.allowDelightMotion;

  const anims = useRef(
    Array.from({ length: PIECE_COUNT }, (_, i) => ({
      progress: new Animated.Value(0),
      leftPct: (i * 37 + 7) % 94,
      color: PALETTE[i % PALETTE.length],
      size: 8 + (i % 3) * 3,
      drift: ((i % 5) - 2) * 28,
      rot: (i % 2 === 0 ? 1 : -1) * (180 + (i % 4) * 90),
      delay: (i % 6) * 70,
    }))
  ).current;

  useEffect(() => {
    if (!shouldPlay) return;
    anims.forEach((p) => {
      p.progress.setValue(0);
      Animated.timing(p.progress, {
        toValue: 1,
        duration: 1800,
        delay: p.delay,
        useNativeDriver: true,
      }).start();
    });
  }, [shouldPlay, anims]);

  if (!shouldPlay) return null;
  const height = Dimensions.get('window').height;

  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { zIndex: 0 }]}>
      {anims.map((p, idx) => {
        const translateY = p.progress.interpolate({
          inputRange: [0, 1],
          outputRange: [-30, Math.min(height * 0.72, 620)],
        });
        const translateX = p.progress.interpolate({
          inputRange: [0, 0.5, 1],
          outputRange: [0, p.drift, -p.drift * 0.5],
        });
        const rotate = p.progress.interpolate({
          inputRange: [0, 1],
          outputRange: ['0deg', `${p.rot}deg`],
        });
        const opacity = p.progress.interpolate({
          inputRange: [0, 0.75, 1],
          outputRange: [1, 1, 0],
        });
        return (
          <Animated.View
            key={idx}
            style={[
              styles.piece,
              {
                left: `${p.leftPct}%`,
                width: p.size,
                height: p.size * 0.65,
                backgroundColor: p.color,
                borderRadius: 2,
                opacity,
                transform: [{ translateY }, { translateX }, { rotate }],
              },
            ]}
          />
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  piece: {
    position: 'absolute',
    top: 0,
  },
});
