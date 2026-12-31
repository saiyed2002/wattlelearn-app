import React, { useEffect, useRef } from 'react';
import {
  Animated,
  Easing,
  Image,
  Pressable,
  StyleSheet,
  View,
} from 'react-native';
import { useReducedMotion } from '../theme/motion';

interface AnimatedMascotProps {
  size?: number;
  mood?: 'idle' | 'celebrate' | 'wave';
  ringColor?: string;
  haloColor?: string;
  onPress?: () => void;
}

/**
 * Living Roo mascot with soft circular halo, continuous breathing float,
 * optional celebratory hop, and playful tap wiggle. Respects reduced motion.
 */
export const AnimatedMascot: React.FC<AnimatedMascotProps> = ({
  size = 112,
  mood = 'idle',
  ringColor = '#F5B82E',
  haloColor = 'rgba(245, 184, 46, 0.22)',
  onPress,
}) => {
  const floatY = useRef(new Animated.Value(0)).current;
  const scale = useRef(new Animated.Value(1)).current;
  const tilt = useRef(new Animated.Value(0)).current;
  const reduced = useReducedMotion();

  useEffect(() => {
    floatY.setValue(0);
    if (reduced) return;
    const loop = Animated.loop(
      mood === 'celebrate'
        ? Animated.sequence([
            Animated.timing(floatY, {
              toValue: -10,
              duration: 420,
              easing: Easing.out(Easing.quad),
              useNativeDriver: true,
            }),
            Animated.timing(floatY, {
              toValue: 0,
              duration: 420,
              easing: Easing.bounce,
              useNativeDriver: true,
            }),
            Animated.delay(550),
          ])
        : Animated.sequence([
            Animated.timing(floatY, {
              toValue: -6,
              duration: 1800,
              easing: Easing.inOut(Easing.sin),
              useNativeDriver: true,
            }),
            Animated.timing(floatY, {
              toValue: 0,
              duration: 1800,
              easing: Easing.inOut(Easing.sin),
              useNativeDriver: true,
            }),
          ])
    );
    loop.start();
    return () => loop.stop();
  }, [mood, reduced, floatY]);

  useEffect(() => {
    tilt.setValue(0);
    if (reduced || mood !== 'wave') return;
    const wave = Animated.loop(
      Animated.sequence([
        Animated.timing(tilt, { toValue: 1, duration: 280, useNativeDriver: true }),
        Animated.timing(tilt, { toValue: -1, duration: 280, useNativeDriver: true }),
        Animated.timing(tilt, { toValue: 0, duration: 220, useNativeDriver: true }),
        Animated.delay(1600),
      ])
    );
    wave.start();
    return () => wave.stop();
  }, [mood, reduced, tilt]);

  const handleTap = () => {
    if (reduced) {
      onPress?.();
      return;
    }
    Animated.sequence([
      Animated.spring(scale, {
        toValue: 0.9,
        speed: 45,
        bounciness: 0,
        useNativeDriver: true,
      }),
      Animated.spring(scale, {
        toValue: 1.07,
        speed: 32,
        bounciness: 14,
        useNativeDriver: true,
      }),
      Animated.spring(scale, {
        toValue: 1,
        speed: 24,
        bounciness: 8,
        useNativeDriver: true,
      }),
    ]).start();
    Animated.sequence([
      Animated.timing(tilt, { toValue: 1, duration: 100, useNativeDriver: true }),
      Animated.timing(tilt, { toValue: -1, duration: 120, useNativeDriver: true }),
      Animated.timing(tilt, { toValue: 0, duration: 110, useNativeDriver: true }),
    ]).start();
    onPress?.();
  };

  const rotate = tilt.interpolate({
    inputRange: [-1, 1],
    outputRange: ['-6deg', '6deg'],
  });

  const outerSize = size + 20;

  return (
    <Pressable
      onPress={handleTap}
      accessibilityRole={onPress ? 'button' : 'image'}
      accessibilityLabel="Roo, your WattleLearn kangaroo guide"
      style={{ alignItems: 'center', justifyContent: 'center' }}
    >
      <Animated.View
        style={[
          styles.halo,
          {
            width: outerSize,
            height: outerSize,
            borderRadius: outerSize / 2,
            backgroundColor: haloColor,
            transform: [{ translateY: floatY }, { scale }, { rotate }],
          },
        ]}
      >
        <View
          style={[
            styles.ring,
            {
              width: size + 6,
              height: size + 6,
              borderRadius: (size + 6) / 2,
              borderColor: ringColor,
            },
          ]}
        >
          <Image
            source={require('../../assets/roo-mascot.png')}
            style={{
              width: size,
              height: size,
              borderRadius: size / 2,
            }}
            resizeMode="cover"
          />
        </View>
      </Animated.View>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  halo: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  ring: {
    borderWidth: 3.5,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFDF8',
    overflow: 'hidden',
  },
});
