import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { SvgXml } from 'react-native-svg';
import {
  Image as ImageIcon,
  Navigation,
  Footprints,
  Sparkles,
  Coffee,
} from 'lucide-react-native';
import { Colors } from '../../constants/theme';
import { PaperSheet } from '../PaperSheet';
import { CraftButton } from '../CraftButton';
import { CameraLensIcon, OrigamiCubeIcon } from '../CraftIcons';
import { SAMPLE_TEMPLATES } from '../../utils/sampleTemplates';

interface CraftCaptureStepProps {
  selectedSampleId: string | null;
  onTakePhoto: () => void;
  onPickGallery: () => void;
  onSelectSample: (sampleId: 'crossing' | 'sneaker' | 'fox' | 'boba') => void;
  onCraftSample: () => void;
}

export function CraftCaptureStep({
  selectedSampleId,
  onTakePhoto,
  onPickGallery,
  onSelectSample,
  onCraftSample,
}: CraftCaptureStepProps) {
  const activeSample =
    selectedSampleId && SAMPLE_TEMPLATES[selectedSampleId as keyof typeof SAMPLE_TEMPLATES]
      ? SAMPLE_TEMPLATES[selectedSampleId as keyof typeof SAMPLE_TEMPLATES]
      : SAMPLE_TEMPLATES.crossing;

  const SAMPLES = [
    {
      id: 'crossing' as const,
      label: 'Crossing',
      renderIcon: (c: string) => <Navigation size={13} color={c} strokeWidth={2.3} />,
    },
    {
      id: 'sneaker' as const,
      label: 'Sneaker',
      renderIcon: (c: string) => <Footprints size={13} color={c} strokeWidth={2.3} />,
    },
    {
      id: 'fox' as const,
      label: 'Fox',
      renderIcon: (c: string) => <Sparkles size={13} color={c} strokeWidth={2.3} />,
    },
    {
      id: 'boba' as const,
      label: 'Boba',
      renderIcon: (c: string) => <Coffee size={13} color={c} strokeWidth={2.3} />,
    },
  ];

  return (
    <View style={styles.container}>
      <PaperSheet style={styles.stageCard}>
        <View style={styles.viewportInner}>
          <View style={[styles.corner, styles.cornerTL]} />
          <View style={[styles.corner, styles.cornerTR]} />
          <View style={[styles.corner, styles.cornerBL]} />
          <View style={[styles.corner, styles.cornerBR]} />

          <View style={styles.sampleWrap}>
            <SvgXml xml={activeSample.svgMarkup} width={166} height={166} />
            <View style={styles.samplePill}>
              <Text style={styles.sampleLabel}>
                Ready Sample: {activeSample.name}
              </Text>
            </View>
          </View>

          <View style={styles.tipPill} pointerEvents="none">
            <Text style={styles.tipText} numberOfLines={1}>
              Automatic 3D Cartoon Lift — just snap or choose any photo
            </Text>
          </View>
        </View>
      </PaperSheet>

      <View style={styles.controlsBox}>
        <CraftButton
          title="Take Photo"
          variant="primary"
          icon={<CameraLensIcon size={20} />}
          onPress={onTakePhoto}
        />
        <CraftButton
          title="Choose from Gallery"
          variant="soft"
          icon={<ImageIcon size={18} color={Colors.ink} strokeWidth={2.2} />}
          onPress={onPickGallery}
        />

        <PaperSheet style={styles.sampleBox}>
          <Text style={styles.sampleHead}>Or inspect a built-in 3D sample:</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.chipRow}
          >
            {SAMPLES.map((item) => {
              const active = (selectedSampleId || 'crossing') === item.id;
              return (
                <TouchableOpacity
                  key={item.id}
                  onPress={() => onSelectSample(item.id)}
                  style={[styles.chip, active && styles.chipActive]}
                  activeOpacity={0.8}
                >
                  {item.renderIcon(active ? Colors.white : Colors.ink)}
                  <Text style={[styles.chipText, active && styles.chipTextActive]}>
                    {item.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </PaperSheet>

        <CraftButton
          title={`Open "${activeSample.shortName}" in 3D`}
          variant="teal"
          icon={<OrigamiCubeIcon size={18} />}
          onPress={onCraftSample}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 13 },
  stageCard: {
    borderRadius: 28,
    padding: 12,
  },
  viewportInner: {
    height: 252,
    borderRadius: 20,
    backgroundColor: Colors.softSky,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    position: 'relative',
  },
  corner: {
    position: 'absolute',
    width: 24,
    height: 24,
    borderWidth: 3.5,
    borderColor: Colors.fold,
    borderRadius: 5,
    zIndex: 6,
  },
  cornerTL: { top: 12, left: 12, borderRightWidth: 0, borderBottomWidth: 0 },
  cornerTR: { top: 12, right: 12, borderLeftWidth: 0, borderBottomWidth: 0 },
  cornerBL: { bottom: 12, left: 12, borderRightWidth: 0, borderTopWidth: 0 },
  cornerBR: { bottom: 12, right: 12, borderLeftWidth: 0, borderTopWidth: 0 },
  sampleWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingBottom: 22,
  },
  samplePill: {
    backgroundColor: Colors.white,
    paddingVertical: 4,
    paddingHorizontal: 12,
    borderRadius: 999,
  },
  sampleLabel: {
    color: Colors.ink,
    fontSize: 11.5,
    fontWeight: '800',
  },
  tipPill: {
    position: 'absolute',
    bottom: 8,
    left: 10,
    right: 10,
    backgroundColor: 'rgba(255, 255, 255, 0.92)',
    paddingVertical: 5,
    paddingHorizontal: 10,
    borderRadius: 999,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.white,
  },
  tipText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: Colors.ink,
  },
  controlsBox: { gap: 10 },
  sampleBox: {
    padding: 13,
    gap: 9,
  },
  sampleHead: {
    fontSize: 12.5,
    fontWeight: '800',
    color: Colors.ink,
  },
  chipRow: { gap: 8 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 7,
    paddingHorizontal: 13,
    borderRadius: 999,
    backgroundColor: Colors.softSky,
  },
  chipActive: {
    backgroundColor: Colors.black,
  },
  chipText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.ink,
  },
  chipTextActive: {
    color: Colors.white,
    fontWeight: '800',
  },
});
