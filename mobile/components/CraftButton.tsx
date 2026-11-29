import React from 'react';
import {
  Pressable,
  Text,
  View,
  StyleSheet,
  ViewStyle,
  TextStyle,
  ActivityIndicator,
  StyleProp,
} from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { ArrowRight } from 'lucide-react-native';
import { Colors, Shadows } from '../constants/theme';

export type CraftButtonVariant =
  | 'primary'
  | 'secondary'
  | 'soft'
  | 'paper'
  | 'teal'
  | 'alt'
  | 'danger';

interface CraftButtonProps {
  title: string;
  onPress: () => void;
  variant?: CraftButtonVariant;
  small?: boolean;
  disabled?: boolean;
  loading?: boolean;
  icon?: React.ReactNode;
  showArrowBadge?: boolean;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
}

const PRESS_SPRING = { damping: 16, stiffness: 260, mass: 0.7 };

/**
 * Sunlit tactile pill CTA with two-layer Android elevation + UI-thread Reanimated spring press physics.
 * Uses uniform borders and clean pill fills with zero stray Android hairlines.
 */
export function CraftButton({
  title,
  onPress,
  variant = 'primary',
  small = false,
  disabled = false,
  loading = false,
  icon,
  showArrowBadge,
  style,
  textStyle,
}: CraftButtonProps) {
  const pressed = useSharedValue(0);

  const animStyle = useAnimatedStyle(() => {
    const scale = 1 - pressed.value * 0.035;
    const translateY = pressed.value * 2;
    return {
      transform: [{ scale }, { translateY }],
    };
  });

  const isPrimary = variant === 'primary';
  const isDanger = variant === 'danger';
  const isTeal = variant === 'teal';
  const showCircleArrow = showArrowBadge ?? (isPrimary && !small && !loading);

  const outerShadowStyle = isPrimary
    ? styles.primaryOuterShadow
    : isDanger
    ? styles.dangerOuterShadow
    : isTeal
    ? styles.tealOuterShadow
    : styles.softOuterShadow;

  const innerSurfaceStyle = isPrimary
    ? styles.primarySurface
    : isDanger
    ? styles.dangerSurface
    : isTeal
    ? styles.tealSurface
    : styles.softSurface;

  const textColorStyle =
    isPrimary || isTeal
      ? styles.textWhite
      : isDanger
      ? styles.textDanger
      : styles.textInk;

  const isDisabled = disabled || loading;

  const handlePressIn = () => {
    if (isDisabled) return;
    pressed.value = withSpring(1, PRESS_SPRING);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
  };

  const handlePressOut = () => {
    pressed.value = withSpring(0, PRESS_SPRING);
  };

  return (
    <Animated.View style={[outerShadowStyle, isDisabled && styles.disabled, style, animStyle]}>
      <Pressable
        onPress={onPress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        disabled={isDisabled}
        style={[
          styles.innerBase,
          small && styles.small,
          showCircleArrow && styles.baseWithArrow,
          innerSurfaceStyle,
        ]}
      >
        {loading ? (
          <ActivityIndicator
            size="small"
            color={isPrimary || isTeal ? '#FFFFFF' : isDanger ? Colors.dangerText : Colors.ink}
          />
        ) : showCircleArrow ? (
          <View style={styles.arrowLayout}>
            <View style={{ width: 38 }} />
            <View style={styles.centerLabelWrap}>
              {icon}
              <Text
                style={[styles.text, small && styles.textSmall, textColorStyle, textStyle]}
                numberOfLines={1}
              >
                {title}
              </Text>
            </View>
            <View style={styles.arrowCircle}>
              <ArrowRight size={18} color={Colors.black} strokeWidth={2.5} />
            </View>
          </View>
        ) : (
          <>
            {icon}
            <Text
              style={[styles.text, small && styles.textSmall, textColorStyle, textStyle]}
              numberOfLines={1}
            >
              {title}
            </Text>
          </>
        )}
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  primaryOuterShadow: {
    borderRadius: 999,
    backgroundColor: Colors.black,
    shadowColor: '#090D16',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.34,
    shadowRadius: 18,
    elevation: 10,
  },
  softOuterShadow: {
    borderRadius: 999,
    backgroundColor: Colors.white,
    ...Shadows.pill,
  },
  tealOuterShadow: {
    borderRadius: 999,
    backgroundColor: Colors.fold,
    ...Shadows.hero,
    elevation: 8,
  },
  dangerOuterShadow: {
    borderRadius: 999,
    backgroundColor: Colors.dangerBg,
    ...Shadows.pill,
    elevation: 3,
  },
  innerBase: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    minHeight: 52,
    paddingVertical: 12,
    paddingHorizontal: 18,
    borderRadius: 999,
    overflow: 'hidden',
  },
  baseWithArrow: {
    paddingVertical: 7,
    paddingLeft: 12,
    paddingRight: 7,
  },
  small: {
    minHeight: 40,
    paddingVertical: 8,
    paddingHorizontal: 14,
  },
  primarySurface: {
    backgroundColor: Colors.black,
  },
  softSurface: {
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: Colors.softSkyBorder,
  },
  tealSurface: {
    backgroundColor: Colors.fold,
  },
  dangerSurface: {
    backgroundColor: Colors.dangerBg,
  },
  disabled: {
    opacity: 0.52,
  },
  arrowLayout: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  centerLabelWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  arrowCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: Colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.22,
    shadowRadius: 4,
    elevation: 3,
  },
  text: {
    fontSize: 15,
    fontWeight: '800',
  },
  textSmall: {
    fontSize: 13,
  },
  textWhite: {
    color: Colors.white,
  },
  textInk: {
    color: Colors.ink,
  },
  textDanger: {
    color: Colors.dangerText,
  },
});
