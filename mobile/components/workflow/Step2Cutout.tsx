import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  Image,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { WebView, type WebViewMessageEvent } from 'react-native-webview';
import Svg, { Defs, Pattern, Rect, SvgXml } from 'react-native-svg';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSequence,
  withTiming,
  withSpring,
  Easing,
} from 'react-native-reanimated';
import {
  Wand2,
  Paintbrush,
  Eraser,
  Undo2,
  Sparkles,
  RotateCcw,
  SlidersHorizontal,
} from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import { Colors, Shadows } from '../../constants/theme';
import { PaperSheet } from '../PaperSheet';
import { CraftButton } from '../CraftButton';
import { CraftSlider } from '../CraftSlider';
import { OrigamiCubeIcon } from '../CraftIcons';
import { SAMPLE_TEMPLATES } from '../../utils/sampleTemplates';
import { buildOnDeviceVisionHtml } from '../../utils/onDeviceVisionHtml';
import { VisionExportPayload, VisionToolMode } from '../../services/localVision';

const NativeWebView = WebView as unknown as React.ComponentType<any>;

interface Step2CutoutProps {
  photoDataUri: string | null;
  cutoutUri: string | null;
  sampleId: string | null;
  isRealPhoto: boolean;
  modelName: string;
  enhanceQuality: boolean;
  onChangeName: (name: string) => void;
  onToggleEnhance: (next: boolean) => void;
  onVisionExport: (payload: VisionExportPayload) => void;
  onRetake: () => void;
  onNext: () => void;
  onScrollLock?: (locked: boolean) => void;
}

const TOOL_ITEMS: Array<{
  id: VisionToolMode;
  label: string;
  renderIcon: (color: string) => React.ReactNode;
}> = [
    {
      id: 'auto',
      label: 'Auto',
      renderIcon: (c) => <SlidersHorizontal size={13} color={c} strokeWidth={2.3} />,
    },
    {
      id: 'wand',
      label: 'Wand',
      renderIcon: (c) => <Wand2 size={13} color={c} strokeWidth={2.3} />,
    },
    {
      id: 'keep',
      label: 'Keep',
      renderIcon: (c) => <Paintbrush size={13} color={c} strokeWidth={2.3} />,
    },
    {
      id: 'erase',
      label: 'Erase',
      renderIcon: (c) => <Eraser size={13} color={c} strokeWidth={2.3} />,
    },
  ];

