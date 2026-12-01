import React, { useEffect, useMemo, useRef, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, TextInput } from 'react-native';
import { WebView, type WebViewMessageEvent } from 'react-native-webview';
import { RotateCw, RotateCcw, PlusCircle, CheckCircle2 } from 'lucide-react-native';
import { Colors, Shadows } from '../../constants/theme';
import { PaperSheet } from '../PaperSheet';
import { CraftButton } from '../CraftButton';
import { CraftSlider } from '../CraftSlider';
import { PrintSheetIcon } from '../CraftIcons';
import { ContourPoint } from '../../utils/sampleTemplates';
import { buildStudio3DHtml } from '../../utils/threeHtml';
import { PapercraftMeshData } from '../../modules/papercraft-engine/src';

const NativeWebView = WebView as unknown as React.ComponentType<any>;

interface CraftStudioResultStepProps {
  modelName: string;
  artworkUri: string;
  contour?: ContourPoint[];
  edgeColorHex?: string;
  meshData?: PapercraftMeshData | null;
  heightCm: number;
  depthCm: number;
  partCount: number;
  pageCount: number;
  triangleCount: number;
  paperSize: 'A4' | 'Letter';
  pdfAvailable: boolean;
  isExportingPdf: boolean;
  isSharing: boolean;
  isPrinting: boolean;
  onChangeName: (name: string) => void;
  onChangePaperSize: (sz: 'A4' | 'Letter') => void;
  onSharePdf: () => void;
  onPrintPdf: () => void;
  onMarkBuilt: () => void;
  onNewCraft: () => void;
  onScrollLock?: (locked: boolean) => void;
}

