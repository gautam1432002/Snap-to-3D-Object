import React, { useCallback, useMemo, useRef } from 'react';
import {
  View,
  StyleSheet,
  Pressable,
  LayoutChangeEvent,
} from 'react-native';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  Extrapolation,
  interpolate,
  runOnJS,
  SharedValue,
  useAnimatedStyle,
  useDerivedValue,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
  Easing,
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { Colors, Shadows } from '../constants/theme';
import {
  NavHomeIcon,
  NavPacksIcon,
  NavVaultIcon,
  NavSetupIcon,
  CameraLensIcon,
} from './CraftIcons';

export interface DockTabConfig {
  key: 'home' | 'packs' | 'vault' | 'setup';
  label: string;
  renderIcon: (active: boolean) => React.ReactNode;
}

export const DOCK_TABS: DockTabConfig[] = [
  {
    key: 'home',
    label: 'Home',
    renderIcon: (active) => <NavHomeIcon size={22} active={active} />,
  },
  {
    key: 'packs',
    label: 'Packs',
    renderIcon: (active) => <NavPacksIcon size={22} active={active} />,
  },
  {
    key: 'vault',
    label: 'Vault',
    renderIcon: (active) => <NavVaultIcon size={22} active={active} />,
  },
  {
    key: 'setup',
    label: 'Setup',
    renderIcon: (active) => <NavSetupIcon size={22} active={active} />,
  },
];

