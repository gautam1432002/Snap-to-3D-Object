import React, { useEffect, useRef, useState } from 'react';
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
import Animated, { FadeInRight, FadeInLeft } from 'react-native-reanimated';
import * as ImagePicker from 'expo-image-picker';
import * as FileSystem from 'expo-file-system/legacy';
import * as Haptics from 'expo-haptics';
import { X, ChevronLeft } from 'lucide-react-native';

import { Colors } from '../constants/theme';
import { CuttingMatBackground } from '../components/CuttingMatBackground';
import {
  PapercraftMeshData,
  PipelineStage,
  exportPapercraftPdf,
  generatePapercraft,
  subscribePipelineProgress,
} from '../modules/papercraft-engine/src';
import {
  CreationItem,
  checkAndUnlockBadges,
  getPaperPreference,
  getSavedCreations,
  getStats,
  getTargetHeightPreference,
  incrementScanned,
  saveCreation,
  setPaperPreference,
  updateCreation,
} from '../services/storage';
import {
  ContourPoint,
  SAMPLE_TEMPLATES,
  svgMarkupToDataUri,
} from '../utils/sampleTemplates';
import {
  printHtmlDirectly,
  printNativePdfFile,
  shareNativePdfFile,
  sharePrintablePdf,
} from '../utils/pdfExport';

import { CraftCaptureStep } from '../components/workflow/CraftCaptureStep';
import { CraftProcessingStep } from '../components/workflow/CraftProcessingStep';
import { CraftStudioResultStep } from '../components/workflow/CraftStudioResultStep';

const STEP_TITLES = [
  '',
  '1. Capture Object',
  '2. Crafting 3D Model',
  '3. 3D Preview & PDF',
];

