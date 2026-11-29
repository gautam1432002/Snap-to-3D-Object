import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
} from 'react-native';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, {
  FadeInDown,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { SvgXml } from 'react-native-svg';
import * as Haptics from 'expo-haptics';
import { ArrowRight, Clock, Ruler } from 'lucide-react-native';
import { Colors, Shadows } from '../../constants/theme';
import { PaperSheet } from '../PaperSheet';
import { MakerBadgeIcon, ScissorsLiftIcon } from '../CraftIcons';
import { SAMPLE_TEMPLATES, SampleTemplate } from '../../utils/sampleTemplates';

const PACK_LIST: SampleTemplate[] = [
  SAMPLE_TEMPLATES.sneaker,
  SAMPLE_TEMPLATES.fox,
  SAMPLE_TEMPLATES.boba,
  SAMPLE_TEMPLATES.crossing,
];

function PackTemplateCard({
  tpl,
  index,
  onSelect,
}: {
  tpl: SampleTemplate;
  index: number;
  onSelect: () => void;
}) {
  const scale = useSharedValue(1);
  const pressStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const isEasy = tpl.difficulty === 'Easy';

  return (
    <Animated.View entering={FadeInDown.duration(260).delay(index * 45).springify()}>
      <Animated.View style={pressStyle}>
        <Pressable
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
            onSelect();
          }}
          onPressIn={() => {
            scale.value = withSpring(0.975, { damping: 16, stiffness: 280 });
          }}
          onPressOut={() => {
            scale.value = withSpring(1, { damping: 16, stiffness: 250 });
          }}
        >
          <PaperSheet elevated style={styles.packCard}>
            <View style={styles.packTopRow}>
              <View style={styles.svgBoxShadow}>
                <LinearGradient
                  colors={['#F2F8FF', '#DCEEFF']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.svgBox}
                >
                  <SvgXml xml={tpl.svgMarkup} width={76} height={76} />
                </LinearGradient>
              </View>

              <View style={styles.packInfo}>
                <View style={styles.tagRow}>
                  <View
                    style={[
                      styles.diffPill,
                      isEasy ? styles.diffEasy : styles.diffMed,
                    ]}
                  >
                    <Text
                      style={[
                        styles.diffText,
                        isEasy ? styles.diffEasyText : styles.diffMedText,
                      ]}
                    >
                      {tpl.difficulty}
                    </Text>
                  </View>
                  <View style={styles.catPill}>
                    <Text style={styles.catText}>{tpl.category}</Text>
                  </View>
                </View>

                <Text style={styles.packName} numberOfLines={1}>
                  {tpl.name}
                </Text>

                <View style={styles.metricsRow}>
                  <View style={styles.metricChip}>
                    <Ruler size={12} color={Colors.muted} strokeWidth={2.3} />
                    <Text style={styles.metricText}>
                      {tpl.heightCm}×{tpl.depthCm} cm
                    </Text>
                  </View>
                  <View style={styles.metricChip}>
                    <Clock size={12} color={Colors.muted} strokeWidth={2.3} />
                    <Text style={styles.metricText}>~{tpl.estMinutes} min</Text>
                  </View>
                </View>
              </View>
            </View>

            <View style={styles.tipBox}>
              <MakerBadgeIcon size={20} />
              <Text style={styles.tipText} numberOfLines={2}>
                {tpl.buildTip}
              </Text>
            </View>

            <View style={styles.packFooter}>
              <Text style={styles.styleLabel}>
                {tpl.moldStyle === 'block' ? '3D Hollow Block' : 'Crisp Standee'}
              </Text>
              <View style={styles.openPillOuter}>
                <LinearGradient
                  colors={['#222B3B', '#0D121C']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.openPill}
                >
                  <Text style={styles.openPillText}>Open in 3D</Text>
                  <ArrowRight size={13} color={Colors.white} strokeWidth={2.6} />
                </LinearGradient>
              </View>
            </View>
          </PaperSheet>
        </Pressable>
      </Animated.View>
    </Animated.View>
  );
}

