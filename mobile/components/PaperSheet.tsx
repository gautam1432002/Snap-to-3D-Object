import React from 'react';
import { View, StyleSheet, ViewStyle, StyleProp } from 'react-native';
import { Colors, Radii, Shadows } from '../constants/theme';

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

/**
 * Two-Layer Android/iOS Depth Card:
 * - Outer opaque white shell casts `Shadows.card` (zero `overflow: 'hidden'`, never clips elevation)
 * - Inner clipped container renders crisp `1px` white top specular highlight + `2.5px` bottom lip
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
  const radius = typeof flat.borderRadius === 'number' ? flat.borderRadius : Radii.lg;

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
        <View style={styles.topSpecular} pointerEvents="none" />
        {children}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  outerShadow: {
    backgroundColor: Colors.white,
    borderRadius: Radii.lg,
    ...Shadows.card,
  },
  outerShadowHigh: {
    elevation: 10,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.16,
    shadowRadius: 20,
  },
  innerClip: {
    overflow: 'hidden',
    backgroundColor: Colors.white,
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 1)',
    borderLeftWidth: 1,
    borderLeftColor: 'rgba(255, 255, 255, 0.96)',
    borderRightWidth: 1,
    borderRightColor: 'rgba(255, 255, 255, 0.96)',
    borderBottomWidth: 2.5,
    borderBottomColor: Colors.paperBottomLip,
    position: 'relative',
  },
  topSpecular: {
    position: 'absolute',
    top: 0,
    left: 14,
    right: 14,
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.98)',
  },
  flexOne: {
    flex: 1,
  },
});