function buildSamplePdfFallbackHtml(opts: {
  name: string;
  paperSize: 'A4' | 'Letter';
  heightCm: number;
  depthCm: number;
  edgeColorHex: string;
  contour: ContourPoint[];
  artworkUri: string;
}): string {
  const isLetter = opts.paperSize === 'Letter';
  const pw = isLetter ? 215.9 : 210;
  const ph = isLetter ? 279.4 : 297;
  const objH = opts.heightCm * 10;
  const objW = objH * 0.85;
  const maxW = (pw - 36) / 2;
  const maxH = ph - 70;
  const scale = Math.min(1, maxW / objW, maxH / objH);
  const dw = objW * scale;
  const dh = objH * scale;
  const fx = 15;
  const bx = 21 + maxW;
  const fy = 32;
  const poly = (ox: number, mirror: boolean) =>
    opts.contour
      .map((p) => `${(ox + (mirror ? 1 - p.x : p.x) * dw).toFixed(1)},${(fy + p.y * dh).toFixed(1)}`)
      .join(' ');
  const cxB = bx + dw / 2;
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><style>@page{size:${pw}mm ${ph}mm;margin:0}body{margin:0;background:#fff;font-family:sans-serif}</style></head><body>
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${pw} ${ph}" style="width:${pw}mm;height:${ph}mm;display:block">
      <text x="15" y="16" font-size="4.6" font-weight="800" fill="#0F2238">FOLDLY SAMPLE • ${opts.name.toUpperCase()} (${opts.paperSize})</text>
      <rect x="${pw - 65}" y="11" width="50" height="4.2" fill="#FFB020" stroke="#0F2238" stroke-width="0.4"/>
      <text x="${pw - 40}" y="19" text-anchor="middle" font-size="3.2" fill="#0F2238">Scale Check: 50 mm</text>
      <image href="${opts.artworkUri}" x="${fx}" y="${fy}" width="${dw}" height="${dh}" preserveAspectRatio="xMidYMid meet"/>
      <polygon points="${poly(fx, false)}" fill="none" stroke="#E63946" stroke-width="0.7"/>
      <g transform="translate(${2 * cxB},0) scale(-1,1)"><image href="${opts.artworkUri}" x="${bx}" y="${fy}" width="${dw}" height="${dh}" preserveAspectRatio="xMidYMid meet"/></g>
      <polygon points="${poly(bx, true)}" fill="none" stroke="#E63946" stroke-width="0.7"/>
      <rect x="15" y="${ph - 52}" width="${pw - 30}" height="${Math.max(14, opts.depthCm * 10)}" fill="${opts.edgeColorHex}" fill-opacity="0.25" stroke="#246BFD" stroke-dasharray="2.5 1.8" stroke-width="0.7"/>
      <text x="${pw / 2}" y="${ph - 55}" text-anchor="middle" font-size="3.6" font-weight="700" fill="#0F2238">PERIMETER SIDE DEPTH STRIP (${opts.depthCm} cm)</text>
    </svg></body></html>`;
}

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

  // Active project state
  const [craftId, setCraftId] = useState<string>(`craft_${Date.now()}`);
  const [modelName, setModelName] = useState<string>('My 3D Craft');
  const [category, setCategory] = useState<string>('3D Papercraft');
  const [selectedSampleId, setSelectedSampleId] = useState<string | null>('crossing');
  const [inputPhotoUri, setInputPhotoUri] = useState<string | null>(null);

  // Native pipeline progress & error
  const [pipelineStage, setPipelineStage] = useState<PipelineStage>('detecting');
  const [pipelineProgress, setPipelineProgress] = useState<number>(10);
  const [pipelineMessage, setPipelineMessage] = useState<string>('Preparing offline AI...');
  const [pipelineError, setPipelineError] = useState<string | null>(null);

  // Result artifacts
  const [cutoutUri, setCutoutUri] = useState<string | null>(null);
  const [cartoonUri, setCartoonUri] = useState<string | null>(null);
  const [cartoonWebDataUri, setCartoonWebDataUri] = useState<string | null>(null);
  const [meshJsonUri, setMeshJsonUri] = useState<string | null>(null);
  const [pdfUri, setPdfUri] = useState<string | null>(null);
  const [meshData, setMeshData] = useState<PapercraftMeshData | null>(null);
  const [heightCm, setHeightCm] = useState<number>(16);
  const [depthCm, setDepthCm] = useState<number>(1.8);
  const [partCount, setPartCount] = useState<number>(1);
  const [pageCount, setPageCount] = useState<number>(1);
  const [triangleCount, setTriangleCount] = useState<number>(64);
  const [baseStandSuggested, setBaseStandSuggested] = useState<boolean>(false);

  const [paperSize, setPaperSize] = useState<'A4' | 'Letter'>('A4');
  const [defaultHeightPref, setDefaultHeightPref] = useState<12 | 16 | 20>(16);
  const [isExportingPdf, setIsExportingPdf] = useState<boolean>(false);
  const [isSharing, setIsSharing] = useState<boolean>(false);
  const [isPrinting, setIsPrinting] = useState<boolean>(false);

  const runTokenRef = useRef<number>(0);

  const jumpToStep = (next: number) => {
    setNavDir(next >= currentStep ? 'fwd' : 'back');
    setCurrentStep(next);
  };

  useEffect(() => {
    const sub = subscribePipelineProgress((ev) => {
      setPipelineStage(ev.stage);
      setPipelineProgress(ev.progress);
      setPipelineMessage(ev.message);
    });
    return () => sub.remove();
  }, []);

  useEffect(() => {
    let active = true;
    const init = async () => {
      const [paper, targetH] = await Promise.all([
        getPaperPreference(),
        getTargetHeightPreference(),
      ]);
      if (!active) return;
      setPaperSize(paper);
      setDefaultHeightPref(targetH);

      if (params.creationId) {
        const saved = await getSavedCreations();
        const found = saved.find((c) => c.id === params.creationId);
        if (found) {
          await loadCreationIntoStudio(found);
          setCurrentStep(3);
          return;
        }
      }
      if (params.sampleId && SAMPLE_TEMPLATES[params.sampleId as keyof typeof SAMPLE_TEMPLATES]) {
        applySample(params.sampleId as keyof typeof SAMPLE_TEMPLATES);
        setCurrentStep(3);
        return;
      }
      if (params.autoPick === 'gallery') {
        pickFromGallery(paper, targetH);
      }
    };
    init();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const onBackPress = () => {
      if (currentStep > 1) {
        jumpToStep(1);
        return true;
      }
      return false;
    };
    const sub = BackHandler.addEventListener('hardwareBackPress', onBackPress);
    return () => sub.remove();
  }, [currentStep]);

  const readCartoonForWebView = async (fileUri: string): Promise<string | null> => {
    try {
      const b64 = await FileSystem.readAsStringAsync(fileUri, {
        encoding: FileSystem.EncodingType.Base64,
      });
      return `data:image/png;base64,${b64}`;
    } catch {
      return fileUri;
    }
  };

  const readMeshJson = async (fileUri: string): Promise<PapercraftMeshData | null> => {
    try {
      const text = await FileSystem.readAsStringAsync(fileUri);
      return JSON.parse(text) as PapercraftMeshData;
    } catch {
      return null;
    }
  };

  const applySample = (key: keyof typeof SAMPLE_TEMPLATES) => {
    const tpl = SAMPLE_TEMPLATES[key];
    setSelectedSampleId(tpl.id);
    setCraftId(`sample_${tpl.id}_${Date.now()}`);
    setModelName(tpl.name);
    setCategory(tpl.category);
    setCutoutUri(null);
    setCartoonUri(null);
    setCartoonWebDataUri(svgMarkupToDataUri(tpl.svgMarkup));
    setMeshJsonUri(null);
    setPdfUri(null);
    setMeshData(null);
    setHeightCm(tpl.heightCm);
    setDepthCm(tpl.depthCm);
    setPartCount(3);
    setPageCount(1);
    setTriangleCount(Math.max(40, tpl.contour.length * 4));
    setBaseStandSuggested(tpl.suggestStand);
  };

  const loadCreationIntoStudio = async (c: CreationItem) => {
    setCraftId(c.craftId || c.id);
    setModelName(c.name);
    setCategory(c.category);
    setSelectedSampleId(c.sampleId || null);
    setCutoutUri(c.cutoutUri || null);
    setCartoonUri(c.cartoonUri || null);
    setMeshJsonUri(c.meshJsonUri || null);
    setPdfUri(c.pdfUri || null);
    setHeightCm(c.heightCm || 16);
    setDepthCm(c.depthCm || 1.8);
    setPartCount(c.partCount || 3);
    setPageCount(c.pageCount || 1);
    setTriangleCount(c.triangleCount || 64);
    setBaseStandSuggested(!!c.baseStandSuggested);
    if (c.paperSize) setPaperSize(c.paperSize);

    if (c.cartoonUri) {
      setCartoonWebDataUri(await readCartoonForWebView(c.cartoonUri));
    } else if (c.sampleId && SAMPLE_TEMPLATES[c.sampleId as keyof typeof SAMPLE_TEMPLATES]) {
      const tpl = SAMPLE_TEMPLATES[c.sampleId as keyof typeof SAMPLE_TEMPLATES];
      setCartoonWebDataUri(svgMarkupToDataUri(tpl.svgMarkup));
    }
    if (c.meshJsonUri) {
      setMeshData(await readMeshJson(c.meshJsonUri));
    } else {
      setMeshData(null);
    }
  };

  const runOfflinePipeline = async (
    photoUri: string,
    paper: 'A4' | 'Letter' = paperSize,
    targetH: number = defaultHeightPref
  ) => {
    const token = ++runTokenRef.current;
    setInputPhotoUri(photoUri);
    setPipelineError(null);
    setPipelineStage('detecting');
    setPipelineProgress(8);
    setPipelineMessage('Detecting object & removing background...');
    jumpToStep(2);

    try {
      const res = await generatePapercraft(photoUri, {
        paperSize: paper,
        targetHeightCm: targetH,
      });
      if (runTokenRef.current !== token) return;

      const stats = await getStats();
      const nextNum = Math.max(1, (stats.objectsScanned || 0) + 1);
      const nextTitle = `Cartoon Craft #${nextNum}`;

      const [webDataUri, loadedMesh] = await Promise.all([
        readCartoonForWebView(res.cartoonUri),
        readMeshJson(res.meshJsonUri),
      ]);

      setCraftId(res.craftId);
      setSelectedSampleId(null);
      setModelName(nextTitle);
      setCategory('3D Papercraft');
      setCutoutUri(res.cutoutUri);
      setCartoonUri(res.cartoonUri);
      setCartoonWebDataUri(webDataUri);
      setMeshJsonUri(res.meshJsonUri);
      setPdfUri(res.pdfUri);
      setMeshData(loadedMesh);
      setHeightCm(res.heightCm);
      setDepthCm(res.depthCm);
      setPartCount(res.partCount);
      setPageCount(res.pageCount);
      setTriangleCount(res.triangleCount);
      setBaseStandSuggested(res.baseStandSuggested);

      await incrementScanned();
      await checkAndUnlockBadges(3);
      await saveCreation({
        id: res.craftId,
        craftId: res.craftId,
        name: nextTitle,
        category: '3D Papercraft',
        cutoutUri: res.cutoutUri,
        cartoonUri: res.cartoonUri,
        meshJsonUri: res.meshJsonUri,
        pdfUri: res.pdfUri,
        status: 'Ready',
        heightCm: res.heightCm,
        depthCm: res.depthCm,
        partCount: res.partCount,
        pageCount: res.pageCount,
        triangleCount: res.triangleCount,
        baseStandSuggested: res.baseStandSuggested,
        paperSize: paper,
        updatedAt: Date.now(),
      });

      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      jumpToStep(3);
    } catch (err: any) {
      if (runTokenRef.current !== token) return;
      setPipelineError(
        err?.message ||
          'Offline native AI pipeline could not run. Ensure you are running the Expo Development Build with bundled ONNX models.'
      );
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    }
  };

  const takePhoto = async () => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission Needed', 'Camera access is required to capture an object.');
      return;
    }
    const res = await ImagePicker.launchCameraAsync({ allowsEditing: false, quality: 1 });
    if (!res.canceled && res.assets[0]) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      await runOfflinePipeline(res.assets[0].uri);
    }
  };

  const pickFromGallery = async (
    paper: 'A4' | 'Letter' = paperSize,
    targetH: number = defaultHeightPref
  ) => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission Needed', 'Photo library access is required to choose an image.');
      return;
    }
    const res = await ImagePicker.launchImageLibraryAsync({ allowsEditing: false, quality: 1 });
    if (!res.canceled && res.assets[0]) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      await runOfflinePipeline(res.assets[0].uri, paper, targetH);
    }
  };

  const handleOpenSample = async () => {
    if (!selectedSampleId) return;
    const key = selectedSampleId as keyof typeof SAMPLE_TEMPLATES;
    const tpl = SAMPLE_TEMPLATES[key];
    applySample(key);
    await incrementScanned();
    await checkAndUnlockBadges(3);
    await saveCreation({
      id: `sample_${tpl.id}`,
      name: tpl.name,
      category: tpl.category,
      status: 'Ready',
      heightCm: tpl.heightCm,
      depthCm: tpl.depthCm,
      partCount: 3,
      pageCount: 1,
      triangleCount: Math.max(40, tpl.contour.length * 4),
      baseStandSuggested: tpl.suggestStand,
      paperSize,
      sampleId: tpl.id,
      edgeColorHex: tpl.edgeColorHex,
      contour: {
        points: tpl.contour,
        perimeterMm: 520,
        edgeColorHex: tpl.edgeColorHex,
        smoothness: 'Medium',
      },
      updatedAt: Date.now(),
    });
    jumpToStep(3);
  };

  const handleChangePaperSize = async (nextSize: 'A4' | 'Letter') => {
    setPaperSize(nextSize);
    await setPaperPreference(nextSize);
    if (meshJsonUri && cartoonUri) {
      setIsExportingPdf(true);
      try {
        const res = await exportPapercraftPdf({
          meshJsonUri,
          cartoonUri,
          paperSize: nextSize,
          title: modelName,
        });
        setPdfUri(res.pdfUri);
        setPageCount(res.pageCount);
        await updateCreation(craftId, {
          pdfUri: res.pdfUri,
          pageCount: res.pageCount,
          paperSize: nextSize,
        });
      } catch (err: any) {
        Alert.alert('PDF Export Error', err?.message || 'Could not re-export PDF.');
      } finally {
        setIsExportingPdf(false);
      }
    }
  };

  const handleSharePdf = async () => {
    setIsSharing(true);
    try {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      if (pdfUri) {
        await shareNativePdfFile(pdfUri, modelName, paperSize);
      } else if (selectedSampleId) {
        const tpl = SAMPLE_TEMPLATES[selectedSampleId as keyof typeof SAMPLE_TEMPLATES];
        const html = buildSamplePdfFallbackHtml({
          name: modelName,
          paperSize,
          heightCm,
          depthCm,
          edgeColorHex: tpl.edgeColorHex,
          contour: tpl.contour,
          artworkUri: svgMarkupToDataUri(tpl.svgMarkup),
        });
        await sharePrintablePdf(html, modelName, paperSize);
      }
      await checkAndUnlockBadges(3, 'Printed');
    } catch (err: any) {
      Alert.alert('PDF Share Error', err?.message || 'Could not share PDF.');
    } finally {
      setIsSharing(false);
    }
  };

  const handlePrintPdf = async () => {
    setIsPrinting(true);
    try {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      if (pdfUri) {
        await printNativePdfFile(pdfUri);
      } else if (selectedSampleId) {
        const tpl = SAMPLE_TEMPLATES[selectedSampleId as keyof typeof SAMPLE_TEMPLATES];
        const html = buildSamplePdfFallbackHtml({
          name: modelName,
          paperSize,
          heightCm,
          depthCm,
          edgeColorHex: tpl.edgeColorHex,
          contour: tpl.contour,
          artworkUri: svgMarkupToDataUri(tpl.svgMarkup),
        });
        await printHtmlDirectly(html);
      }
      await checkAndUnlockBadges(3, 'Printed');
    } catch (err: any) {
      Alert.alert('Print Error', err?.message || 'Could not open system print dialog.');
    } finally {
      setIsPrinting(false);
    }
  };

  const handleMarkBuilt = async () => {
    await updateCreation(selectedSampleId ? `sample_${selectedSampleId}` : craftId, {
      status: 'Built',
      name: modelName,
    });
    await checkAndUnlockBadges(3, 'Built');
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    Alert.alert(
      'Craft Complete!',
      `"${modelName}" is marked Built in your Craft Vault!`,
      [{ text: 'View Vault', onPress: () => router.replace({ pathname: '/(tabs)', params: { tab: '2' } }) }]
    );
  };

  const activeSample =
    selectedSampleId && SAMPLE_TEMPLATES[selectedSampleId as keyof typeof SAMPLE_TEMPLATES]
      ? SAMPLE_TEMPLATES[selectedSampleId as keyof typeof SAMPLE_TEMPLATES]
      : null;

  return (
    <CuttingMatBackground showTopRuler={false}>
      <View style={styles.flexOne}>
        <View style={[styles.wfHeader, { paddingTop: Math.max(insets.top, 28) + 8 }]}>
          <TouchableOpacity
            onPress={() => (currentStep > 1 ? jumpToStep(1) : router.back())}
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
          {[1, 2, 3].map((st) => {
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
              <CraftCaptureStep
                selectedSampleId={selectedSampleId}
                onTakePhoto={takePhoto}
                onPickGallery={() => pickFromGallery()}
                onSelectSample={(id) => applySample(id)}
                onCraftSample={handleOpenSample}
              />
            )}

            {currentStep === 2 && (
              <CraftProcessingStep
                inputUri={inputPhotoUri}
                stage={pipelineStage}
                progress={pipelineProgress}
                message={pipelineMessage}
                errorMsg={pipelineError}
                onRetry={() => {
                  if (inputPhotoUri) runOfflinePipeline(inputPhotoUri);
                }}
                onCancel={() => jumpToStep(1)}
              />
            )}

            {currentStep === 3 && (
              <CraftStudioResultStep
                modelName={modelName}
                artworkUri={cartoonWebDataUri || svgMarkupToDataUri(SAMPLE_TEMPLATES.crossing.svgMarkup)}
                contour={activeSample?.contour}
                edgeColorHex={activeSample?.edgeColorHex}
                meshData={meshData}
                heightCm={heightCm}
                depthCm={depthCm}
                partCount={partCount}
                pageCount={pageCount}
                triangleCount={triangleCount}
                paperSize={paperSize}
                pdfAvailable={!!pdfUri || !!selectedSampleId}
                isExportingPdf={isExportingPdf}
                isSharing={isSharing}
                isPrinting={isPrinting}
                onChangeName={(nextName) => {
                  setModelName(nextName);
                  updateCreation(selectedSampleId ? `sample_${selectedSampleId}` : craftId, { name: nextName });
                }}
                onChangePaperSize={handleChangePaperSize}
                onSharePdf={handleSharePdf}
                onPrintPdf={handlePrintPdf}
                onMarkBuilt={handleMarkBuilt}
                onNewCraft={() => jumpToStep(1)}
                onScrollLock={setScrollLocked}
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