export const PacksTabView = React.memo(function PacksTabView() {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const launchTemplate = (sampleId: string) => {
    router.push({
      pathname: '/workflow',
      params: { sampleId },
    });
  };

  return (
    <ScrollView
      contentContainerStyle={[
        styles.scrollContent,
        {
          paddingTop: Math.max(insets.top, 28) + 8,
          paddingBottom: Math.max(insets.bottom, 16) + 106,
        },
      ]}
      showsVerticalScrollIndicator={false}
      nestedScrollEnabled
    >
      <View style={styles.headerRow}>
        <View>
          <Text style={styles.packsTitle}>Craft Packs</Text>
          <Text style={styles.packsSub}>Instant 3D ready-to-fold templates</Text>
        </View>
        <View style={styles.countPillOuter}>
          <LinearGradient
            colors={['#FFFFFF', '#EEF5FF']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.countPill}
          >
            <Text style={styles.countPillText}>{PACK_LIST.length} Ready</Text>
          </LinearGradient>
        </View>
      </View>

      {PACK_LIST.map((tpl, idx) => (
        <PackTemplateCard
          key={tpl.id}
          tpl={tpl}
          index={idx}
          onSelect={() => launchTemplate(tpl.id)}
        />
      ))}

      <PaperSheet style={styles.craftNote}>
        <View style={styles.noteTitleRow}>
          <ScissorsLiftIcon size={19} />
          <Text style={styles.craftNoteTitle}>Paper & Folding Tip</Text>
        </View>
        <Text style={styles.craftNoteText}>
          Print at 100% scale on 180–250 gsm matte cardstock and lightly score blue dashed fold lines before creasing.
        </Text>
      </PaperSheet>
    </ScrollView>
  );
});

const styles = StyleSheet.create({
  scrollContent: {
    paddingHorizontal: 16,
    gap: 14,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  packsTitle: {
    fontSize: 30,
    fontWeight: '900',
    color: Colors.white,
    textShadowColor: 'rgba(14, 76, 117, 0.36)',
    textShadowOffset: { width: 0, height: 3 },
    textShadowRadius: 8,
    letterSpacing: -0.5,
  },
  packsSub: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#123956',
    marginTop: 1,
  },
  countPillOuter: {
    borderRadius: 999,
    backgroundColor: Colors.white,
    ...Shadows.pill,
  },
  countPill: {
    paddingVertical: 7,
    paddingHorizontal: 13,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.96)',
  },
  countPillText: {
    fontSize: 12,
    fontWeight: '800',
    color: Colors.ink,
  },
  packCard: {
    gap: 11,
    padding: 14,
  },
  packTopRow: {
    flexDirection: 'row',
    gap: 12,
    alignItems: 'center',
  },
  svgBoxShadow: {
    borderRadius: 22,
    ...Shadows.pill,
    elevation: 4,
  },
  svgBox: {
    width: 90,
    height: 90,
    borderRadius: 22,
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.96)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  packInfo: {
    flex: 1,
    gap: 6,
  },
  tagRow: {
    flexDirection: 'row',
    gap: 6,
  },
  diffPill: {
    paddingVertical: 3,
    paddingHorizontal: 8,
    borderRadius: 99,
  },
  diffEasy: { backgroundColor: '#DCFCE7' },
  diffMed: { backgroundColor: '#FEF3C7' },
  diffText: { fontSize: 10.5, fontWeight: '800' },
  diffEasyText: { color: '#15803D' },
  diffMedText: { color: '#B45309' },
  catPill: {
    paddingVertical: 3,
    paddingHorizontal: 8,
    borderRadius: 99,
    backgroundColor: Colors.softSky,
  },
  catText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: Colors.fold,
  },
  packName: {
    fontSize: 16.5,
    fontWeight: '800',
    color: Colors.ink,
  },
  metricsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  metricChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  metricText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: Colors.muted,
  },
  tipBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Colors.softSky,
    borderWidth: 1,
    borderColor: Colors.softSkyBorder,
    borderRadius: 16,
    paddingVertical: 8,
    paddingHorizontal: 11,
  },
  tipText: {
    flex: 1,
    fontSize: 11.5,
    lineHeight: 16,
    fontWeight: '600',
    color: '#1E3A5F',
  },
  packFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 1,
  },
  styleLabel: {
    fontSize: 11.5,
    fontWeight: '700',
    color: Colors.muted,
  },
  openPillOuter: {
    borderRadius: 999,
    backgroundColor: '#0D121C',
    ...Shadows.pill,
    shadowColor: '#090D16',
  },
  openPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingVertical: 8,
    paddingHorizontal: 13,
    borderRadius: 999,
  },
  openPillText: {
    fontSize: 11.5,
    fontWeight: '800',
    color: Colors.white,
  },
  craftNote: {
    gap: 5,
    padding: 14,
  },
  noteTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  craftNoteTitle: {
    fontSize: 13.5,
    fontWeight: '800',
    color: Colors.ink,
  },
  craftNoteText: {
    fontSize: 12,
    lineHeight: 17,
    color: Colors.muted,
    fontWeight: '600',
  },
});
