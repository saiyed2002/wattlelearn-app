import React, { useRef, useState } from 'react';
import {
  Animated,
  Pressable,
  StyleSheet,
  Text,
  View,
  ViewStyle,
  TextStyle,
} from 'react-native';
import { colors, focusRing, fonts, layout, motion, radius } from '../theme/tokens';
import { motionEasing, usePointerHover, useReducedMotion } from '../theme/motion';

interface TactileButtonProps {
  label: string;
  onPress: () => void;
  bg?: string;
  lipColor?: string;
  textColor?: string;
  icon?: React.ReactNode;
  disabled?: boolean;
  fullWidth?: boolean;
  size?: 'sm' | 'md' | 'lg';
  style?: ViewStyle;
  textStyle?: TextStyle;
  accessibilityLabel?: string;
  testID?: string;
}

export const TactileButton: React.FC<TactileButtonProps> = ({
  label,
  onPress,
  bg = colors.teal,
  lipColor = colors.tealDark,
  textColor = '#FFFFFF',
  icon,
  disabled = false,
  fullWidth = false,
  size = 'md',
  style,
  textStyle,
  accessibilityLabel,
  testID,
}) => {
  const pressed = useRef(new Animated.Value(0)).current;
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const reduced = useReducedMotion();
  const canHover = usePointerHover();

  const lipDepth = size === 'sm' ? 3 : 4;

  const handleIn = () => {
    if (reduced) {
      pressed.setValue(1);
      return;
    }
    Animated.timing(pressed, {
      toValue: 1,
      duration: motion.duration.press,
      easing: motionEasing.easeOut,
      useNativeDriver: true,
    }).start();
  };

  const handleOut = () => {
    if (reduced) {
      pressed.setValue(0);
      return;
    }
    Animated.spring(pressed, {
      toValue: 0,
      ...motion.spring.tactile,
      useNativeDriver: true,
    }).start();
  };

  const translateY = pressed.interpolate({
    inputRange: [0, 1],
    outputRange: [0, lipDepth],
  });

  const scale = pressed.interpolate({
    inputRange: [0, 1],
    outputRange: [1, reduced ? 1 : motion.scale.press],
  });

  const padV = size === 'sm' ? 9 : size === 'lg' ? 15 : 12;
  const padH = size === 'sm' ? 14 : size === 'lg' ? 24 : 20;
  const fontSize = size === 'sm' ? 14 : size === 'lg' ? 17 : 15.5;
  const minHeight = size === 'sm' ? 40 : layout.minTapTarget;

  const effectiveBg = disabled ? '#DDD7C9' : bg;
  const effectiveLip = disabled ? '#C7BFAF' : lipColor;
  const effectiveText = disabled ? '#8E887B' : textColor;

  return (
    <Pressable
      onPress={onPress}
      onPressIn={handleIn}
      onPressOut={handleOut}
      onHoverIn={canHover && !disabled ? () => setHovered(true) : undefined}
      onHoverOut={canHover ? () => setHovered(false) : undefined}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      hitSlop={size === 'sm' ? 4 : undefined}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      accessibilityLabel={accessibilityLabel ?? label}
      testID={testID}
      style={[
        styles.outer,
        fullWidth && { width: '100%' },
        focused && focusRing,
        { borderRadius: size === 'sm' ? radius.md : radius.lg },
        style,
      ]}
    >
      {/* Fixed 3D lip shadow underneath */}
      <View
        style={[
          styles.lip,
          {
            backgroundColor: effectiveLip,
            borderRadius: size === 'sm' ? radius.md : radius.lg,
            top: lipDepth,
          },
        ]}
      />
      <Animated.View
        style={[
          styles.face,
          {
            backgroundColor: effectiveBg,
            borderRadius: size === 'sm' ? radius.md : radius.lg,
            minHeight,
            paddingVertical: padV,
            paddingHorizontal: padH,
            marginBottom: lipDepth,
            opacity: hovered && !disabled ? 0.94 : 1,
            transform: [{ translateY }, { scale }],
          },
        ]}
      >
        {icon ? <View style={styles.iconWrap}>{icon}</View> : null}
        <Text
          numberOfLines={1}
          adjustsFontSizeToFit
          style={[
            styles.label,
            { color: effectiveText, fontSize },
            textStyle,
          ]}
        >
          {label}
        </Text>
      </Animated.View>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  outer: {
    position: 'relative',
    alignSelf: 'flex-start',
  },
  lip: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
  },
  face: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconWrap: {
    marginRight: 8,
  },
  label: {
    fontFamily: fonts.displaySemi,
    letterSpacing: 0.2,
    textAlign: 'center',
    flexShrink: 1,
  },
});
