import React, { useEffect } from 'react';
import { View, Text, StyleSheet, Image, ActivityIndicator } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
} from 'react-native-reanimated';
import { AlertCircle, CheckCircle2, RotateCcw } from 'lucide-react-native';
import { Colors, Shadows } from '../../constants/theme';
import { PaperSheet } from '../PaperSheet';
import { CraftButton } from '../CraftButton';
import { OrigamiCubeIcon } from '../CraftIcons';
import { PipelineStage } from '../../modules/papercraft-engine/src';

interface CraftProcessingStepProps {
  inputUri: string | null;
  stage: PipelineStage;
  progress: number;
  message: string;
  errorMsg: string | null;
  onRetry: () => void;
  onCancel: () => void;
}

const STAGES: Array<{ id: PipelineStage; label: string }> = [
  { id: 'detecting', label: 'Detecting Object' },
  { id: 'illustrating', label: 'Cartoon Illustration' },
  { id: 'reconstructing', label: 'Building 3D Mesh' },
  { id: 'unfolding', label: 'Unfolding Template' },
];

export function CraftProcessingStep({
  inputUri,
  stage,
  progress,
  message,
  errorMsg,
  onRetry,
  onCancel,
}: CraftProcessingStepProps) {
  const barWidth = useSharedValue(10);

  useEffect(() => {
    barWidth.value = withSpring(Math.max(8, Math.min(100, progress)), {
      damping: 18,
      stiffness: 160,
    });
  }, [progress]);

  const barStyle = useAnimatedStyle(() => ({
    width: `${barWidth.value}%`,
  }));

  const currentIdx = Math.max(
    0,
    STAGES.findIndex((s) => s.id === stage || (stage === 'rendering_pdf' && s.id === 'unfolding'))
  );

  return (
    <View style={styles.container}>
      <PaperSheet elevated style={styles.stageCard}>
        <View style={styles.previewWrap}>
          {inputUri ? (
            <Image source={{ uri: inputUri }} style={styles.previewImg} resizeMode="contain" />
          ) : (
            <OrigamiCubeIcon size={64} />
          )}
        </View>
      </PaperSheet>

      {errorMsg ? (
        <PaperSheet elevated style={styles.errorCard}>
          <View style={styles.errHead}>
            <AlertCircle size={20} color={Colors.dangerText} strokeWidth={2.4} />
            <Text style={styles.errTitle}>Offline Engine Required</Text>
          </View>
          <Text style={styles.errDesc}>{errorMsg}</Text>
          <View style={styles.errBtns}>
            <CraftButton
              title="Retry"
              variant="primary"
              small
              icon={<RotateCcw size={14} color={Colors.white} strokeWidth={2.4} />}
              onPress={onRetry}
              style={{ flex: 1 }}
            />
            <CraftButton
              title="Back"
              variant="soft"
              small
              onPress={onCancel}
              style={{ flex: 1 }}
            />
          </View>
        </PaperSheet>
      ) : (
        <PaperSheet elevated style={styles.progressCard}>
          <View style={styles.progressHead}>
            <ActivityIndicator size="small" color={Colors.fold} />
            <Text style={styles.progressTitle}>{message || 'Crafting 3D papercraft...'}</Text>
            <Text style={styles.progressPct}>{Math.round(progress)}%</Text>
          </View>

          <View style={styles.track}>
            <Animated.View style={[styles.fillWrap, barStyle]}>
              <LinearGradient
                colors={['#60A5FA', '#246BFD']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={StyleSheet.absoluteFill}
              />
            </Animated.View>
          </View>

          <View style={styles.stageList}>
            {STAGES.map((st, idx) => {
              const done = idx < currentIdx || progress >= 98;
              const active = idx === currentIdx && progress < 98;
              return (
                <View key={st.id} style={styles.stageRow}>
                  <View
                    style={[
                      styles.stageDot,
                      done && styles.stageDotDone,
                      active && styles.stageDotActive,
                    ]}
                  >
                    {done && <CheckCircle2 size={14} color={Colors.white} strokeWidth={2.6} />}
                  </View>
                  <Text
                    style={[
                      styles.stageLabel,
                      done && styles.stageLabelDone,
                      active && styles.stageLabelActive,
                    ]}
                  >
                    {st.label}
                  </Text>
                </View>
              );
            })}
          </View>
        </PaperSheet>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 13 },
  stageCard: {
    borderRadius: 28,
    padding: 12,
  },
  previewWrap: {
    height: 220,
    borderRadius: 20,
    backgroundColor: Colors.softSky,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  previewImg: {
    width: '92%',
    height: '90%',
  },
  progressCard: {
    gap: 13,
    padding: 16,
  },
  progressHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  progressTitle: {
    flex: 1,
    fontSize: 13.5,
    fontWeight: '800',
    color: Colors.ink,
  },
  progressPct: {
    fontSize: 13,
    fontWeight: '900',
    color: Colors.fold,
  },
  track: {
    height: 10,
    borderRadius: 999,
    backgroundColor: Colors.softSky,
    overflow: 'hidden',
  },
  fillWrap: {
    height: '100%',
    borderRadius: 999,
    overflow: 'hidden',
  },
  stageList: {
    gap: 9,
    paddingTop: 2,
  },
  stageRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  stageDot: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: Colors.softSky,
    borderWidth: 1.5,
    borderColor: Colors.softSkyBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stageDotDone: {
    backgroundColor: '#10B981',
    borderColor: '#10B981',
  },
  stageDotActive: {
    backgroundColor: Colors.fold,
    borderColor: Colors.fold,
    ...Shadows.pill,
  },
  stageLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.muted,
  },
  stageLabelDone: {
    color: Colors.ink,
    fontWeight: '700',
  },
  stageLabelActive: {
    color: Colors.fold,
    fontWeight: '800',
  },
  errorCard: {
    backgroundColor: '#FFF1F2',
    gap: 10,
    padding: 16,
  },
  errHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  errTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: Colors.dangerText,
  },
  errDesc: {
    fontSize: 12.5,
    color: '#9F1239',
    lineHeight: 18,
  },
  errBtns: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 4,
  },
});
