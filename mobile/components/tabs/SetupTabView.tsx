import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ruler } from 'lucide-react-native';
import { Colors, Shadows } from '../../constants/theme';
import { PaperSheet } from '../PaperSheet';
import {
  ServerNodeIcon,
  PrintSheetIcon,
  TrophyCraftIcon,
  ScissorsLiftIcon,
  OrigamiCubeIcon,
  RibbonBadgeIcon,
} from '../CraftIcons';
import {
  OfflineReadinessResult,
  checkOfflineReadiness,
} from '../../modules/papercraft-engine/src';
import { BadgeState, CreationItem, UserStats } from '../../services/storage';

interface SetupTabViewProps {
  paperSize: 'A4' | 'Letter';
  targetHeightCm: 12 | 16 | 20;
  badges: BadgeState;
  stats: UserStats;
  creations: CreationItem[];
  onChangePaperSize: (pref: 'A4' | 'Letter') => Promise<void>;
  onChangeTargetHeight: (heightCm: 12 | 16 | 20) => Promise<void>;
}

export const SetupTabView = React.memo(function SetupTabView({
  paperSize,
  targetHeightCm,
  badges,
  stats,
  creations,
  onChangePaperSize,
  onChangeTargetHeight,
}: SetupTabViewProps) {
  const insets = useSafeAreaInsets();
  const [readiness, setReadiness] = useState<OfflineReadinessResult | null>(null);

  useEffect(() => {
    checkOfflineReadiness().then(setReadiness).catch(() => {});
  }, []);

  const builtCount = Math.max(
    stats.craftsBuilt,
    creations.filter((c) => c.status === 'Built').length
  );

  const BADGE_DEFS = [
    {
      key: 'firstCutout' as const,
      title: 'Subject Lifter',
      icon: <ScissorsLiftIcon size={30} />,
    },
    {
      key: 'crisp3d' as const,
      title: '3D Reconstruction',
      icon: <OrigamiCubeIcon size={30} />,
    },
    {
      key: 'printer' as const,
      title: 'Print Master',
      icon: <PrintSheetIcon size={30} />,
    },
    {
      key: 'masterFolder' as const,
      title: 'Master Folder',
      icon: <TrophyCraftIcon size={30} />,
    },
  ];
  const unlockedCount = BADGE_DEFS.filter((b) => badges[b.key]).length;
  const isEngineReady = !!readiness?.ready;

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
      <Text style={styles.setupTitle}>Studio Setup</Text>

      <PaperSheet elevated style={styles.card}>
        <View style={styles.engineHeader}>
          <View style={styles.headingRow}>
            <ServerNodeIcon size={22} />
            <Text style={styles.cardHeading}>Offline AI Engine</Text>
          </View>
          <View style={[styles.offlineBadge, !isEngineReady && styles.warnBadge]}>
            <View style={[styles.offlineDot, !isEngineReady && styles.warnDot]} />
            <Text style={[styles.offlineBadgeText, !isEngineReady && styles.warnText]}>
              {isEngineReady ? '100% Ready' : 'Dev Build Check'}
            </Text>
          </View>
        </View>
        <Text style={styles.cardSub}>
          {readiness?.ready
            ? 'Native ONNX Runtime + 3D Unfolder + 300-DPI PDF renderer are ready offline on your device.'
            : readiness?.reason ||
              '100% offline native AI pipeline (Segmentation, Cartoon GAN, Depth, Low-Poly Unfold & PDF).'}
        </Text>
      </PaperSheet>

      <PaperSheet elevated style={styles.prefRow}>
        <View style={{ flex: 1 }}>
          <View style={styles.headingRow}>
            <PrintSheetIcon size={21} />
            <Text style={styles.cardHeading}>Default Print Paper</Text>
          </View>
          <Text style={styles.cardSub}>Scale for exported PDF sheets</Text>
        </View>
        <View style={styles.segBtns}>
          {(['A4', 'Letter'] as const).map((sz) => {
            const active = paperSize === sz;
            return (
              <TouchableOpacity
                key={sz}
                onPress={() => onChangePaperSize(sz)}
                style={[styles.segBtn, active && styles.segBtnActive]}
              >
                <Text style={[styles.segText, active && styles.segTextActive]}>
                  {sz}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </PaperSheet>

      <PaperSheet elevated style={styles.prefRow}>
        <View style={{ flex: 1 }}>
          <View style={styles.headingRow}>
            <Ruler size={19} color={Colors.fold} strokeWidth={2.4} />
            <Text style={styles.cardHeading}>Default Model Height</Text>
          </View>
          <Text style={styles.cardSub}>Physical height when folded</Text>
        </View>
        <View style={styles.segBtnsWide}>
          {([12, 16, 20] as const).map((h) => {
            const active = targetHeightCm === h;
            return (
              <TouchableOpacity
                key={h}
                onPress={() => onChangeTargetHeight(h)}
                style={[styles.segBtn, active && styles.segBtnActive]}
              >
                <Text style={[styles.segText, active && styles.segTextActive]}>
                  {h}cm
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </PaperSheet>

      <PaperSheet elevated style={styles.card}>
        <View style={styles.statsHead}>
          <View style={styles.headingRow}>
            <RibbonBadgeIcon size={21} />
            <Text style={styles.cardHeading}>Maker Badges</Text>
          </View>
          <View style={styles.countPill}>
            <Text style={styles.countPillText}>{unlockedCount} / 4</Text>
          </View>
        </View>
        <Text style={styles.cardSub}>
          {stats.objectsScanned} objects scanned • {builtCount} crafts built
        </Text>

        <View style={styles.badgeGrid}>
          {BADGE_DEFS.map((b) => {
            const unlocked = badges[b.key];
            return (
              <View
                key={b.key}
                style={[styles.badgeOuter, unlocked && styles.badgeOuterUnlocked]}
              >
                <LinearGradient
                  colors={
                    unlocked ? ['#FFF9DB', '#FFE8A3'] : ['#F2F8FF', '#DFEEFF']
                  }
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={[
                    styles.badgeItem,
                    !unlocked && styles.badgeLockedOpacity,
                    unlocked && styles.badgeUnlockedBorder,
                  ]}
                >
                  <View style={styles.badgeIconCushion}>{b.icon}</View>
                  <Text style={styles.badgeTitle}>{b.title}</Text>
                </LinearGradient>
              </View>
            );
          })}
        </View>
      </PaperSheet>
    </ScrollView>
  );
});

const styles = StyleSheet.create({
  scrollContent: {
    paddingHorizontal: 16,
    gap: 13,
  },
  setupTitle: {
    fontSize: 30,
    fontWeight: '900',
    color: Colors.white,
    textShadowColor: 'rgba(14, 76, 117, 0.36)',
    textShadowOffset: { width: 0, height: 3 },
    textShadowRadius: 8,
    letterSpacing: -0.5,
  },
  card: {
    gap: 10,
  },
  engineHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  offlineBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#DCFCE7',
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: 999,
  },
  warnBadge: {
    backgroundColor: '#FEF3C7',
  },
  offlineDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: '#10B981',
  },
  warnDot: {
    backgroundColor: '#F59E0B',
  },
  offlineBadgeText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#166534',
  },
  warnText: {
    color: '#92400E',
  },
  headingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  cardHeading: {
    fontSize: 15,
    fontWeight: '800',
    color: Colors.ink,
  },
  cardSub: {
    fontSize: 12,
    color: Colors.muted,
    lineHeight: 17,
  },
  prefRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  segBtns: {
    flexDirection: 'row',
    gap: 4,
    backgroundColor: Colors.softSky,
    borderWidth: 1,
    borderColor: Colors.softSkyBorder,
    padding: 4,
    borderRadius: 999,
    width: 132,
  },
  segBtnsWide: {
    flexDirection: 'row',
    gap: 4,
    backgroundColor: Colors.softSky,
    borderWidth: 1,
    borderColor: Colors.softSkyBorder,
    padding: 4,
    borderRadius: 999,
    width: 158,
  },
  segBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 999,
    alignItems: 'center',
  },
  segBtnActive: {
    backgroundColor: Colors.black,
    ...Shadows.pill,
    elevation: 4,
  },
  segText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: Colors.muted,
  },
  segTextActive: {
    color: Colors.white,
    fontWeight: '800',
  },
  statsHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  countPill: {
    backgroundColor: '#FEF3C7',
    paddingVertical: 3,
    paddingHorizontal: 10,
    borderRadius: 99,
    borderWidth: 1,
    borderColor: '#FDE68A',
    ...Shadows.pill,
    elevation: 2,
  },
  countPillText: {
    fontSize: 11.5,
    fontWeight: '800',
    color: '#B45309',
  },
  badgeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 9,
    marginTop: 2,
  },
  badgeOuter: {
    width: '48.3%',
    borderRadius: 20,
    backgroundColor: Colors.white,
  },
  badgeOuterUnlocked: {
    ...Shadows.pill,
    shadowColor: Colors.goldDeep,
  },
  badgeItem: {
    borderRadius: 20,
    paddingVertical: 13,
    paddingHorizontal: 8,
    alignItems: 'center',
    borderWidth: 1.2,
    borderColor: 'rgba(255, 255, 255, 0.94)',
  },
  badgeLockedOpacity: {
    opacity: 0.62,
  },
  badgeUnlockedBorder: {
    borderColor: Colors.gold,
    borderWidth: 1.5,
  },
  badgeIconCushion: {
    marginBottom: 6,
  },
  badgeTitle: { fontSize: 12, fontWeight: '800', color: Colors.ink },
});
