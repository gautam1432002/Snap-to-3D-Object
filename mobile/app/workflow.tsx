import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  BackHandler,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, {
  FadeInRight,
  FadeInLeft,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import * as ImagePicker from 'expo-image-picker';
import * as ImageManipulator from 'expo-image-manipulator';
import * as Haptics from 'expo-haptics';
import { X, ChevronLeft } from 'lucide-react-native';

import { Colors } from '../constants/theme';
import { CuttingMatBackground } from '../components/CuttingMatBackground';
import {
  BackStyle,
  DepthPreset,
  VisionExportPayload,
  buildPaletteFromSeed,
  computePerimeterMm,
  normalizeContourPoints,
} from '../services/localVision';
import {
  saveCreation,
  updateCreation,
  getSavedCreations,
  getStats,
  checkAndUnlockBadges,
  incrementScanned,
  getPaperPreference,
  setPaperPreference,
  getAutoEnhancePreference,
  setAutoEnhancePreference,
  getDefaultBackStylePreference,
  CreationItem,
} from '../services/storage';
import {
  ContourPoint,
  SAMPLE_TEMPLATES,
  svgMarkupToDataUri,
} from '../utils/sampleTemplates';
import { generatePrintHtml } from '../utils/pdfTemplate';
import { printHtmlDirectly, sharePrintablePdf } from '../utils/pdfExport';

import { Step1Snap } from '../components/workflow/Step1Snap';
import { Step2Cutout } from '../components/workflow/Step2Cutout';
import { Step3Studio3D } from '../components/workflow/Step3Studio3D';
import { Step4Print } from '../components/workflow/Step4Print';

const STEP_TITLES = [
  '',
  '1. Snap Object',
  '2. Cutout Studio',
  '3. Crisp 3D & Unfold',
  '4. Print & Fold',
];

export default function WorkflowScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{
    sampleId?: string;
    creationId?: string;
    autoPick?: string;
  }>();

  const [currentStep, setCurrentStep] = useState<number>(1);
  const [navDir, setNavDir] = useState<'fwd' | 'back'>('fwd');
  const [scrollLocked, setScrollLocked] = useState<boolean>(false);

  const stepProgress = useSharedValue(25);
  useEffect(() => {
    stepProgress.value = withSpring((currentStep / 4) * 100, {
      damping: 18,
      stiffness: 180,
      mass: 0.8,
    });
  }, [currentStep]);

  const jumpToStep = (next: number) => {
    setNavDir(next >= currentStep ? 'fwd' : 'back');
    setCurrentStep(next);
  };

  // Active Craft Metadata
  const [projectId, setProjectId] = useState<string>(`proj_${Date.now()}`);
  const [isRealPhoto, setIsRealPhoto] = useState<boolean>(false);
  const [selectedSampleId, setSelectedSampleId] = useState<string | null>('crossing');
  const [modelName, setModelName] = useState<string>(SAMPLE_TEMPLATES.crossing.name);
  const [category, setCategory] = useState<string>(SAMPLE_TEMPLATES.crossing.category);
  const [edgeColorHex, setEdgeColorHex] = useState<string>(SAMPLE_TEMPLATES.crossing.edgeColorHex);
  const [paletteSwatches, setPaletteSwatches] = useState<string[]>(
    buildPaletteFromSeed(SAMPLE_TEMPLATES.crossing.edgeColorHex)
  );

  // Step 1 & Step 2 State
  const [capturedUri, setCapturedUri] = useState<string | null>(null);
  const [capturedDataUri, setCapturedDataUri] = useState<string | null>(null);
  const [cutoutBase64, setCutoutBase64] = useState<string | null>(null);
  const [mirroredBase64, setMirroredBase64] = useState<string | null>(null);
  const [solidBackBase64, setSolidBackBase64] = useState<string | null>(null);
  const [enhanceQuality, setEnhanceQuality] = useState<boolean>(true);

  // Step 3 State
  const [contour, setContour] = useState<ContourPoint[]>(SAMPLE_TEMPLATES.crossing.contour);
  const [aspectRatio, setAspectRatio] = useState<number>(0.85);
  const [perimeterMm, setPerimeterMm] = useState<number>(520);
  const [heightCm, setHeightCm] = useState<number>(18);
  const [autoDepthCm, setAutoDepthCm] = useState<number>(2.5);
  const [depthCm, setDepthCm] = useState<number>(2.5);
  const [depthPreset, setDepthPreset] = useState<DepthPreset>('auto');
  const [includeStand, setIncludeStand] = useState<boolean>(true);
  const [backStyle, setBackStyle] = useState<BackStyle>('mirror');

  // Step 4 State
  const [paperSize, setPaperSize] = useState<'A4' | 'Letter'>('A4');
  const [isPrinting, setIsPrinting] = useState<boolean>(false);
  const [isSharing, setIsSharing] = useState<boolean>(false);
  const [glueTimerSec, setGlueTimerSec] = useState<number>(20);
  const [isTimerRunning, setIsTimerRunning] = useState<boolean>(false);

  const activeSample =
    selectedSampleId && SAMPLE_TEMPLATES[selectedSampleId as keyof typeof SAMPLE_TEMPLATES]
      ? SAMPLE_TEMPLATES[selectedSampleId as keyof typeof SAMPLE_TEMPLATES]
      : SAMPLE_TEMPLATES.crossing;
  const activeArtworkUri = cutoutBase64 || svgMarkupToDataUri(activeSample.svgMarkup);

  useEffect(() => {
    Promise.all([
      getPaperPreference(),
      getAutoEnhancePreference(),
      getDefaultBackStylePreference(),
    ]).then(([paper, enh, defBack]) => {
      setPaperSize(paper);
      setEnhanceQuality(enh);
      setBackStyle(defBack);
    });

    const bootFromParams = async () => {
      if (params.creationId) {
        const saved = await getSavedCreations();
        const found = saved.find((c) => c.id === params.creationId);
        if (found) {
          applyCreationItem(found);
          setCurrentStep(3);
          return;
        }
      }
      if (params.sampleId && SAMPLE_TEMPLATES[params.sampleId as keyof typeof SAMPLE_TEMPLATES]) {
        applySampleTemplate(params.sampleId as keyof typeof SAMPLE_TEMPLATES);
        setCurrentStep(2);
        return;
      }
      if (params.autoPick === 'gallery') {
        pickFromGallery();
      }
    };
    bootFromParams();
  }, []);

  useEffect(() => {
    const onBackPress = () => {
      if (currentStep > 1) {
        jumpToStep(currentStep - 1);
        return true;
      }
      return false;
    };
    const sub = BackHandler.addEventListener('hardwareBackPress', onBackPress);
    return () => sub.remove();
  }, [currentStep]);

  useEffect(() => {
    let timer: ReturnType<typeof setInterval> | null = null;
    if (isTimerRunning && glueTimerSec > 0) {
      timer = setInterval(() => setGlueTimerSec((s) => s - 1), 1000);
    } else if (glueTimerSec === 0 && isTimerRunning) {
      setIsTimerRunning(false);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
    return () => {
      if (timer) clearInterval(timer);
    };
  }, [isTimerRunning, glueTimerSec]);

  const applySampleTemplate = (sampleKey: keyof typeof SAMPLE_TEMPLATES) => {
    const tpl = SAMPLE_TEMPLATES[sampleKey];
    setIsRealPhoto(false);
    setCapturedUri(null);
    setCapturedDataUri(null);
    setSelectedSampleId(tpl.id);
    setProjectId(`sample_${tpl.id}_${Date.now()}`);
    setModelName(tpl.name);
    setCategory(tpl.category);
    setEdgeColorHex(tpl.edgeColorHex);
    setPaletteSwatches(buildPaletteFromSeed(tpl.edgeColorHex));
    setHeightCm(tpl.heightCm);
    setAutoDepthCm(tpl.depthCm);
    setDepthCm(tpl.depthCm);
    setDepthPreset('auto');
    setAspectRatio(0.85);
    setIncludeStand(tpl.suggestStand);
    setContour(tpl.contour);
    setPerimeterMm(computePerimeterMm(tpl.contour, tpl.heightCm, 0.85));
    setCutoutBase64(svgMarkupToDataUri(tpl.svgMarkup));
    setMirroredBase64(null);
    setSolidBackBase64(null);
  };

  const applyCreationItem = (c: CreationItem) => {
    setProjectId(c.id);
    setIsRealPhoto(!c.sampleId);
    setSelectedSampleId(c.sampleId || null);
    setModelName(c.name);
    setCategory(c.category);
    const col = c.edgeColorHex || '#2ec4b6';
    setEdgeColorHex(col);
    setPaletteSwatches(c.paletteSwatches?.length ? c.paletteSwatches : buildPaletteFromSeed(col));
    setHeightCm(c.heightCm || 18);
    setAutoDepthCm(c.depthCm || 2.5);
    setDepthCm(c.depthCm || 2.5);
    setDepthPreset('auto');
    setAspectRatio(c.aspectRatio || 0.85);
    setIncludeStand(c.includeStand !== false);
    if (c.backStyle) setBackStyle(c.backStyle);
    if (c.trimmedBase64 || c.trimmedUrl) {
      setCutoutBase64(c.trimmedBase64 || c.trimmedUrl || null);
    } else if (c.sampleId && SAMPLE_TEMPLATES[c.sampleId as keyof typeof SAMPLE_TEMPLATES]) {
      setCutoutBase64(
        svgMarkupToDataUri(SAMPLE_TEMPLATES[c.sampleId as keyof typeof SAMPLE_TEMPLATES].svgMarkup)
      );
    }
    setMirroredBase64(c.mirroredBase64 || null);
    setSolidBackBase64(c.solidBackBase64 || null);
    if (c.contour?.points?.length) {
      const norm = normalizeContourPoints(c.contour.points);
      setContour(norm);
      setPerimeterMm(c.contour.perimeterMm || computePerimeterMm(norm, c.heightCm || 18, c.aspectRatio || 0.85));
    } else if (c.sampleId && SAMPLE_TEMPLATES[c.sampleId as keyof typeof SAMPLE_TEMPLATES]) {
      setContour(SAMPLE_TEMPLATES[c.sampleId as keyof typeof SAMPLE_TEMPLATES].contour);
    }
  };

  const persistProgress = async (
    nextStatus: 'Ready' | 'Building' | 'Built' = 'Ready',
    overrideStep?: number,
    overrideFields?: Partial<CreationItem>
  ) => {
    const stepVal = overrideStep ?? currentStep;
    await checkAndUnlockBadges(stepVal, nextStatus);
    const finalCutout = overrideFields?.trimmedBase64 ?? cutoutBase64;
    const finalContour = overrideFields?.contour?.points ?? contour;
    const finalPerim = overrideFields?.contour?.perimeterMm ?? perimeterMm;
    const finalEdge = overrideFields?.edgeColorHex ?? edgeColorHex;

    await saveCreation({
      id: projectId,
      name: modelName,
      category,
      status: nextStatus,
      buildStep: nextStatus === 'Built' ? 5 : 0,
      totalSteps: 5,
      heightCm: overrideFields?.heightCm ?? heightCm,
      depthCm: overrideFields?.depthCm ?? depthCm,
      aspectRatio: overrideFields?.aspectRatio ?? aspectRatio,
      includeStand: overrideFields?.includeStand ?? includeStand,
      backStyle: overrideFields?.backStyle ?? backStyle,
      sampleId: isRealPhoto ? null : selectedSampleId,
      updatedAt: Date.now(),
      edgeColorHex: finalEdge,
      paletteSwatches: overrideFields?.paletteSwatches ?? paletteSwatches,
      trimmedBase64: finalCutout?.startsWith('data:image/png') ? finalCutout : undefined,
      mirroredBase64: overrideFields?.mirroredBase64 ?? (mirroredBase64 || undefined),
      solidBackBase64: overrideFields?.solidBackBase64 ?? (solidBackBase64 || undefined),
      contour: {
        points: finalContour,
        perimeterMm: finalPerim,
        edgeColorHex: finalEdge,
        smoothness: 'Medium',
      },
    });
  };

  const goToStep = async (next: number) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    jumpToStep(next);
    await persistProgress(next === 4 ? 'Building' : 'Ready', next);
  };

  // ── Step 1 Capture & On-Device Preprocessing (Zero Network) ─────────────────

  const compressAndSetImage = async (uri: string) => {
    try {
      const manip = await ImageManipulator.manipulateAsync(
        uri,
        [{ resize: { width: 900 } }],
        {
          compress: 0.92,
          format: ImageManipulator.SaveFormat.JPEG,
          base64: true,
        }
      );
      if (!manip.base64) {
        throw new Error('Could not encode selected photo.');
      }
      const stats = await getStats();
      const nextNum = Math.max(1, (stats.objectsScanned || 0) + 1);

      setProjectId(`craft_${Date.now()}`);
      setCapturedUri(manip.uri);
      setCapturedDataUri(`data:image/jpeg;base64,${manip.base64}`);
      setCutoutBase64(null);
      setMirroredBase64(null);
      setSolidBackBase64(null);
      setIsRealPhoto(true);
      setSelectedSampleId(null);
      setModelName(`Craft #${nextNum}`);
      setCategory('Custom Scan');
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    } catch (err: any) {
      Alert.alert('Image Error', err?.message || 'Could not process selected photo.');
    }
  };

  const takePhoto = async () => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission Needed', 'Camera access is required to snap an object.');
      return;
    }
    const res = await ImagePicker.launchCameraAsync({ allowsEditing: true, quality: 1 });
    if (!res.canceled && res.assets[0]) {
      await compressAndSetImage(res.assets[0].uri);
    }
  };

  const pickFromGallery = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission Needed', 'Photo library access is required to choose an image.');
      return;
    }
    const res = await ImagePicker.launchImageLibraryAsync({ allowsEditing: true, quality: 1 });
    if (!res.canceled && res.assets[0]) {
      await compressAndSetImage(res.assets[0].uri);
    }
  };

  const confirmCaptureAndLift = async () => {
    if (isRealPhoto && capturedDataUri) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      jumpToStep(2);
    } else if (selectedSampleId) {
      applySampleTemplate(selectedSampleId as keyof typeof SAMPLE_TEMPLATES);
      await incrementScanned();
      await goToStep(2);
    }
  };

  // ── Step 2 On-Device Vision Export Handler ──────────────────────────────────

  const handleVisionExport = async (payload: VisionExportPayload) => {
    const normContour = normalizeContourPoints(payload.contourNorm);
    const nextAspect = payload.aspectRatio || 0.85;
    const nextH = payload.guessedHeightCm || 18;
    const nextD = payload.guessedDepthCm || 3.2;
    const nextEdge = payload.edgeColorHex || '#2ec4b6';
    const nextSwatches = payload.paletteSwatches?.length
      ? payload.paletteSwatches
      : buildPaletteFromSeed(nextEdge);
    const nextPerim = payload.perimeterMm || computePerimeterMm(normContour, nextH, nextAspect);

    setCutoutBase64(payload.trimmedBase64);
    setMirroredBase64(payload.mirroredBase64);
    setSolidBackBase64(payload.solidBackBase64);
    setContour(normContour);
    setAspectRatio(nextAspect);
    setEdgeColorHex(nextEdge);
    setPaletteSwatches(nextSwatches);
    setHeightCm(nextH);
    setAutoDepthCm(nextD);
    setDepthCm(nextD);
    setDepthPreset('auto');
    setIncludeStand(payload.suggestStand !== false);
    setPerimeterMm(nextPerim);

    await incrementScanned();
    await persistProgress('Ready', 3, {
      trimmedBase64: payload.trimmedBase64,
      mirroredBase64: payload.mirroredBase64,
      solidBackBase64: payload.solidBackBase64,
      edgeColorHex: nextEdge,
      paletteSwatches: nextSwatches,
      heightCm: nextH,
      depthCm: nextD,
      aspectRatio: nextAspect,
      includeStand: payload.suggestStand !== false,
      contour: {
        points: normContour,
        perimeterMm: nextPerim,
        edgeColorHex: nextEdge,
        smoothness: 'Medium',
      },
    });
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    jumpToStep(3);
  };

  // ── Step 3 Geometry & Swatch Controls ───────────────────────────────────────

  const handleChangeHeight = (nextH: number) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setHeightCm(nextH);
    setPerimeterMm(computePerimeterMm(contour, nextH, aspectRatio));
  };

  const handleSelectDepthPreset = (preset: DepthPreset) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setDepthPreset(preset);
    const nextD = preset === 'slim' ? 1.5 : preset === 'deep' ? 3.5 : autoDepthCm;
    setDepthCm(nextD);
  };

  const handleSelectEdgeColor = (hex: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setEdgeColorHex(hex);
  };

  const handleChangeBackStyle = (style: BackStyle) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setBackStyle(style);
  };

  // ── Step 4 Offline Print & FileSystem Share ─────────────────────────────────

  const buildPdfHtml = (): string => {
    return generatePrintHtml({
      modelName,
      category,
      paperSize,
      heightCm,
      depthCm,
      aspectRatio,
      moldStyle: 'block',
      includeStand,
      backStyle,
      edgeColorHex,
      perimeterMm,
      contour,
      artworkUri: activeArtworkUri,
    });
  };

  const handlePrintPdf = async () => {
    setIsPrinting(true);
    try {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      const html = buildPdfHtml();
      await printHtmlDirectly(html);
      await checkAndUnlockBadges(4);
    } catch (err: any) {
      Alert.alert('Print Error', err?.message || 'Could not open system print dialog.');
    } finally {
      setIsPrinting(false);
    }
  };

  const handleSharePdf = async () => {
    setIsSharing(true);
    try {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      const html = buildPdfHtml();
      await sharePrintablePdf(html, modelName, paperSize);
      await checkAndUnlockBadges(4);
    } catch (err: any) {
      Alert.alert('PDF Export Error', err?.message || 'Could not share PDF file.');
    } finally {
      setIsSharing(false);
    }
  };

  const handleMarkDone = async () => {
    await updateCreation(projectId, { status: 'Built', buildStep: 5 });
    await persistProgress('Built', 4);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    Alert.alert(
      'Craft Complete!',
      `"${modelName}" is marked Built and saved in Vault!`,
      [{ text: 'View Vault', onPress: () => router.replace({ pathname: '/(tabs)', params: { tab: '2' } }) }]
    );
  };

  return (
    <CuttingMatBackground showTopRuler={false}>
      <View style={styles.flexOne}>
        <View
          style={[
            styles.wfHeader,
            { paddingTop: Math.max(insets.top, 28) + 8 },
          ]}
        >
          <TouchableOpacity
            onPress={() => (currentStep > 1 ? jumpToStep(currentStep - 1) : router.back())}
            style={styles.iconBtn}
          >
            <ChevronLeft size={20} color={Colors.ink} strokeWidth={2.5} />
          </TouchableOpacity>

          <View style={styles.headerCenter}>
            <Text style={styles.wfTitle} numberOfLines={1}>
              {STEP_TITLES[currentStep]}
            </Text>
          </View>

          <TouchableOpacity onPress={() => router.back()} style={styles.iconBtn}>
            <X size={18} color={Colors.ink} strokeWidth={2.5} />
          </TouchableOpacity>
        </View>

        <View style={styles.segmentsRow}>
          {[1, 2, 3, 4].map((st) => {
            const isDone = st < currentStep;
            const isActive = st === currentStep;
            return (
              <View
                key={st}
                style={[
                  styles.segmentBar,
                  isDone && styles.segmentDone,
                  isActive && styles.segmentActive,
                ]}
              />
            );
          })}
        </View>

        <ScrollView
          scrollEnabled={!scrollLocked}
          contentContainerStyle={[
            styles.scrollBody,
            { paddingBottom: Math.max(insets.bottom, 16) + 24 },
          ]}
          showsVerticalScrollIndicator={false}
        >
          <Animated.View
            key={currentStep}
            entering={(navDir === 'fwd' ? FadeInRight : FadeInLeft).duration(220)}
          >
            {currentStep === 1 && (
              <Step1Snap
                capturedUri={capturedUri}
                selectedSampleId={selectedSampleId}
                modelName={modelName}
                onTakePhoto={takePhoto}
                onPickGallery={pickFromGallery}
                onSelectSample={(id) => applySampleTemplate(id)}
                onRetake={() => {
                  setCapturedUri(null);
                  setCapturedDataUri(null);
                  setIsRealPhoto(false);
                  setSelectedSampleId('crossing');
                  applySampleTemplate('crossing');
                }}
                onConfirm={confirmCaptureAndLift}
              />
            )}

            {currentStep === 2 && (
              <Step2Cutout
                photoDataUri={capturedDataUri}
                cutoutUri={cutoutBase64}
                sampleId={selectedSampleId}
                isRealPhoto={isRealPhoto}
                modelName={modelName}
                enhanceQuality={enhanceQuality}
                onChangeName={setModelName}
                onToggleEnhance={(next) => {
                  setEnhanceQuality(next);
                  setAutoEnhancePreference(next);
                }}
                onVisionExport={handleVisionExport}
                onRetake={() => jumpToStep(1)}
                onNext={() => goToStep(3)}
                onScrollLock={setScrollLocked}
              />
            )}

            {currentStep === 3 && (
              <Step3Studio3D
                artworkUri={activeArtworkUri}
                contour={contour}
                edgeColorHex={edgeColorHex}
                paletteSwatches={paletteSwatches}
                heightCm={heightCm}
                depthCm={depthCm}
                depthPreset={depthPreset}
                includeStand={includeStand}
                backStyle={backStyle}
                onChangeHeight={handleChangeHeight}
                onSelectDepthPreset={handleSelectDepthPreset}
                onSelectEdgeColor={handleSelectEdgeColor}
                onChangeBackStyle={handleChangeBackStyle}
                onToggleStand={() => setIncludeStand((v) => !v)}
                onBack={() => jumpToStep(2)}
                onNext={() => goToStep(4)}
                onScrollLock={setScrollLocked}
              />
            )}

            {currentStep === 4 && (
              <Step4Print
                modelName={modelName}
                category={category}
                paperSize={paperSize}
                heightCm={heightCm}
                depthCm={depthCm}
                aspectRatio={aspectRatio}
                includeStand={includeStand}
                backStyle={backStyle}
                edgeColorHex={edgeColorHex}
                perimeterMm={perimeterMm}
                contour={contour}
                artworkUri={activeArtworkUri}
                sampleId={selectedSampleId}
                isRealPhoto={isRealPhoto}
                isPrinting={isPrinting}
                isSharing={isSharing}
                glueTimerSec={glueTimerSec}
                isTimerRunning={isTimerRunning}
                onChangePaperSize={(sz) => {
                  setPaperSize(sz);
                  setPaperPreference(sz);
                }}
                onPrint={handlePrintPdf}
                onShare={handleSharePdf}
                onStartTimer={() => {
                  setGlueTimerSec(20);
                  setIsTimerRunning(true);
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
                }}
                onMarkDone={handleMarkDone}
                onBack={() => jumpToStep(3)}
              />
            )}
          </Animated.View>
        </ScrollView>
      </View>
    </CuttingMatBackground>
  );
}

const styles = StyleSheet.create({
  flexOne: { flex: 1 },
  wfHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 15,
    paddingBottom: 10,
    gap: 8,
  },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: Colors.skyShadow,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.12,
    shadowRadius: 10,
    elevation: 4,
  },
  headerCenter: {
    flex: 1,
    alignItems: 'center',
  },
  wfTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: Colors.ink,
  },
  segmentsRow: {
    flexDirection: 'row',
    gap: 7,
    paddingHorizontal: 16,
    paddingBottom: 14,
  },
  segmentBar: {
    flex: 1,
    height: 6,
    borderRadius: 999,
    backgroundColor: 'rgba(255, 255, 255, 0.58)',
  },
  segmentDone: {
    backgroundColor: '#22C55E',
  },
  segmentActive: {
    backgroundColor: Colors.fold,
  },
  scrollBody: {
    paddingHorizontal: 15,
    paddingTop: 4,
  },
});