export function Step2Cutout({
  photoDataUri,
  cutoutUri,
  sampleId,
  isRealPhoto,
  modelName,
  enhanceQuality,
  onChangeName,
  onToggleEnhance,
  onVisionExport,
  onRetake,
  onNext,
  onScrollLock,
}: Step2CutoutProps) {
  const webViewRef = useRef<any>(null);
  const [toolMode, setToolMode] = useState<VisionToolMode>('auto');
  const [tolerance, setTolerance] = useState<number>(28);
  const [undoCount, setUndoCount] = useState<number>(0);
  const [visionReady, setVisionReady] = useState<boolean>(false);
  const [isExporting, setIsExporting] = useState<boolean>(false);
  const [visionError, setVisionError] = useState<string | null>(null);

  const activeSample =
    !isRealPhoto && sampleId && SAMPLE_TEMPLATES[sampleId as keyof typeof SAMPLE_TEMPLATES]
      ? SAMPLE_TEMPLATES[sampleId as keyof typeof SAMPLE_TEMPLATES]
      : null;

  const interactiveVision = isRealPhoto && !!photoDataUri;

  const visionHtml = useMemo(() => {
    if (!photoDataUri) return '';
    return buildOnDeviceVisionHtml({
      imageDataUri: photoDataUri,
      tolerance: 28,
      enhanceQuality,
      toolMode: 'auto',
    });
  }, [photoDataUri]);

  useEffect(() => {
    setVisionReady(false);
    setUndoCount(0);
    setToolMode('auto');
    setTolerance(28);
    setVisionError(null);
  }, [photoDataUri]);

  useEffect(() => {
    if (!visionReady || !interactiveVision) return;
    webViewRef.current?.injectJavaScript(
      `window.setVisionTool && window.setVisionTool(${JSON.stringify(toolMode)}); true;`
    );
  }, [visionReady, interactiveVision, toolMode]);

  useEffect(() => {
    if (!visionReady || !interactiveVision) return;
    webViewRef.current?.injectJavaScript(
      `window.setVisionTolerance && window.setVisionTolerance(${tolerance}); true;`
    );
  }, [visionReady, interactiveVision, tolerance]);

  useEffect(() => {
    if (!visionReady || !interactiveVision) return;
    webViewRef.current?.injectJavaScript(
      `window.setVisionEnhance && window.setVisionEnhance(${enhanceQuality ? 'true' : 'false'}); true;`
    );
  }, [visionReady, interactiveVision, enhanceQuality]);

  // Shimmer reveal for non-interactive sample/saved cutout views
  const liftScale = useSharedValue(1);
  const shimmerX = useSharedValue(-220);

  useEffect(() => {
    if (interactiveVision) return;
    liftScale.value = withSequence(
      withTiming(0.94, { duration: 40 }),
      withSpring(1.03, { damping: 11, stiffness: 240 }),
      withSpring(1.0, { damping: 16, stiffness: 180 })
    );
    shimmerX.value = -220;
    shimmerX.value = withTiming(420, {
      duration: 680,
      easing: Easing.out(Easing.cubic),
    });
  }, [interactiveVision, cutoutUri, sampleId]);

  const liftStyle = useAnimatedStyle(() => ({
    transform: [{ scale: liftScale.value }],
  }));

  const shimmerStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: shimmerX.value }, { rotate: '22deg' }],
  }));

  const handleWebMessage = (e: WebViewMessageEvent) => {
    try {
      const msg = JSON.parse(e.nativeEvent.data);
      if (msg.type === 'ready') {
        setVisionReady(true);
        setVisionError(null);
      } else if (msg.type === 'maskUpdated') {
        setUndoCount(Number(msg.undoCount) || 0);
      } else if (msg.type === 'touchStart') {
        onScrollLock?.(true);
      } else if (msg.type === 'touchEnd') {
        onScrollLock?.(false);
      } else if (msg.type === 'exported' && msg.payload) {
        onScrollLock?.(false);
        setIsExporting(false);
        onVisionExport(msg.payload as VisionExportPayload);
      } else if (msg.type === 'error') {
        onScrollLock?.(false);
        setIsExporting(false);
        setVisionError(msg.message || 'Vision processing error.');
      }
    } catch { }
  };

  const handlePreviewPress = () => {
    if (interactiveVision) {
      if (!visionReady || isExporting) return;
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => { });
      setIsExporting(true);
      webViewRef.current?.injectJavaScript(
        `window.requestVisionExport && window.requestVisionExport(); true;`
      );
    } else {
      onNext();
    }
  };

  const handleUndo = () => {
    if (!undoCount || !visionReady) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => { });
    webViewRef.current?.injectJavaScript(`window.visionUndo && window.visionUndo(); true;`);
  };

  return (
    <View style={styles.container}>
      <PaperSheet style={styles.stageCard}>
        <View style={styles.viewportInner}>
          {interactiveVision ? (
            <>
              <NativeWebView
                ref={webViewRef}
                originWhitelist={['*']}
                source={{ html: visionHtml }}
                style={styles.webview}
                javaScriptEnabled
                domStorageEnabled
                scrollEnabled={false}
                nestedScrollEnabled={false}
                onMessage={handleWebMessage}
              />
              {!visionReady && (
                <View style={styles.loadingOverlay} pointerEvents="none">
                  <ActivityIndicator size="large" color={Colors.fold} />
                  <Text style={styles.loadingText}>Lifting subject on device...</Text>
                </View>
              )}
            </>
          ) : (
            <>
              <View style={StyleSheet.absoluteFill} pointerEvents="none">
                <Svg width="100%" height="100%">
                  <Defs>
                    <Pattern id="checkerLight" width="18" height="18" patternUnits="userSpaceOnUse">
                      <Rect x="0" y="0" width="9" height="9" fill="#E6F3FF" />
                      <Rect x="9" y="9" width="9" height="9" fill="#E6F3FF" />
                    </Pattern>
                  </Defs>
                  <Rect x="0" y="0" width="100%" height="100%" fill="#F6FBFF" />
                  <Rect x="0" y="0" width="100%" height="100%" fill="url(#checkerLight)" />
                </Svg>
              </View>
              <Animated.View style={[styles.centerBox, liftStyle]}>
                {cutoutUri && !activeSample ? (
                  <Image
                    source={{ uri: cutoutUri }}
                    style={styles.cutoutImg}
                    resizeMode="contain"
                  />
                ) : activeSample ? (
                  <SvgXml xml={activeSample.svgMarkup} width={185} height={185} />
                ) : null}
              </Animated.View>
              <View pointerEvents="none" style={styles.shimmerClip}>
                <Animated.View style={[styles.shimmerBeam, shimmerStyle]}>
                  <LinearGradient
                    colors={[
                      'rgba(255,255,255,0)',
                      'rgba(255,255,255,0.65)',
                      'rgba(79,195,255,0.22)',
                      'rgba(255,255,255,0)',
                    ]}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    style={StyleSheet.absoluteFill}
                  />
                </Animated.View>
              </View>
            </>
          )}
        </View>
      </PaperSheet>

      {interactiveVision && (
        <PaperSheet style={styles.toolsCard}>
          <View style={styles.toolStripRow}>
            {TOOL_ITEMS.map((item) => {
              const active = toolMode === item.id;
              return (
                <TouchableOpacity
                  key={item.id}
                  onPress={() => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => { });
                    setToolMode(item.id);
                  }}
                  style={[styles.toolPill, active && styles.toolPillActive]}
                  activeOpacity={0.82}
                >
                  {item.renderIcon(active ? Colors.white : Colors.ink)}
                  <Text style={[styles.toolText, active && styles.toolTextActive]}>
                    {item.label}
                  </Text>
                </TouchableOpacity>
              );
            })}

            <TouchableOpacity
              onPress={handleUndo}
              disabled={undoCount === 0}
              style={[styles.undoBtn, undoCount === 0 && styles.undoBtnDisabled]}
              activeOpacity={0.8}
              accessibilityLabel="Undo last stroke"
            >
              <Undo2 size={15} color={undoCount > 0 ? Colors.ink : '#94A3B8'} strokeWidth={2.4} />
            </TouchableOpacity>
          </View>

          {(toolMode === 'auto' || toolMode === 'wand') && (
            <CraftSlider
              label={toolMode === 'wand' ? 'Tap Holes to Erase · Tolerance' : 'Edge Tolerance'}
              valueLabel={`${Math.round(tolerance)}`}
              value={Math.round(tolerance)}
              min={12}
              max={65}
              step={1}
              onChange={setTolerance}
              onSlidingChange={onScrollLock}
            />
          )}

          {(toolMode === 'keep' || toolMode === 'erase') && (
            <Text style={styles.brushHint}>
              {toolMode === 'keep'
                ? 'Drag directly on canvas to restore subject pixels'
                : 'Drag directly on canvas to erase stray background'}
            </Text>
          )}

          <View style={styles.enhanceRow}>
            <View style={styles.enhanceLeft}>
              <Sparkles size={14} color={Colors.fold} strokeWidth={2.3} />
              <Text style={styles.enhanceLabel}>Enhance Quality</Text>
            </View>
            <TouchableOpacity
              onPress={() => onToggleEnhance(!enhanceQuality)}
              style={[styles.enhancePill, enhanceQuality && styles.enhancePillOn]}
              activeOpacity={0.82}
            >
              <Text style={[styles.enhancePillText, enhanceQuality && styles.enhancePillTextOn]}>
                {enhanceQuality ? 'On' : 'Off'}
              </Text>
            </TouchableOpacity>
          </View>
        </PaperSheet>
      )}

      {!!visionError && (
        <PaperSheet style={styles.errorCard}>
          <Text style={styles.errorText}>{visionError}</Text>
        </PaperSheet>
      )}

      <PaperSheet style={styles.nameCard}>
        <Text style={styles.fieldLabel}>Object Name</Text>
        <TextInput
          value={modelName}
          onChangeText={onChangeName}
          placeholder="Name your paper craft..."
          placeholderTextColor="#94a3b8"
          style={styles.nameInput}
        />
      </PaperSheet>

      <CraftButton
        title={isExporting ? 'Tracing 3D Edges...' : 'Preview in Crisp 3D'}
        variant="primary"
        loading={isExporting}
        disabled={interactiveVision && !visionReady}
        icon={<OrigamiCubeIcon size={19} />}
        onPress={handlePreviewPress}
      />

      <CraftButton
        title="Retake Photo"
        variant="soft"
        small
        icon={<RotateCcw size={14} color={Colors.ink} strokeWidth={2.3} />}
        onPress={onRetake}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 11 },
  stageCard: {
    borderRadius: 28,
    padding: 10,
  },
  viewportInner: {
    height: 274,
    borderRadius: 20,
    overflow: 'hidden',
    position: 'relative',
    backgroundColor: '#F6FBFF',
  },
  webview: {
    flex: 1,
    backgroundColor: '#F6FBFF',
  },
  loadingOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(246, 251, 255, 0.9)',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  loadingText: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.ink,
  },
  centerBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  cutoutImg: {
    width: '90%',
    height: '90%',
  },
  shimmerClip: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    overflow: 'hidden',
  },
  shimmerBeam: {
    position: 'absolute',
    top: -60,
    bottom: -60,
    width: 96,
  },
  toolsCard: {
    gap: 11,
    padding: 13,
  },
  toolStripRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  toolPill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: Colors.softSky,
  },
  toolPillActive: {
    backgroundColor: Colors.black,
    ...Shadows.pill,
    elevation: 3,
  },
  toolText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: Colors.ink,
  },
  toolTextActive: {
    color: Colors.white,
    fontWeight: '800',
  },
  undoBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: Colors.softSky,
    alignItems: 'center',
    justifyContent: 'center',
  },
  undoBtnDisabled: {
    opacity: 0.45,
  },
  brushHint: {
    fontSize: 11.5,
    fontWeight: '600',
    color: Colors.muted,
    textAlign: 'center',
  },
  enhanceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 2,
  },
  enhanceLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  enhanceLabel: {
    fontSize: 12.5,
    fontWeight: '800',
    color: Colors.ink,
  },
  enhancePill: {
    paddingVertical: 5,
    paddingHorizontal: 14,
    borderRadius: 999,
    backgroundColor: Colors.softSky,
  },
  enhancePillOn: {
    backgroundColor: Colors.fold,
  },
  enhancePillText: {
    fontSize: 11.5,
    fontWeight: '800',
    color: Colors.muted,
  },
  enhancePillTextOn: {
    color: Colors.white,
  },
  errorCard: {
    backgroundColor: '#FFF1F2',
    padding: 12,
  },
  errorText: {
    color: Colors.dangerText,
    fontSize: 12,
    fontWeight: '700',
  },
  nameCard: {
    gap: 7,
    padding: 13,
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: '800',
    color: Colors.muted,
  },
  nameInput: {
    paddingVertical: 9,
    paddingHorizontal: 13,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.softSkyBorder,
    backgroundColor: Colors.softSky,
    color: Colors.ink,
    fontSize: 15,
    fontWeight: '700',
  },
});