export function CraftStudioResultStep({
  modelName,
  artworkUri,
  contour,
  edgeColorHex,
  meshData,
  heightCm,
  depthCm,
  partCount,
  pageCount,
  triangleCount,
  paperSize,
  pdfAvailable,
  isExportingPdf,
  isSharing,
  isPrinting,
  onChangeName,
  onChangePaperSize,
  onSharePdf,
  onPrintPdf,
  onMarkBuilt,
  onNewCraft,
  onScrollLock,
}: CraftStudioResultStepProps) {
  const webViewRef = useRef<any>(null);
  const [spin, setSpin] = useState(true);
  const [unfoldProgress, setUnfoldProgress] = useState(0);
  const [webLoaded, setWebLoaded] = useState(false);

  const initialHtml = useMemo(
    () =>
      buildStudio3DHtml({
        imageUri: artworkUri,
        contour,
        edgeColorHex,
        heightCm,
        depthCm,
        includeStand: true,
        meshData,
        unfoldProgress: 0,
        spin: true,
      }),
    [artworkUri, meshData]
  );

  useEffect(() => {
    if (!webLoaded) return;
    const payload = JSON.stringify({
      imageUri: artworkUri,
      contour,
      edgeColorHex,
      heightCm,
      depthCm,
      meshData,
      unfoldProgress,
      spin,
    });
    webViewRef.current?.injectJavaScript(
      `window.updateStudio3D && window.updateStudio3D(${payload}); true;`
    );
  }, [webLoaded, artworkUri, meshData, unfoldProgress, spin]);

  const toggleSpin = () => {
    const next = !spin;
    setSpin(next);
    webViewRef.current?.injectJavaScript(
      `window.setStudioSpin && window.setStudioSpin(${next}); true;`
    );
  };

  const resetCam = () => {
    setUnfoldProgress(0);
    webViewRef.current?.injectJavaScript(`window.resetStudioCam && window.resetStudioCam(); true;`);
  };

  return (
    <View style={styles.container}>
      <PaperSheet style={styles.stageCard}>
        <View style={styles.viewportInner}>
          <NativeWebView
            ref={webViewRef}
            originWhitelist={['*']}
            source={{ html: initialHtml }}
            style={styles.webview}
            javaScriptEnabled
            domStorageEnabled
            allowFileAccess
            allowFileAccessFromFileURLs
            scrollEnabled={false}
            nestedScrollEnabled={false}
            onLoadEnd={() => setWebLoaded(true)}
            onMessage={(e: WebViewMessageEvent) => {
              try {
                const msg = JSON.parse(e.nativeEvent.data);
                if (msg.type === 'dragStart') onScrollLock?.(true);
                if (msg.type === 'dragEnd') onScrollLock?.(false);
              } catch {}
            }}
          />

          <View style={styles.glassControls}>
            <TouchableOpacity
              onPress={toggleSpin}
              style={[styles.glassBtn, spin && styles.glassBtnOn]}
            >
              <RotateCw size={12} color={spin ? Colors.white : Colors.ink} strokeWidth={2.4} />
              <Text style={[styles.glassBtnText, spin && styles.glassBtnTextOn]}>Spin</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={resetCam} style={styles.glassBtn}>
              <RotateCcw size={12} color={Colors.ink} strokeWidth={2.4} />
              <Text style={styles.glassBtnText}>Reset</Text>
            </TouchableOpacity>
          </View>
        </View>
      </PaperSheet>

      <PaperSheet style={styles.metricsCard}>
        <View style={styles.metricsRow}>
          <View style={styles.metricPill}>
            <Text style={styles.metricText}>
              {partCount} Parts • {pageCount} {pageCount === 1 ? 'Page' : 'Pages'} • {Math.round(heightCm)} cm Tall
            </Text>
          </View>
          <TouchableOpacity
            onPress={() => onChangePaperSize(paperSize === 'A4' ? 'Letter' : 'A4')}
            disabled={isExportingPdf}
            style={styles.paperPill}
            activeOpacity={0.82}
          >
            <Text style={styles.paperPillText}>
              {isExportingPdf ? '...' : paperSize}
            </Text>
          </TouchableOpacity>
        </View>

        <CraftSlider
          label={`Folded 3D ↔ Unfolded 2D (${triangleCount} Triangles)`}
          valueLabel={`${Math.round(unfoldProgress)}%`}
          value={Math.round(unfoldProgress)}
          min={0}
          max={100}
          step={1}
          onChange={setUnfoldProgress}
          onSlidingChange={onScrollLock}
        />

        <TextInput
          value={modelName}
          onChangeText={onChangeName}
          placeholder="Name your 3D papercraft..."
          placeholderTextColor="#94a3b8"
          style={styles.nameInput}
        />
      </PaperSheet>

      <CraftButton
        title="Share / Save Printable PDF"
        variant="primary"
        loading={isSharing || isExportingPdf}
        disabled={!pdfAvailable}
        onPress={onSharePdf}
      />

      <View style={styles.btnRow}>
        <CraftButton
          title="Print Template"
          variant="soft"
          small
          loading={isPrinting}
          disabled={!pdfAvailable}
          icon={<PrintSheetIcon size={17} />}
          onPress={onPrintPdf}
          style={{ flex: 1 }}
        />
        <CraftButton
          title="Mark Built"
          variant="teal"
          small
          icon={<CheckCircle2 size={15} color={Colors.white} strokeWidth={2.4} />}
          onPress={onMarkBuilt}
          style={{ flex: 0.9 }}
        />
      </View>

      <CraftButton
        title="New Craft"
        variant="soft"
        small
        icon={<PlusCircle size={15} color={Colors.ink} strokeWidth={2.3} />}
        onPress={onNewCraft}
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
    height: 278,
    borderRadius: 20,
    backgroundColor: Colors.softSky,
    overflow: 'hidden',
    position: 'relative',
  },
  webview: {
    flex: 1,
    backgroundColor: Colors.softSky,
  },
  glassControls: {
    position: 'absolute',
    bottom: 10,
    alignSelf: 'center',
    flexDirection: 'row',
    gap: 6,
    paddingVertical: 5,
    paddingHorizontal: 8,
    borderRadius: 999,
    backgroundColor: 'rgba(255, 255, 255, 0.90)',
    borderWidth: 1,
    borderColor: Colors.white,
    shadowColor: Colors.skyShadow,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.14,
    shadowRadius: 8,
    elevation: 4,
  },
  glassBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingVertical: 5,
    paddingHorizontal: 12,
    borderRadius: 999,
    backgroundColor: Colors.softSky,
  },
  glassBtnOn: {
    backgroundColor: Colors.black,
  },
  glassBtnText: {
    color: Colors.ink,
    fontSize: 11.5,
    fontWeight: '800',
  },
  glassBtnTextOn: {
    color: Colors.white,
  },
  metricsCard: {
    gap: 11,
    padding: 14,
  },
  metricsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  metricPill: {
    flex: 1,
    paddingVertical: 7,
    paddingHorizontal: 12,
    borderRadius: 999,
    backgroundColor: Colors.softSky,
  },
  metricText: {
    fontSize: 11.5,
    fontWeight: '800',
    color: Colors.ink,
  },
  paperPill: {
    paddingVertical: 7,
    paddingHorizontal: 14,
    borderRadius: 999,
    backgroundColor: Colors.black,
    ...Shadows.pill,
  },
  paperPillText: {
    fontSize: 11.5,
    fontWeight: '800',
    color: Colors.white,
  },
  nameInput: {
    paddingVertical: 9,
    paddingHorizontal: 13,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.softSkyBorder,
    backgroundColor: Colors.softSky,
    color: Colors.ink,
    fontSize: 14.5,
    fontWeight: '700',
  },
  btnRow: {
    flexDirection: 'row',
    gap: 9,
  },
});
