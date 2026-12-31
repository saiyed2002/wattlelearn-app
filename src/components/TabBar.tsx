import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  LayoutChangeEvent,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Home, Compass, Feather, Trophy, ShieldCheck } from 'lucide-react-native';
import { TabRoute } from '../types';
import { colors, focusRing, fonts, layout, MAX_CONTENT_WIDTH, motion, radius, shadows } from '../theme/tokens';
import { motionEasing, usePointerHover, useReducedMotion } from '../theme/motion';

interface TabBarProps {
  active: TabRoute;
  onSelect: (tab: TabRoute) => void;
  mistakeCount?: number;
}

const ITEMS: { key: TabRoute; label: string; Icon: any }[] = [
  { key: 'home', label: 'Quest', Icon: Home },
  { key: 'practice', label: 'Practice', Icon: Compass },
  { key: 'write', label: 'Write', Icon: Feather },
  { key: 'progress', label: 'Progress', Icon: Trophy },
  { key: 'parents', label: 'Parents', Icon: ShieldCheck },
];

export const TabBar: React.FC<TabBarProps> = ({ active, onSelect, mistakeCount = 0 }) => {
  const [barWidth, setBarWidth] = useState(0);
  const [hoveredKey, setHoveredKey] = useState<TabRoute | null>(null);
  const [focusedKey, setFocusedKey] = useState<TabRoute | null>(null);
  const activeIdx = Math.max(0, ITEMS.findIndex((i) => i.key === active));
  const slideX = useRef(new Animated.Value(0)).current;
  const reduced = useReducedMotion();
  const canHover = usePointerHover();

  const horizontalPad = 8;
  const innerWidth = Math.max(0, barWidth - horizontalPad * 2);
  const slotWidth = innerWidth > 0 ? innerWidth / ITEMS.length : 0;

  useEffect(() => {
    if (slotWidth <= 0) return;
    const target = activeIdx * slotWidth;
    if (reduced) {
      slideX.setValue(target);
      return;
    }
    Animated.timing(slideX, {
      toValue: target,
      duration: motion.duration.dropdown,
      easing: motionEasing.easeOut,
      useNativeDriver: true,
    }).start();
  }, [activeIdx, slotWidth, reduced, slideX]);

  const onLayout = (e: LayoutChangeEvent) => {
    setBarWidth(e.nativeEvent.layout.width);
  };

  return (
    <View style={styles.outer} pointerEvents="box-none">
      <View style={styles.shell} onLayout={onLayout}>
        {/* Animated sliding pill indicator */}
        {slotWidth > 0 && (
          <Animated.View
            pointerEvents="none"
            style={[
              styles.indicator,
              {
                width: slotWidth - 6,
                left: horizontalPad + 3,
                transform: [{ translateX: slideX }],
              },
            ]}
          />
        )}

        {ITEMS.map(({ key, label, Icon }) => {
          const isActive = active === key;
          const isHovered = canHover && hoveredKey === key && !isActive;
          const isFocused = focusedKey === key;
          return (
            <Pressable
              key={key}
              onPress={() => onSelect(key)}
              onHoverIn={canHover ? () => setHoveredKey(key) : undefined}
              onHoverOut={canHover ? () => setHoveredKey(null) : undefined}
              onFocus={() => setFocusedKey(key)}
              onBlur={() => setFocusedKey(null)}
              style={({ pressed }) => [
                styles.item,
                isHovered && styles.itemHovered,
                isFocused && focusRing,
                pressed && { opacity: 0.8 },
              ]}
              accessibilityRole="tab"
              accessibilityState={{ selected: isActive }}
              accessibilityLabel={label}
            >
              <View style={styles.iconBox}>
                <Icon
                  size={20}
                  color={isActive ? colors.tealDark : colors.inkMuted}
                  strokeWidth={isActive ? 2.6 : 2}
                />
                {key === 'progress' && mistakeCount > 0 && (
                  <View style={styles.dot} />
                )}
              </View>
              <Text
                numberOfLines={1}
                style={[styles.label, isActive && styles.labelActive]}
              >
                {label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  outer: {
    backgroundColor: 'transparent',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingTop: 4,
    paddingBottom: 8,
  },
  shell: {
    width: '100%',
    maxWidth: MAX_CONTENT_WIDTH - 16,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 253, 249, 0.96)',
    borderRadius: radius.xl + 4,
    borderWidth: 1.5,
    borderColor: colors.border,
    paddingHorizontal: 8,
    paddingVertical: 7,
    position: 'relative',
    ...shadows.floating,
  },
  indicator: {
    position: 'absolute',
    top: 6,
    bottom: 6,
    borderRadius: radius.lg + 2,
    backgroundColor: colors.tealLight,
    borderWidth: 1,
    borderColor: '#C2E6DF',
  },
  item: {
    flex: 1,
    minHeight: layout.minTapTarget,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 5,
    borderRadius: radius.lg,
    zIndex: 1,
  },
  itemHovered: {
    backgroundColor: 'rgba(13, 122, 110, 0.06)',
  },
  iconBox: {
    position: 'relative',
  },
  dot: {
    position: 'absolute',
    right: -4,
    top: -2,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.conventions,
    borderWidth: 1.5,
    borderColor: colors.surface,
  },
  label: {
    fontFamily: fonts.bodyBold,
    fontSize: 10.5,
    color: colors.inkMuted,
    marginTop: 2,
  },
  labelActive: {
    color: colors.tealDark,
    fontFamily: fonts.bodyExtra,
  },
});
