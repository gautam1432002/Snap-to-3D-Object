import React from 'react';
import { View, StyleSheet, ViewStyle, StyleProp } from 'react-native';
import { Colors, Radii } from '../constants/theme';

interface PaperSheetProps {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  elevated?: boolean;
}

/**
 * Pure-white elevated sunlit studio card (`#FFFFFF`, `borderRadius: 26`,
 * crisp `1px` specular white rim, and multi-layered `#0F2D55` sky-navy drop shadow).
 */
export function PaperSheet({ children, style, elevated = false }: PaperSheetProps) {
  return (
    <View style={[styles.outerShadow, elevated && styles.outerShadowHigh, style]}>
      <View style={styles.specularRim} pointerEvents="none" />
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  outerShadow: {
    backgroundColor: Colors.white,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.98)',
    padding: 16,
    shadowColor: '#0F2D55',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.12,
    shadowRadius: 20,
    elevation: 7,
    position: 'relative',
  },
  outerShadowHigh: {
    shadowOffset: { width: 0, height: 14 },
    shadowOpacity: 0.16,
    shadowRadius: 24,
    elevation: 10,
  },
  specularRim: {
    position: 'absolute',
    top: 1,
    left: 10,
    right: 10,
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    borderRadius: 99,
  },
});
