import React, { useId } from 'react';
import { View, StyleSheet, ViewStyle, useWindowDimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, {
  Extrapolation,
  interpolate,
  SharedValue,
  useAnimatedStyle,
  useSharedValue,
} from 'react-native-reanimated';
import Svg, {
  Defs,
  RadialGradient,
  LinearGradient as SvgLinearGradient,
  Stop,
  Path,
  Ellipse,
  G,
} from 'react-native-svg';
import { Colors } from '../constants/theme';

interface CuttingMatBackgroundProps {
  children: React.ReactNode;
  style?: ViewStyle;
  showTopRuler?: boolean;
  /** Continuous page index (`0..3`) driven by the horizontal panoramic pager. */
  scrollProgress?: SharedValue<number>;
}

/**
 * Scrollable Multi-Layer 3D Clay Diorama Backdrop:
 * - Crossfaded 4-page sky-tint gradients (Home -> Packs -> Vault -> Setup) on native UI thread
 * - Puffy 3D clay clouds (`RadialGradient` white-to-pale-sky volume) (~0.22x)
 * - Sunlit sculpted clay rolling mint hills (`LinearGradient` top-to-bottom fills) (~0.45x & ~0.75x)
 * - Hardware-cached (`renderToHardwareTextureAndroid` / `shouldRasterizeIOS`) for 60–120 FPS glide
 */
export function CuttingMatBackground({
  children,
  style,
  scrollProgress,
}: CuttingMatBackgroundProps) {
  const { width: screenWidth } = useWindowDimensions();
  const fallbackProgress = useSharedValue(0);
  const progress = scrollProgress ?? fallbackProgress;
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');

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

      {/* Slow Parallax 3D Puffy Clay Clouds (~0.22x) */}
      <Animated.View
        renderToHardwareTextureAndroid
        shouldRasterizeIOS
        style={[styles.cloudsLayer, { width: cloudWidth }, cloudParallaxStyle]}
        pointerEvents="none"
      >
        <Svg width={cloudWidth} height={195} viewBox="0 0 800 195" preserveAspectRatio="none">
          <Defs>
            <RadialGradient id={`cloud_${uid}`} cx="35%" cy="28%" r="72%">
              <Stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.95" />
              <Stop offset="65%" stopColor="#F0F8FF" stopOpacity="0.82" />
              <Stop offset="100%" stopColor="#C8E6FF" stopOpacity="0.58" />
            </RadialGradient>
          </Defs>

          <G opacity={0.86}>
            <Ellipse cx="96" cy="58" rx="56" ry="23" fill={`url(#cloud_${uid})`} />
            <Ellipse cx="132" cy="48" rx="34" ry="21" fill={`url(#cloud_${uid})`} />
            <Ellipse cx="64" cy="60" rx="29" ry="16" fill={`url(#cloud_${uid})`} />
          </G>
          <G opacity={0.76}>
            <Ellipse cx="315" cy="86" rx="58" ry="22" fill={`url(#cloud_${uid})`} />
            <Ellipse cx="278" cy="78" rx="36" ry="18" fill={`url(#cloud_${uid})`} />
            <Ellipse cx="352" cy="88" rx="28" ry="15" fill={`url(#cloud_${uid})`} />
          </G>
          <G opacity={0.72}>
            <Ellipse cx="515" cy="46" rx="50" ry="18" fill={`url(#cloud_${uid})`} />
            <Ellipse cx="548" cy="50" rx="31" ry="14" fill={`url(#cloud_${uid})`} />
          </G>
          <G opacity={0.84}>
            <Ellipse cx="705" cy="78" rx="62" ry="24" fill={`url(#cloud_${uid})`} />
            <Ellipse cx="668" cy="72" rx="37" ry="18" fill={`url(#cloud_${uid})`} />
            <Ellipse cx="746" cy="82" rx="29" ry="14" fill={`url(#cloud_${uid})`} />
          </G>
        </Svg>
      </Animated.View>

      {/* Medium Parallax Far Clay Meadow Hills (~0.45x) */}
      <Animated.View
        renderToHardwareTextureAndroid
        shouldRasterizeIOS
        style={[styles.hillsLayer, { width: farHillWidth }, farHillParallaxStyle]}
        pointerEvents="none"
      >
        <Svg width={farHillWidth} height={198} viewBox="0 0 1100 198" preserveAspectRatio="none">
          <Defs>
            <SvgLinearGradient id={`farhill_${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
              <Stop offset="0%" stopColor="#CCFAD2" />
              <Stop offset="55%" stopColor={Colors.hillLight} />
              <Stop offset="100%" stopColor="#8EE89C" />
            </SvgLinearGradient>
          </Defs>
          <Path
            d="M0,84 C115,24 235,108 360,54 C485,0 605,94 740,46 C875,-2 985,84 1100,48 L1100,198 L0,198 Z"
            fill={`url(#farhill_${uid})`}
          />
        </Svg>
      </Animated.View>

      {/* Faster Parallax Foreground Clay Hills (~0.75x) */}
      <Animated.View
        renderToHardwareTextureAndroid
        shouldRasterizeIOS
        style={[styles.hillsLayer, { width: nearHillWidth }, nearHillParallaxStyle]}
        pointerEvents="none"
      >
        <Svg width={nearHillWidth} height={178} viewBox="0 0 1400 178" preserveAspectRatio="none">
          <Defs>
            <SvgLinearGradient id={`nearhill_${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
              <Stop offset="0%" stopColor="#A6F4B4" />
              <Stop offset="52%" stopColor={Colors.hillMain} />
              <Stop offset="100%" stopColor="#63CE78" />
            </SvgLinearGradient>
          </Defs>
          <Path
            d="M0,96 C125,52 245,122 390,74 C535,26 655,108 810,64 C965,20 1105,110 1255,66 C1320,48 1365,58 1400,72 L1400,178 L0,178 Z"
            fill={`url(#nearhill_${uid})`}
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
    height: 195,
  },
  hillsLayer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    height: 198,
  },
});
