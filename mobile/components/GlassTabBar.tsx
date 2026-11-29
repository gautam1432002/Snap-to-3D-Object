import React, { useMemo, useRef, useState } from 'react';
import {
  View,
  StyleSheet,
  PanResponder,
  Pressable,
  LayoutChangeEvent,
} from 'react-native';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, {
  Extrapolation,
  interpolate,
  SharedValue,
  useAnimatedStyle,
  useDerivedValue,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import {
  Home,
  Package,
  Archive,
  SlidersHorizontal,
  Camera,
} from 'lucide-react-native';
import { Colors, Shadows } from '../constants/theme';

export interface DockTabConfig {
  key: 'home' | 'packs' | 'vault' | 'setup';
  label: string;
  renderIcon: (color: string) => React.ReactNode;
}

export const DOCK_TABS: DockTabConfig[] = [
  {
    key: 'home',
    label: 'Home',
    renderIcon: (c) => <Home size={19} color={c} strokeWidth={2.35} />,
  },
  {
    key: 'packs',
    label: 'Packs',
    renderIcon: (c) => <Package size={19} color={c} strokeWidth={2.35} />,
  },
  {
    key: 'vault',
    label: 'Vault',
    renderIcon: (c) => <Archive size={19} color={c} strokeWidth={2.35} />,
  },
  {
    key: 'setup',
    label: 'Setup',
    renderIcon: (c) => <SlidersHorizontal size={19} color={c} strokeWidth={2.35} />,
  },
];

const DROP_SPRING = { damping: 16, stiffness: 210, mass: 0.75 };
const LIFT_SPRING = { damping: 14, stiffness: 260 };

function clamp(val: number, min: number, max: number): number {
  'worklet';
  return Math.max(min, Math.min(max, val));
}

function LiquidTabSlot({
  tab,
  index,
  visualProgress,
}: {
  tab: DockTabConfig;
  index: number;
  visualProgress: SharedValue<number>;
}) {
  const proximity = useDerivedValue(() => {
    const dist = Math.min(1, Math.abs(visualProgress.value - index));
    return 1 - dist;
  });

  const iconWrapStyle = useAnimatedStyle(() => {
    const p = proximity.value;
    return {
      transform: [
        { translateY: interpolate(p, [0, 1], [0, -3.5], Extrapolation.CLAMP) },
        { scale: interpolate(p, [0, 1], [1, 1.04], Extrapolation.CLAMP) },
      ],
    };
  });

  const inactiveIconOpacity = useAnimatedStyle(() => ({
    opacity: interpolate(proximity.value, [0.25, 0.72], [1, 0], Extrapolation.CLAMP),
  }));

  const activeIconOpacity = useAnimatedStyle(() => ({
    opacity: interpolate(proximity.value, [0.25, 0.72], [0, 1], Extrapolation.CLAMP),
  }));

  const labelStyle = useAnimatedStyle(() => {
    const p = proximity.value;
    return {
      opacity: interpolate(p, [0.48, 0.9], [0, 1], Extrapolation.CLAMP),
      transform: [
        { scale: interpolate(p, [0.45, 1], [0.76, 1], Extrapolation.CLAMP) },
        { translateY: interpolate(p, [0.45, 1], [3, 0], Extrapolation.CLAMP) },
      ],
    };
  });

  return (
    <View style={styles.tabSlot}>
      <Animated.View style={[styles.iconStack, iconWrapStyle]}>
        <Animated.View style={[styles.iconLayer, inactiveIconOpacity]}>
          {tab.renderIcon('#475569')}
        </Animated.View>
        <Animated.View style={[styles.iconLayer, activeIconOpacity]}>
          {tab.renderIcon(Colors.white)}
        </Animated.View>
      </Animated.View>

      <Animated.Text numberOfLines={1} style={[styles.activeOnlyLabel, labelStyle]}>
        {tab.label}
      </Animated.Text>
    </View>
  );
}

export interface GlassTabBarProps {
  /** Continuous page index (`0..3`) synchronized with horizontal ScrollView animations. */
  scrollProgress: SharedValue<number>;
  /** Shared UI-thread lock (`1` while dock owns pointer position; cleared when glide ends). */
  isDockControlledSV: SharedValue<number>;
  /** Target index (`0..3`) when dock initiated navigation. */
  dockTargetIdxSV: SharedValue<number>;
  /** Called once on tap or drop-release to trigger one smooth animated page glide. */
  onSelectTab: (index: number) => void;
}

/**
 * True iOS Free-Drag → Drop-to-Navigate Liquid Glass Dock + Black Circular Camera Orb:
 * - Non-blocking bottom atmospheric scrim + multi-layer drop-shadow halo behind dock & orb
 * - Zero stray hairline views or mismatched per-side borders on Android
 * - Dragging moves ONLY the dark pointer freely; dropping glides to the selected page
 */
export function GlassTabBar({
  scrollProgress,
  isDockControlledSV,
  dockTargetIdxSV,
  onSelectTab,
}: GlassTabBarProps) {
  const insets = useSafeAreaInsets();
  const router = useRouter();

  const [rowWidth, setRowWidth] = useState(0);
  const rowWidthRef = useRef(0);
  const grantXRef = useRef(0);
  const hasDraggedRef = useRef(false);
  const lastHapticIdxRef = useRef(-1);

  const onSelectTabRef = useRef(onSelectTab);
  onSelectTabRef.current = onSelectTab;

  const pointerProgressSV = useSharedValue(0);
  const isDraggingSV = useSharedValue(0);
  const dragLiftSV = useSharedValue(0);
  const cameraScale = useSharedValue(1);

  const visualProgress = useDerivedValue(() => {
    if (isDraggingSV.value === 1 || isDockControlledSV.value === 1) {
      return pointerProgressSV.value;
    }
    return scrollProgress.value;
  });

  const tabWidth = rowWidth > 0 ? rowWidth / DOCK_TABS.length : 0;

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: (_, gs) => Math.abs(gs.dx) > 4,
        onPanResponderTerminationRequest: () => false,
        onPanResponderGrant: (evt) => {
          const w = rowWidthRef.current;
          const x = clamp(evt.nativeEvent.locationX, 0, Math.max(1, w));
          grantXRef.current = x;
          hasDraggedRef.current = false;
          if (w > 0) {
            const tw = w / DOCK_TABS.length;
            lastHapticIdxRef.current = clamp(Math.floor(x / tw), 0, DOCK_TABS.length - 1);
          }
        },
        onPanResponderMove: (_, gs) => {
          const w = rowWidthRef.current;
          if (w <= 0) return;
          const tw = w / DOCK_TABS.length;

          if (!hasDraggedRef.current && Math.abs(gs.dx) > 6) {
            hasDraggedRef.current = true;
            isDraggingSV.value = 1;
            isDockControlledSV.value = 1;
            const startProg = clamp(
              (grantXRef.current - tw * 0.5) / tw,
              0,
              DOCK_TABS.length - 1
            );
            pointerProgressSV.value = startProg;
            dragLiftSV.value = withSpring(1, LIFT_SPRING);
          }

          if (hasDraggedRef.current) {
            const fingerCenterX = clamp(
              grantXRef.current + gs.dx,
              tw * 0.5,
              w - tw * 0.5
            );
            const prog = clamp((fingerCenterX - tw * 0.5) / tw, 0, DOCK_TABS.length - 1);
            pointerProgressSV.value = prog;

            const hoveredIdx = clamp(Math.round(prog), 0, DOCK_TABS.length - 1);
            if (hoveredIdx !== lastHapticIdxRef.current) {
              lastHapticIdxRef.current = hoveredIdx;
              Haptics.selectionAsync().catch(() => {});
            }
          }
        },
        onPanResponderRelease: () => {
          const w = rowWidthRef.current;
          if (w <= 0) return;
          const tw = w / DOCK_TABS.length;

          const targetIdx = hasDraggedRef.current
            ? clamp(Math.round(pointerProgressSV.value), 0, DOCK_TABS.length - 1)
            : clamp(Math.floor(grantXRef.current / tw), 0, DOCK_TABS.length - 1);

          if (!hasDraggedRef.current) {
            pointerProgressSV.value = scrollProgress.value;
          }

          isDraggingSV.value = 0;
          isDockControlledSV.value = 1;
          dockTargetIdxSV.value = targetIdx;

          dragLiftSV.value = withSpring(0, DROP_SPRING);
          pointerProgressSV.value = withSpring(targetIdx, DROP_SPRING);

          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
          onSelectTabRef.current(targetIdx);
        },
        onPanResponderTerminate: () => {
          if (!hasDraggedRef.current) {
            isDraggingSV.value = 0;
            return;
          }
          const targetIdx = clamp(
            Math.round(pointerProgressSV.value),
            0,
            DOCK_TABS.length - 1
          );
          isDraggingSV.value = 0;
          isDockControlledSV.value = 1;
          dockTargetIdxSV.value = targetIdx;
          dragLiftSV.value = withSpring(0, DROP_SPRING);
          pointerProgressSV.value = withSpring(targetIdx, DROP_SPRING);
          onSelectTabRef.current(targetIdx);
        },
      }),
    []
  );

  const pointerAnimStyle = useAnimatedStyle(() => {
    const tw = rowWidth > 0 ? rowWidth / DOCK_TABS.length : 0;
    const lift = dragLiftSV.value;
    return {
      transform: [
        { translateX: visualProgress.value * tw },
        { translateY: interpolate(lift, [0, 1], [0, -2.5]) },
        { scale: interpolate(lift, [0, 1], [1, 1.07]) },
      ],
      shadowOpacity: interpolate(lift, [0, 1], [0.28, 0.42]),
      shadowRadius: interpolate(lift, [0, 1], [10, 16]),
    };
  }, [rowWidth]);

  const cameraAnimStyle = useAnimatedStyle(() => ({
    transform: [{ scale: cameraScale.value }],
  }));

  const handleLayout = (e: LayoutChangeEvent) => {
    const w = e.nativeEvent.layout.width;
    if (w > 0 && Math.abs(w - rowWidthRef.current) > 1) {
      rowWidthRef.current = w;
      setRowWidth(w);
    }
  };

  const bottomPad = Math.max(insets.bottom, 10) + 6;

  return (
    <View style={styles.bottomZone} pointerEvents="box-none">
      {/* Subtle Non-Blocking Atmospheric Scrim */}
      <LinearGradient
        colors={['rgba(11, 29, 53, 0)', 'rgba(11, 29, 53, 0.14)']}
        start={{ x: 0, y: 0 }}
        end={{ x: 0, y: 1 }}
        style={[styles.bottomScrim, { height: bottomPad + 98 }]}
        pointerEvents="none"
      />

      <View style={[styles.dockRow, { bottom: bottomPad }]} pointerEvents="box-none">
        {/* 4-Tab Frosted Capsule + Soft Offset Shadow Halo */}
        <View style={styles.capsuleWrap}>
          <View style={styles.capsuleHalo} pointerEvents="none" />
          <View style={styles.capsuleOuterShadow}>
            <View style={styles.capsuleFrostedBg} pointerEvents="none">
              <LinearGradient
                colors={['rgba(255, 255, 255, 0.97)', 'rgba(234, 246, 255, 0.88)']}
                start={{ x: 0, y: 0 }}
                end={{ x: 0, y: 1 }}
                style={StyleSheet.absoluteFill}
              />
            </View>

            <View
              style={styles.tabsRow}
              onLayout={handleLayout}
              pointerEvents="box-only"
              {...panResponder.panHandlers}
            >
              {tabWidth > 0 && (
                <Animated.View
                  pointerEvents="none"
                  style={[styles.liquidPointer, { width: tabWidth }, pointerAnimStyle]}
                />
              )}

              {DOCK_TABS.map((tab, idx) => (
                <LiquidTabSlot
                  key={tab.key}
                  tab={tab}
                  index={idx}
                  visualProgress={visualProgress}
                />
              ))}
            </View>
          </View>
        </View>

        {/* Pure Jet-Black Circular Camera Orb (62×62) + Deep Shadow Halo */}
        <Animated.View style={[styles.cameraWrap, cameraAnimStyle]}>
          <View style={styles.cameraHalo} pointerEvents="none" />
          <View style={styles.cameraOuterShadow}>
            <Pressable
              onPress={() => router.push('/workflow')}
              onPressIn={() => {
                cameraScale.value = withSpring(0.92, { damping: 14, stiffness: 280 });
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
              }}
              onPressOut={() => {
                cameraScale.value = withSpring(1, { damping: 14, stiffness: 240 });
              }}
              style={styles.cameraInnerRing}
              accessibilityLabel="Scan Real Object"
            >
              <LinearGradient
                colors={['#262D3D', '#090D16']}
                start={{ x: 0.15, y: 0 }}
                end={{ x: 0.85, y: 1 }}
                style={styles.cameraGradient}
              >
                <Camera size={24} color={Colors.white} strokeWidth={2.25} />
              </LinearGradient>
            </Pressable>
          </View>
        </Animated.View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bottomZone: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 50,
  },
  bottomScrim: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
  },
  dockRow: {
    position: 'absolute',
    left: 16,
    right: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  capsuleWrap: {
    flex: 1,
    height: 64,
    position: 'relative',
  },
  capsuleHalo: {
    position: 'absolute',
    top: 5,
    bottom: -5,
    left: 3,
    right: 3,
    borderRadius: 34,
    backgroundColor: 'rgba(10, 30, 56, 0.16)',
  },
  capsuleOuterShadow: {
    flex: 1,
    borderRadius: 32,
    padding: 5,
    backgroundColor: Colors.white,
    shadowColor: '#0A1E38',
    shadowOffset: { width: 0, height: 14 },
    shadowOpacity: 0.28,
    shadowRadius: 24,
    elevation: 24,
    position: 'relative',
  },
  capsuleFrostedBg: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: 32,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(15, 34, 56, 0.08)',
    backgroundColor: Colors.glassWhite,
  },
  tabsRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    position: 'relative',
  },
  liquidPointer: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    borderRadius: 27,
    backgroundColor: Colors.black,
    ...Shadows.pointer,
  },
  tabSlot: {
    flex: 1,
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 2,
  },
  iconStack: {
    width: 22,
    height: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconLayer: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  activeOnlyLabel: {
    position: 'absolute',
    bottom: 5,
    fontSize: 10,
    fontWeight: '800',
    color: Colors.white,
    letterSpacing: 0.15,
  },
  cameraWrap: {
    width: 62,
    height: 62,
    position: 'relative',
  },
  cameraHalo: {
    position: 'absolute',
    top: 5,
    bottom: -5,
    left: 1,
    right: 1,
    borderRadius: 33,
    backgroundColor: 'rgba(10, 30, 56, 0.18)',
  },
  cameraOuterShadow: {
    width: 62,
    height: 62,
    borderRadius: 31,
    backgroundColor: '#090D16',
    shadowColor: '#0A1E38',
    shadowOffset: { width: 0, height: 14 },
    shadowOpacity: 0.28,
    shadowRadius: 24,
    elevation: 24,
  },
  cameraInnerRing: {
    flex: 1,
    borderRadius: 31,
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.92)',
    overflow: 'hidden',
  },
  cameraGradient: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
