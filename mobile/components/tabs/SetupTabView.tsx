import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Sparkles, Layers } from 'lucide-react-native';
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
import { BackStyle } from '../../services/localVision';
import { BadgeState, CreationItem, UserStats } from '../../services/storage';

interface SetupTabViewProps {
  paperSize: 'A4' | 'Letter';
  autoEnhance: boolean;
  defaultBackStyle: BackStyle;
  badges: BadgeState;
  stats: UserStats;
  creations: CreationItem[];
  onChangePaperSize: (pref: 'A4' | 'Letter') => Promise<void>;
  onChangeAutoEnhance: (enabled: boolean) => Promise<void>;
  onChangeDefaultBackStyle: (style: BackStyle) => Promise<void>;
}

export const SetupTabView = React.memo(function SetupTabView({
  paperSize,
  autoEnhance,
  defaultBackStyle,
  badges,
  stats,
  creations,
  onChangePaperSize,
  onChangeAutoEnhance,
  onChangeDefaultBackStyle,
}: SetupTabViewProps) {
  const insets = useSafeAreaInsets();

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
      title: 'Crisp 3D',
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
            <Text style={styles.cardHeading}>On-Device Studio Engine</Text>
          </View>
          <View style={styles.offlineBadge}>
            <View style={styles.offlineDot} />
            <Text style={styles.offlineBadgeText}>100% Offline</Text>
          </View>
        </View>
        <Text style={styles.cardSub}>
          Pure JS Vision • 100% Offline • Zero Cloud Required. Photos are lifted, traced into 3D cardstock slabs, and exported to exact millimeter PDFs directly on your phone.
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
            <Sparkles size={19} color={Colors.fold} strokeWidth={2.4} />
            <Text style={styles.cardHeading}>Auto-Enhance Photos</Text>
          </View>
          <Text style={styles.cardSub}>Crisp white balance & sharpening</Text>
        </View>
        <View style={styles.segBtns}>
          {([true, false] as const).map((val) => {
            const active = autoEnhance === val;
            return (
              <TouchableOpacity
                key={String(val)}
                onPress={() => onChangeAutoEnhance(val)}
                style={[styles.segBtn, active && styles.segBtnActive]}
              >
                <Text style={[styles.segText, active && styles.segTextActive]}>
                  {val ? 'On' : 'Off'}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </PaperSheet>

      <PaperSheet elevated style={styles.prefRow}>
        <View style={{ flex: 1 }}>
          <View style={styles.headingRow}>
            <Layers size={19} color={Colors.fold} strokeWidth={2.4} />
            <Text style={styles.cardHeading}>Default Back Face</Text>
          </View>
          <Text style={styles.cardSub}>Mirrored art or solid cardstock</Text>
        </View>
        <View style={styles.segBtnsWide}>
          {(
            [
              { id: 'mirror', label: 'Mirrored' },
              { id: 'solid', label: 'Solid Color' },
            ] as const
          ).map((opt) => {
            const active = defaultBackStyle === opt.id;
            return (
              <TouchableOpacity
                key={opt.id}
                onPress={() => onChangeDefaultBackStyle(opt.id)}
                style={[styles.segBtn, active && styles.segBtnActive]}
              >
                <Text style={[styles.segText, active && styles.segTextActive]}>
                  {opt.label}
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
  offlineDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: '#10B981',
  },
  offlineBadgeText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#166534',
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
