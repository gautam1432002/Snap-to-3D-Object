import React from 'react';
import { View, StyleSheet, ViewStyle, useWindowDimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, {
  Extrapolation,
  interpolate,
  SharedValue,
  useAnimatedStyle,
  useSharedValue,
} from 'react-native-reanimated';
import Svg, { Path, Ellipse, G } from 'react-native-svg';
import { Colors } from '../constants/theme';

interface CuttingMatBackgroundProps {
  children: React.ReactNode;
  style?: ViewStyle;
  showTopRuler?: boolean;
  /** Continuous page index (`0..3`) driven by the horizontal panoramic pager. */
  scrollProgress?: SharedValue<number>;
}

/**
 * Scrollable Multi-Layer Parallax Sunlit World:
 * - Crossfaded 4-page sky-tint gradients (Home -> Packs -> Vault -> Setup) on native UI thread
 * - Hardware-cached (`renderToHardwareTextureAndroid` / `shouldRasterizeIOS`) SVG layers:
 *   - Slow clouds (~0.22x)
 *   - Medium far rolling mint hills (~0.45x)
 *   - Fast foreground rolling hills with light-green highlights (~0.75x)
 */
export function CuttingMatBackground({
  children,
  style,
  scrollProgress,
}: CuttingMatBackgroundProps) {
  const { width: screenWidth } = useWindowDimensions();
  const fallbackProgress = useSharedValue(0);
  const progress = scrollProgress ?? fallbackProgress;

  // Crossfade opacity styles for pages 1, 2, 3 over base page 0
  const skyPage1Style = useAnimatedStyle(() => ({
    opacity: interpolate(progress.value, [0, 1, 2], [0, 1, 0], Extrapolation.CLAMP),
  }));
  const skyPage2Style = useAnimatedStyle(() => ({
    opacity: interpolate(progress.value, [1, 2, 3], [0, 1, 0], Extrapolation.CLAMP),
  }));
  const skyPage3Style = useAnimatedStyle(() => ({
    opacity: interpolate(progress.value, [2, 3], [0, 1], Extrapolation.CLAMP),
  }));

  const cloudWidth = screenWidth * 1.85;
  const farHillWidth = screenWidth * 2.55;
  const nearHillWidth = screenWidth * 3.45;

  const cloudParallaxStyle = useAnimatedStyle(() => {
    const p = Math.max(0, Math.min(3, progress.value));
    return {
      transform: [{ translateX: -p * screenWidth * 0.22 }],
    };
  });

  const farHillParallaxStyle = useAnimatedStyle(() => {
    const p = Math.max(0, Math.min(3, progress.value));
    return {
      transform: [{ translateX: -p * screenWidth * 0.45 }],
    };
  });

  const nearHillParallaxStyle = useAnimatedStyle(() => {
    const p = Math.max(0, Math.min(3, progress.value));
    return {
      transform: [{ translateX: -p * screenWidth * 0.75 }],
    };
  });

  return (
    <View style={[styles.container, style]}>
      {/* Page 0 Sky Base: Bright Sunlit Sky Blue */}
      <LinearGradient
        colors={[Colors.skyTop, Colors.skyMid, Colors.skyLow, Colors.meadowTint]}
        locations={[0, 0.34, 0.72, 1]}
        style={StyleSheet.absoluteFill}
      />

      {/* Page 1 Sky Overlay: Crisp Aqua Sky (Packs) */}
      <Animated.View style={[StyleSheet.absoluteFill, skyPage1Style]} pointerEvents="none">
        <LinearGradient
          colors={['#38D3F8', '#BFF4FA', '#EEFCFF', '#E4FAEF']}
          locations={[0, 0.34, 0.72, 1]}
          style={StyleSheet.absoluteFill}
        />
      </Animated.View>

      {/* Page 2 Sky Overlay: Soft Lavender-Sky Twilight (Vault) */}
      <Animated.View style={[StyleSheet.absoluteFill, skyPage2Style]} pointerEvents="none">
        <LinearGradient
          colors={['#7C9EFF', '#D8D4FF', '#F4F2FF', '#E6F7F0']}
          locations={[0, 0.34, 0.72, 1]}
          style={StyleSheet.absoluteFill}
        />
      </Animated.View>

      {/* Page 3 Sky Overlay: Serene Mint-Blue Horizon (Setup) */}
      <Animated.View style={[StyleSheet.absoluteFill, skyPage3Style]} pointerEvents="none">
        <LinearGradient
          colors={['#4FD1C5', '#C4F5EB', '#F0FDFA', '#E4F9EC']}
          locations={[0, 0.34, 0.72, 1]}
          style={StyleSheet.absoluteFill}
        />
      </Animated.View>

      {/* Slow Parallax Clouds (~0.22x) — Cached as GPU Texture */}
      <Animated.View
        renderToHardwareTextureAndroid
        shouldRasterizeIOS
        style={[styles.cloudsLayer, { width: cloudWidth }, cloudParallaxStyle]}
        pointerEvents="none"
      >
        <Svg width={cloudWidth} height={190} viewBox="0 0 800 190" preserveAspectRatio="none">
          <G opacity={0.44}>
            <Ellipse cx="95" cy="56" rx="58" ry="22" fill="#FFFFFF" />
            <Ellipse cx="132" cy="50" rx="36" ry="20" fill="#FFFFFF" />
            <Ellipse cx="62" cy="60" rx="30" ry="15" fill="#FFFFFF" />
          </G>
          <G opacity={0.34}>
            <Ellipse cx="315" cy="86" rx="60" ry="22" fill="#FFFFFF" />
            <Ellipse cx="278" cy="80" rx="38" ry="18" fill="#FFFFFF" />
            <Ellipse cx="352" cy="90" rx="28" ry="14" fill="#FFFFFF" />
          </G>
          <G opacity={0.32}>
            <Ellipse cx="515" cy="44" rx="52" ry="18" fill="#FFFFFF" />
            <Ellipse cx="548" cy="48" rx="32" ry="14" fill="#FFFFFF" />
          </G>
          <G opacity={0.4}>
            <Ellipse cx="705" cy="78" rx="64" ry="24" fill="#FFFFFF" />
            <Ellipse cx="668" cy="74" rx="38" ry="18" fill="#FFFFFF" />
            <Ellipse cx="746" cy="82" rx="30" ry="14" fill="#FFFFFF" />
          </G>
        </Svg>
      </Animated.View>

      {/* Medium Parallax Far Meadow Hills (~0.45x) — Cached as GPU Texture */}
      <Animated.View
        renderToHardwareTextureAndroid
        shouldRasterizeIOS
        style={[styles.hillsLayer, { width: farHillWidth }, farHillParallaxStyle]}
        pointerEvents="none"
      >
        <Svg width={farHillWidth} height={196} viewBox="0 0 1100 196" preserveAspectRatio="none">
          <Path
            d="M0,84 C115,24 235,108 360,54 C485,0 605,94 740,46 C875,-2 985,84 1100,48 L1100,196 L0,196 Z"
            fill={Colors.hillLight}
          />
        </Svg>
      </Animated.View>

      {/* Faster Parallax Foreground Hills (~0.75x) — Cached as GPU Texture */}
      <Animated.View
        renderToHardwareTextureAndroid
        shouldRasterizeIOS
        style={[styles.hillsLayer, { width: nearHillWidth }, nearHillParallaxStyle]}
        pointerEvents="none"
      >
        <Svg width={nearHillWidth} height={175} viewBox="0 0 1400 175" preserveAspectRatio="none">
          <Path
            d="M0,96 C125,52 245,122 390,74 C535,26 655,108 810,64 C965,20 1105,110 1255,66 C1320,48 1365,58 1400,72 L1400,175 L0,175 Z"
            fill={Colors.hillMain}
          />
          <Path
            d="M0,96 C125,52 245,122 390,74 C535,26 655,108 810,64 C965,20 1105,110 1255,66 C1320,48 1365,58 1400,72"
            fill="none"
            stroke="#A5F2B4"
            strokeWidth={4}
            opacity={0.75}
          />
        </Svg>
      </Animated.View>

      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.skyMid,
    overflow: 'hidden',
  },
  cloudsLayer: {
    position: 'absolute',
    top: 10,
    left: 0,
    height: 190,
  },
  hillsLayer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    height: 196,
  },
});