const TAB_COUNT = DOCK_TABS.length;
const FOLLOW_SPRING = { damping: 34, stiffness: 460, mass: 0.45 };
const DROP_SPRING = { damping: 20, stiffness: 220, mass: 0.78 };
const LIFT_SPRING = { damping: 16, stiffness: 240, mass: 0.7 };
const CAMERA_PRESS_SPRING = { damping: 15, stiffness: 300, mass: 0.7 };
const CAMERA_RELEASE_SPRING = { damping: 12, stiffness: 210, mass: 0.75 };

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
        { translateY: interpolate(p, [0, 1], [0, -4.5], Extrapolation.CLAMP) },
        { scale: interpolate(p, [0, 1], [0.98, 1.07], Extrapolation.CLAMP) },
      ],
    };
  });

  const inactiveIconStyle = useAnimatedStyle(() => {
    const p = proximity.value;
    return {
      opacity: interpolate(p, [0.15, 0.65], [1, 0], Extrapolation.CLAMP),
      transform: [{ scale: interpolate(p, [0, 0.65], [1, 0.84], Extrapolation.CLAMP) }],
    };
  });

  const activeIconStyle = useAnimatedStyle(() => {
    const p = proximity.value;
    return {
      opacity: interpolate(p, [0.22, 0.76], [0, 1], Extrapolation.CLAMP),
      transform: [{ scale: interpolate(p, [0.22, 1], [0.82, 1.03], Extrapolation.CLAMP) }],
    };
  });

  const labelStyle = useAnimatedStyle(() => {
    const p = proximity.value;
    return {
      opacity: interpolate(p, [0.38, 0.88], [0, 1], Extrapolation.CLAMP),
      transform: [
        { scale: interpolate(p, [0.35, 1], [0.72, 1], Extrapolation.CLAMP) },
        { translateY: interpolate(p, [0.35, 1], [5, 0], Extrapolation.CLAMP) },
      ],
    };
  });

  return (
    <View style={styles.tabSlot} pointerEvents="none">
      <Animated.View style={[styles.iconStack, iconWrapStyle]} pointerEvents="none">
        <Animated.View style={[styles.iconLayer, inactiveIconStyle]} pointerEvents="none">
          {tab.renderIcon(false)}
        </Animated.View>
        <Animated.View style={[styles.iconLayer, activeIconStyle]} pointerEvents="none">
          {tab.renderIcon(true)}
        </Animated.View>
      </Animated.View>

      <Animated.Text
        numberOfLines={1}
        style={[styles.activeOnlyLabel, labelStyle]}
      >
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
 * Silky Native UI-Thread Free-Drag → Drop-to-Navigate Liquid Glass Dock + Clay Camera Orb:
 * - Critically damped finger following + velocity-reactive liquid stretch (`scaleX` / `scaleY`)
 * - Smooth skeleton-to-clay icon crossfade & organic spring-settled drop transition
 * - Cushioned touch-down response on both the 4-tab capsule and matte-black clay Camera Orb
 */
export function GlassTabBar({
  scrollProgress,
  isDockControlledSV,
  dockTargetIdxSV,
  onSelectTab,
}: GlassTabBarProps) {
  const insets = useSafeAreaInsets();
  const router = useRouter();

  const onSelectTabRef = useRef(onSelectTab);
  onSelectTabRef.current = onSelectTab;

  const barWidthSV = useSharedValue(0);
  const pointerX = useSharedValue(0);
  const isDraggingSV = useSharedValue(0);
  const dragLiftSV = useSharedValue(0);
  const velStretchSV = useSharedValue(0);
  const tapSquishSV = useSharedValue(0);
  const capsuleTouchSV = useSharedValue(0);
  const lastHoveredSV = useSharedValue(0);
  const cameraScale = useSharedValue(1);

  const handleHoverChange = useCallback((_idx: number) => {
    Haptics.selectionAsync().catch(() => {});
  }, []);

  const handleDropSelect = useCallback((idx: number) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    onSelectTabRef.current(idx);
  }, []);

  const visualProgress = useDerivedValue(() => {
    const w = barWidthSV.value;
    if (w <= 0) return 0;
    const sw = w / TAB_COUNT;
    if (isDraggingSV.value === 1 || isDockControlledSV.value === 1) {
      return clamp(pointerX.value / sw, 0, TAB_COUNT - 1);
    }
    return scrollProgress.value;
  });

  const composedGesture = useMemo(() => {
    const panGesture = Gesture.Pan()
      .minDistance(2)
      .onBegin(() => {
        'worklet';
        capsuleTouchSV.value = withSpring(1, LIFT_SPRING);
      })
      .onStart((e) => {
        'worklet';
        const w = barWidthSV.value;
        if (w <= 0) return;
        const sw = w / TAB_COUNT;

        if (isDockControlledSV.value === 0) {
          pointerX.value = scrollProgress.value * sw;
        }
        isDraggingSV.value = 1;
        isDockControlledSV.value = 1;
        const targetX = clamp(e.x - sw * 0.5, 0, sw * (TAB_COUNT - 1));
        pointerX.value = withSpring(targetX, FOLLOW_SPRING);
        dragLiftSV.value = withSpring(1, LIFT_SPRING);

        const hoveredIdx = clamp(Math.floor(e.x / sw), 0, TAB_COUNT - 1);
        if (hoveredIdx !== lastHoveredSV.value) {
          lastHoveredSV.value = hoveredIdx;
          runOnJS(handleHoverChange)(hoveredIdx);
        }
      })
      .onUpdate((e) => {
        'worklet';
        const w = barWidthSV.value;
        if (w <= 0) return;
        const sw = w / TAB_COUNT;

        const targetX = clamp(e.x - sw * 0.5, 0, sw * (TAB_COUNT - 1));
        pointerX.value = withSpring(targetX, FOLLOW_SPRING);

        const speedNorm = clamp(Math.abs(e.velocityX) / 2200, 0, 1);
        velStretchSV.value = speedNorm;

        const hoveredIdx = clamp(Math.floor(e.x / sw), 0, TAB_COUNT - 1);
        if (hoveredIdx !== lastHoveredSV.value) {
          lastHoveredSV.value = hoveredIdx;
          runOnJS(handleHoverChange)(hoveredIdx);
        }
      })
      .onEnd((e) => {
        'worklet';
        const w = barWidthSV.value;
        if (w <= 0) return;
        const sw = w / TAB_COUNT;

        const targetIdx = clamp(Math.round(pointerX.value / sw), 0, TAB_COUNT - 1);
        isDraggingSV.value = 0;
        isDockControlledSV.value = 1;
        dockTargetIdxSV.value = targetIdx;
        lastHoveredSV.value = targetIdx;

        capsuleTouchSV.value = withSpring(0, DROP_SPRING);
        dragLiftSV.value = withSpring(0, DROP_SPRING);
        velStretchSV.value = withSpring(0, { damping: 14, stiffness: 190 });
        pointerX.value = withSpring(targetIdx * sw, {
          ...DROP_SPRING,
          velocity: clamp(e.velocityX * 0.2, -900, 900),
        });
        runOnJS(handleDropSelect)(targetIdx);
      })
      .onFinalize(() => {
        'worklet';
        capsuleTouchSV.value = withSpring(0, DROP_SPRING);
        velStretchSV.value = withSpring(0, { damping: 14, stiffness: 190 });
        if (isDraggingSV.value === 1) {
          isDraggingSV.value = 0;
          dragLiftSV.value = withSpring(0, DROP_SPRING);
          const w = barWidthSV.value;
          if (w > 0) {
            const sw = w / TAB_COUNT;
            const targetIdx = clamp(Math.round(pointerX.value / sw), 0, TAB_COUNT - 1);
            dockTargetIdxSV.value = targetIdx;
            lastHoveredSV.value = targetIdx;
            pointerX.value = withSpring(targetIdx * sw, DROP_SPRING);
            runOnJS(handleDropSelect)(targetIdx);
          }
        }
      });

    const tapGesture = Gesture.Tap()
      .maxDuration(260)
      .onBegin(() => {
        'worklet';
        capsuleTouchSV.value = withSpring(1, LIFT_SPRING);
      })
      .onEnd((e, success) => {
        'worklet';
        capsuleTouchSV.value = withSpring(0, DROP_SPRING);
        if (!success) return;
        const w = barWidthSV.value;
        if (w <= 0) return;
        const sw = w / TAB_COUNT;

        const targetIdx = clamp(Math.floor(e.x / sw), 0, TAB_COUNT - 1);
        if (isDockControlledSV.value === 0) {
          pointerX.value = scrollProgress.value * sw;
        }
        isDraggingSV.value = 0;
        isDockControlledSV.value = 1;
        dockTargetIdxSV.value = targetIdx;
        lastHoveredSV.value = targetIdx;

        dragLiftSV.value = withSpring(0, DROP_SPRING);
        tapSquishSV.value = withSequence(
          withTiming(1, { duration: 100, easing: Easing.out(Easing.quad) }),
          withSpring(0, { damping: 14, stiffness: 200 })
        );
        pointerX.value = withSpring(targetIdx * sw, DROP_SPRING);
        runOnJS(handleDropSelect)(targetIdx);
      })
      .onFinalize(() => {
        'worklet';
        capsuleTouchSV.value = withSpring(0, DROP_SPRING);
      });

    return Gesture.Race(panGesture, tapGesture);
  }, [handleHoverChange, handleDropSelect]);

  const capsuleScaleStyle = useAnimatedStyle(() => ({
    transform: [
      { scale: interpolate(capsuleTouchSV.value, [0, 1], [1, 0.988]) },
    ],
  }));

  const pointerAnimStyle = useAnimatedStyle(() => {
    const w = barWidthSV.value;
    if (w <= 0) {
      return { opacity: 0, width: 0 };
    }
    const sw = w / TAB_COUNT;
    const tx =
      isDraggingSV.value === 1 || isDockControlledSV.value === 1
        ? pointerX.value
        : scrollProgress.value * sw;
    const lift = dragLiftSV.value;
    const vel = velStretchSV.value;
    const squish = tapSquishSV.value;

    const stretchX = 1 + lift * 0.045 + vel * 0.075 + squish * 0.08;
    const stretchY = 1 - lift * 0.03 - vel * 0.045 - squish * 0.05;

    return {
      opacity: 1,
      width: sw,
      transform: [
        { translateX: tx },
        { translateY: interpolate(lift, [0, 1], [0, -3]) },
        { scaleX: stretchX },
        { scaleY: stretchY },
      ],
      shadowOpacity: interpolate(lift, [0, 1], [0.28, 0.44]),
      shadowRadius: interpolate(lift, [0, 1], [10, 16]),
    };
  });

  const cameraAnimStyle = useAnimatedStyle(() => ({
    transform: [
      { scale: cameraScale.value },
      { translateY: interpolate(cameraScale.value, [0.91, 1], [1.5, 0], Extrapolation.CLAMP) },
    ],
  }));

  const handleLayout = (e: LayoutChangeEvent) => {
    const w = e.nativeEvent.layout.width;
    if (w > 0 && Math.abs(w - barWidthSV.value) > 1) {
      barWidthSV.value = w;
      if (isDraggingSV.value === 0 && isDockControlledSV.value === 0) {
        pointerX.value = scrollProgress.value * (w / TAB_COUNT);
      }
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
        {/* 4-Tab Plump Claymorphic Capsule + Soft Cushion Touch Scale */}
        <Animated.View style={[styles.capsuleWrap, capsuleScaleStyle]}>
          <View style={styles.capsuleHalo} pointerEvents="none" />
          <View style={styles.capsuleOuterShadow}>
            <View style={styles.capsuleFrostedBg} pointerEvents="none">
              <LinearGradient
                colors={['rgba(255, 255, 255, 0.98)', 'rgba(232, 244, 255, 0.92)']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={StyleSheet.absoluteFill}
              />
            </View>

            <GestureDetector gesture={composedGesture}>
              <View style={styles.tabsRow} onLayout={handleLayout}>
                <Animated.View
                  pointerEvents="none"
                  style={[styles.liquidPointer, pointerAnimStyle]}
                >
                  <LinearGradient
                    colors={['#263042', '#0D121C']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={styles.pointerClayFill}
                  />
                </Animated.View>

                {DOCK_TABS.map((tab, idx) => (
                  <LiquidTabSlot
                    key={tab.key}
                    tab={tab}
                    index={idx}
                    visualProgress={visualProgress}
                  />
                ))}
              </View>
            </GestureDetector>
          </View>
        </Animated.View>

        {/* Matte-Black Clay Circular Camera Orb (62×62) + White Clay Lens */}
        <Animated.View style={[styles.cameraWrap, cameraAnimStyle]}>
          <View style={styles.cameraHalo} pointerEvents="none" />
          <View style={styles.cameraOuterShadow}>
            <Pressable
              onPress={() => router.push('/workflow')}
              onPressIn={() => {
                cameraScale.value = withSpring(0.91, CAMERA_PRESS_SPRING);
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
              }}
              onPressOut={() => {
                cameraScale.value = withSpring(1, CAMERA_RELEASE_SPRING);
              }}
              style={styles.cameraInnerRing}
              accessibilityLabel="Scan Real Object"
            >
              <LinearGradient
                colors={['#2C3547', '#0B0F18']}
                start={{ x: 0.15, y: 0 }}
                end={{ x: 0.85, y: 1 }}
                style={styles.cameraGradient}
              >
                <CameraLensIcon size={29} tone="light" />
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
    backgroundColor: '#0D121C',
    ...Shadows.pointer,
  },
  pointerClayFill: {
    flex: 1,
    borderRadius: 27,
  },
  tabSlot: {
    flex: 1,
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 2,
  },
  iconStack: {
    width: 24,
    height: 24,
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
    bottom: 4.5,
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
    backgroundColor: '#0B0F18',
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
