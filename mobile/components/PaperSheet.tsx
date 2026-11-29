import React from 'react';
import { View, StyleSheet, ViewStyle, StyleProp } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Colors, Shadows } from '../constants/theme';

interface PaperSheetProps {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  elevated?: boolean;
}

const INNER_STYLE_KEYS = new Set<keyof ViewStyle>([
  'padding',
  'paddingTop',
  'paddingBottom',
  'paddingLeft',
  'paddingRight',
  'paddingHorizontal',
  'paddingVertical',
  'paddingStart',
  'paddingEnd',
  'flexDirection',
  'flexWrap',
  'alignItems',
  'justifyContent',
  'alignContent',
  'gap',
  'rowGap',
  'columnGap',
]);

const CLAY_RADIUS = 28;

/**
 * 3D Claymorphic Two-Layer Cushion Card:
 * - Outer opaque shell casts `Shadows.card` (zero `overflow: 'hidden'`)
 * - Inner clipped cushion uses a soft `#FFFFFF -> #F3F8FF` clay gradient with uniform `1.5px` rim
 */
export function PaperSheet({ children, style, elevated = false }: PaperSheetProps) {
  const flat = (StyleSheet.flatten(style) || {}) as ViewStyle;
  const outerOverrides: ViewStyle = {};
  const innerOverrides: ViewStyle = {};

  Object.keys(flat).forEach((rawKey) => {
    const k = rawKey as keyof ViewStyle;
    const val = flat[k];
    if (val === undefined) return;
    if (INNER_STYLE_KEYS.has(k)) {
      (innerOverrides as Record<string, unknown>)[k] = val;
    } else {
      (outerOverrides as Record<string, unknown>)[k] = val;
    }
  });

  const stretchInner = flat.flex !== undefined || flat.height !== undefined;
  const radius = typeof flat.borderRadius === 'number' ? flat.borderRadius : CLAY_RADIUS;

  return (
    <View
      style={[
        styles.outerShadow,
        elevated && styles.outerShadowHigh,
        outerOverrides,
        { borderRadius: radius },
      ]}
    >
      <View
        style={[
          styles.innerClip,
          { borderRadius: radius },
          stretchInner && styles.flexOne,
          innerOverrides,
        ]}
      >
        {!flat.backgroundColor && (
          <LinearGradient
            colors={['#FFFFFF', '#F3F8FF']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={StyleSheet.absoluteFill}
            pointerEvents="none"
          />
        )}
        {children}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  outerShadow: {
    backgroundColor: Colors.white,
    borderRadius: CLAY_RADIUS,
    ...Shadows.card,
  },
  outerShadowHigh: {
    elevation: 11,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.16,
    shadowRadius: 22,
  },
  innerClip: {
    overflow: 'hidden',
    backgroundColor: Colors.white,
    padding: 16,
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.96)',
  },
  flexOne: {
    flex: 1,
  },
});
