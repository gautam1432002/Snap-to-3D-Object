import React, { useMemo, useRef, useState } from 'react';
import {
  View,
  StyleSheet,
  Platform,
  PanResponder,
  Pressable,
  LayoutChangeEvent,
} from 'react-native';
import { useRouter } from 'expo-router';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, {
  Extrapolation,
  interpolate,
  SharedValue,
  useAnimatedStyle,
  useDerivedValue,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import {
  Home,
  Package,
  Archive,
  SlidersHorizontal,
  Camera,
} from 'lucide-react-native';
import { Colors } from '../constants/theme';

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

const SNAP_SPRING = { damping: 17, stiffness: 200, mass: 0.85 };

function clamp(val: number, min: number, max: number): number {
  'worklet';
  return Math.max(min, Math.min(max, val));
}

interface TabSlotProps {
  tab: DockTabConfig;
  index: number;
  visualProgress: SharedValue<number>;
}

function LiquidTabSlot({ tab, index, visualProgress }: TabSlotProps) {
  const proximity = useDerivedValue(() => {
    const dist = Math.min(1, Math.abs(visualProgress.value - index));
    return 1 - dist;
  });

  const iconWrapStyle = useAnimatedStyle(() => {
    const p = proximity.value;
    return {
      transform: [
        { translateY: interpolate(p, [0, 1], [0, -2], Extrapolation.CLAMP) },
        { scale: interpolate(p, [0, 1], [1, 1.04], Extrapolation.CLAMP) },
      ],
    };
  });

  const inactiveIconOpacity = useAnimatedStyle(() => ({
    opacity: interpolate(proximity.value, [0.25, 0.75], [1, 0], Extrapolation.CLAMP),
  }));

  const activeIconOpacity = useAnimatedStyle(() => ({
    opacity: interpolate(proximity.value, [0.25, 0.75], [0, 1], Extrapolation.CLAMP),
  }));

  const labelStyle = useAnimatedStyle(() => {
    const p = proximity.value;
    return {
      opacity: interpolate(p, [0.45, 0.88], [0, 1], Extrapolation.CLAMP),
      transform: [
        { scale: interpolate(p, [0.4, 1], [0.76, 1], Extrapolation.CLAMP) },
        { translateY: interpolate(p, [0.4, 1], [4, 0], Extrapolation.CLAMP) },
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
  /** Continuous page index (`0..3`) synchronized with pager ScrollView. */
  scrollProgress: SharedValue<number>;
  /** Shared flag (`1` while finger is scrubbing, `0` otherwise) to prevent onScroll jitter. */
  isScrubbingSV: SharedValue<number>;
  /** Called on quick tap to smoothly scroll to `index`. */
  onSelectTab: (index: number) => void;
  /** Called when finger scrub begins on the capsule. */
  onScrubStart: () => void;
  /** Called continuously while dragging finger across the capsule (`0..3`). */
  onScrubMove: (progress: number) => void;
  /** Called when finger releases/cancels scrub (`0..3` rounded target). */
  onScrubEnd: (targetIndex: number) => void;
}

/**
 * Finger-Slidable 4-Option iOS Liquid Glass Dock + Curved Royal-Blue Camera Squircle.
 * - Isolated `BlurView` background shell keeps `overflow: 'hidden'` away from the elevated pointer pill
 * - Inactive tabs show crisp minimal icons only; active/hovered tab reveals its white label
 * - Finger drag scrubs both pointer pill, foreground pages, and parallax background live
 */
export function GlassTabBar({
  scrollProgress,
  isScrubbingSV,
  onSelectTab,
  onScrubStart,
  onScrubMove,
  onScrubEnd,
}: GlassTabBarProps) {
  const insets = useSafeAreaInsets();
  const router = useRouter();

  const [rowWidth, setRowWidth] = useState(0);
  const rowWidthRef = useRef(0);
  const grantXRef = useRef(0);
  const hasDraggedRef = useRef(false);
  const lastHapticIdxRef = useRef(-1);

  // Latest-prop refs so PanResponder stays fresh without recreating every render
  const callbacksRef = useRef({
    onSelectTab,
    onScrubStart,
    onScrubMove,
    onScrubEnd,
  });
  callbacksRef.current = { onSelectTab, onScrubStart, onScrubMove, onScrubEnd };

  const scrubProgressSV = useSharedValue(0);
  const dragLiftSV = useSharedValue(0);
  const squishX = useSharedValue(1);
  const squishY = useSharedValue(1);
  const cameraScale = useSharedValue(1);

  const visualProgress = useDerivedValue(() => {
    return isScrubbingSV.value === 1 ? scrubProgressSV.value : scrollProgress.value;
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

          if (!hasDraggedRef.current && Math.abs(gs.dx) > 7) {
            hasDraggedRef.current = true;
            isScrubbingSV.value = 1;
            const startProg = clamp(
              (grantXRef.current - tw * 0.5) / tw,
              0,
              DOCK_TABS.length - 1
            );
            scrubProgressSV.value = startProg;
            dragLiftSV.value = withSpring(1, { damping: 14, stiffness: 260 });
            callbacksRef.current.onScrubStart();
          }

          if (hasDraggedRef.current) {
            const fingerCenterX = clamp(
              grantXRef.current + gs.dx,
              tw * 0.5,
              w - tw * 0.5
            );
            const prog = clamp((fingerCenterX - tw * 0.5) / tw, 0, DOCK_TABS.length - 1);
            scrubProgressSV.value = prog;

            const nearestIdx = clamp(Math.round(prog), 0, DOCK_TABS.length - 1);
            if (nearestIdx !== lastHapticIdxRef.current) {
              lastHapticIdxRef.current = nearestIdx;
              Haptics.selectionAsync().catch(() => {});
            }
            callbacksRef.current.onScrubMove(prog);
          }
        },
        onPanResponderRelease: () => {
          const w = rowWidthRef.current;
          if (w <= 0) return;
          const tw = w / DOCK_TABS.length;

          if (!hasDraggedRef.current) {
            // Quick tap -> jump smoothly to tapped tab
            const tappedIdx = clamp(
              Math.floor(grantXRef.current / tw),
              0,
              DOCK_TABS.length - 1
            );
            isScrubbingSV.value = 0;
            dragLiftSV.value = withSpring(0, SNAP_SPRING);
            squishX.value = withSequence(
              withTiming(1.14, { duration: 95 }),
              withSpring(1, { damping: 14, stiffness: 220 })
            );
            squishY.value = withSequence(
              withTiming(0.9, { duration: 95 }),
              withSpring(1, { damping: 14, stiffness: 220 })
            );
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
            callbacksRef.current.onSelectTab(tappedIdx);
          } else {
            // Finger scrub released -> snap cleanly to nearest tab
            const finalIdx = clamp(
              Math.round(scrubProgressSV.value),
              0,
              DOCK_TABS.length - 1
            );
            dragLiftSV.value = withSpring(0, SNAP_SPRING);
            scrubProgressSV.value = withSpring(finalIdx, SNAP_SPRING, (finished) => {
              if (finished) {
                isScrubbingSV.value = 0;
              }
            });
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
            callbacksRef.current.onScrubEnd(finalIdx);
          }
        },
        onPanResponderTerminate: () => {
          if (!hasDraggedRef.current) {
            isScrubbingSV.value = 0;
            return;
          }
          const finalIdx = clamp(
            Math.round(scrubProgressSV.value),
            0,
            DOCK_TABS.length - 1
          );
          dragLiftSV.value = withSpring(0, SNAP_SPRING);
          scrubProgressSV.value = withSpring(finalIdx, SNAP_SPRING, (finished) => {
            if (finished) {
              isScrubbingSV.value = 0;
            }
          });
          callbacksRef.current.onScrubEnd(finalIdx);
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
        { translateY: interpolate(lift, [0, 1], [0, -2]) },
        { scale: interpolate(lift, [0, 1], [1, 1.06]) },
        { scaleX: squishX.value },
        { scaleY: squishY.value },
      ],
      shadowOpacity: interpolate(lift, [0, 1], [0.24, 0.38]),
      shadowRadius: interpolate(lift, [0, 1], [8, 15]),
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

  return (
    <View
      style={[styles.dockRow, { bottom: Math.max(insets.bottom, 10) + 6 }]}
      pointerEvents="box-none"
    >
      {/* Left 4-Option Liquid Glass Capsule (overflow NOT clipped on outer shell) */}
      <View style={styles.capsuleShell}>
        {/* Isolated frosted blur & specular hairline background */}
        <View style={styles.capsuleGlassBg} pointerEvents="none">
          <BlurView
            intensity={Platform.OS === 'ios' ? 58 : 44}
            tint="light"
            style={StyleSheet.absoluteFill}
          />
          <View style={styles.frostedOverlay} />
          <View style={styles.topSpecularHairline} />
        </View>

        {/* Scrubbable & Tappable Tabs Track */}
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
            >
              <View style={styles.pointerRim} />
            </Animated.View>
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

      {/* Right Curved Royal-Blue Camera Squircle */}
      <Animated.View style={cameraAnimStyle}>
        <Pressable
          onPress={() => router.push('/workflow')}
          onPressIn={() => {
            cameraScale.value = withSpring(0.92, { damping: 14, stiffness: 280 });
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
          }}
          onPressOut={() => {
            cameraScale.value = withSpring(1, { damping: 14, stiffness: 240 });
          }}
          style={styles.cameraSquircle}
          accessibilityLabel="Scan Real Object"
        >
          <LinearGradient
            colors={[Colors.heroBlueStart, Colors.heroBlueEnd]}
            start={{ x: 0.1, y: 0 }}
            end={{ x: 0.9, y: 1 }}
            style={styles.cameraGradient}
          >
            <View style={styles.cameraTopHighlight} pointerEvents="none" />
            <Camera size={24} color={Colors.white} strokeWidth={2.25} />
          </LinearGradient>
        </Pressable>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  dockRow: {
    position: 'absolute',
    left: 16,
    right: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    zIndex: 50,
  },
  capsuleShell: {
    flex: 1,
    height: 64,
    borderRadius: 32,
    padding: 5,
    shadowColor: '#0F2D55',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.18,
    shadowRadius: 22,
    elevation: 12,
    position: 'relative',
  },
  capsuleGlassBg: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: 32,
    overflow: 'hidden',
    borderWidth: 1.5,
    borderColor: Colors.glassRim,
    backgroundColor: Colors.glassWhite,
  },
  frostedOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(255, 255, 255, 0.72)',
  },
  topSpecularHairline: {
    position: 'absolute',
    top: 1,
    left: 18,
    right: 18,
    height: 1.5,
    borderRadius: 99,
    backgroundColor: 'rgba(255, 255, 255, 0.98)',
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
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.24,
    shadowRadius: 8,
    elevation: 8,
    overflow: 'hidden',
  },
  pointerRim: {
    position: 'absolute',
    top: 1.5,
    left: 10,
    right: 10,
    height: 1.2,
    borderRadius: 99,
    backgroundColor: 'rgba(255, 255, 255, 0.32)',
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
  cameraSquircle: {
    width: 60,
    height: 60,
    borderRadius: 22,
    borderWidth: 2.5,
    borderColor: 'rgba(255, 255, 255, 0.92)',
    overflow: 'hidden',
    shadowColor: '#246BFD',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.36,
    shadowRadius: 16,
    elevation: 12,
  },
  cameraGradient: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  cameraTopHighlight: {
    position: 'absolute',
    top: 1.5,
    left: 8,
    right: 8,
    height: 1.5,
    borderRadius: 99,
    backgroundColor: 'rgba(255, 255, 255, 0.48)',
  },
});
