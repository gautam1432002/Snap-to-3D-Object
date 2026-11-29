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
import { LinearGradient } from 'expo-linear-gradient';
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
 * Claymorphic Pill CTA Button with UI-thread Reanimated spring press physics:
 * - `primary`: Sculpted matte-black `#222B3B -> #0D121C` clay capsule with plump white `→` clay disc
 * - `soft` / `secondary` / `paper`: Sunlit creamy-white clay pill with uniform highlight rim
 * - `teal`: Sculpted royal-blue clay capsule
 * - `danger`: Soft coral clay pill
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

  const gradColors: [string, string] = isPrimary
    ? ['#222B3B', '#0D121C']
    : isTeal
    ? ['#5EA8FF', '#246BFD']
    : isDanger
    ? ['#FFEBEF', '#FFD6DC']
    : ['#FFFFFF', '#EEF5FF'];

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
          !isPrimary && !isTeal && !isDanger && styles.softBorder,
        ]}
      >
        <LinearGradient
          colors={gradColors}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={StyleSheet.absoluteFill}
          pointerEvents="none"
        />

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
            <View style={styles.arrowCircleOuter}>
              <LinearGradient
                colors={['#FFFFFF', '#EAF2FF']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.arrowCircle}
              >
                <ArrowRight size={18} color={Colors.black} strokeWidth={2.5} />
              </LinearGradient>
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
    backgroundColor: '#0D121C',
    shadowColor: '#090D16',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.34,
    shadowRadius: 18,
    elevation: 11,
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
    elevation: 9,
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
    position: 'relative',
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
  softBorder: {
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.96)',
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
  arrowCircleOuter: {
    width: 38,
    height: 38,
    borderRadius: 19,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.25,
    shadowRadius: 5,
    elevation: 4,
  },
  arrowCircle: {
    flex: 1,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#FFFFFF',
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
