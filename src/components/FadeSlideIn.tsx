import React, { useEffect, useRef } from 'react';
import { Animated, ViewStyle } from 'react-native';
import { motion } from '../theme/tokens';
import { motionEasing, useReducedMotion } from '../theme/motion';
import { useSurfaceTheme } from '../theme/surfaceMode';

interface FadeSlideInProps {
  delay?: number;
  distance?: number;
  duration?: number;
  style?: ViewStyle;
  children: React.ReactNode;
}

/**
 * Staggered micro-entrance animation using ease-out tokens.
 * Drops positional movement when reduced motion is enabled or in assessment mode.
 */
export const FadeSlideIn: React.FC<FadeSlideInProps> = ({
  delay = 0,
  distance = 12,
  duration = motion.duration.card,
  style,
  children,
}) => {
  const progress = useRef(new Animated.Value(0)).current;
  const reduced = useReducedMotion();
  const surface = useSurfaceTheme();

  const skipOffset = reduced || surface.mode === 'assessment';
  const effectiveDuration = skipOffset ? motion.duration.popover : Math.min(duration, 260);
  const effectiveDistance = skipOffset ? 0 : distance;

  useEffect(() => {
    progress.setValue(0);
    Animated.timing(progress, {
      toValue: 1,
      duration: effectiveDuration,
      delay: skipOffset ? 0 : delay,
      easing: motionEasing.easeOut,
      useNativeDriver: true,
    }).start();
  }, [delay, effectiveDuration, skipOffset, progress]);

  return (
    <Animated.View
      style={[
        style,
        {
          opacity: progress,
          transform: [
            {
              translateY: progress.interpolate({
                inputRange: [0, 1],
                outputRange: [effectiveDistance, 0],
              }),
            },
          ],
        },
      ]}
    >
      {children}
    </Animated.View>
  );
};
