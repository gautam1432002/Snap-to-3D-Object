import React, { useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Pressable,
  Image,
} from 'react-native';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, {
  useSharedValue,
  useAnimatedProps,
  useAnimatedStyle,
  withSpring,
  withTiming,
  Easing,
} from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';
import { SvgXml } from 'react-native-svg';
import * as Haptics from 'expo-haptics';
import { Server, ArrowRight } from 'lucide-react-native';
import { Colors, Shadows } from '../../constants/theme';
import { PaperSheet } from '../PaperSheet';
import { CraftButton } from '../CraftButton';
import { CreationItem, UserStats } from '../../services/storage';
import { SAMPLE_TEMPLATES } from '../../utils/sampleTemplates';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

const PASTEL_BARS: Array<[string, string]> = [
  ['#7DD3FC', '#38BDF8'], // Mon
  ['#86EFAC', '#34D399'], // Tue
  ['#F9A8D4', '#C084FC'], // Wed
  ['#FDBA74', '#FB923C'], // Thu
  ['#C4B5FD', '#818CF8'], // Fri
  ['#93C5FD', '#3B82F6'], // Sat
  ['#6EE7B7', '#10B981'], // Sun
];

const WEEK_DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

interface BentoItem {
  id: string;
  em: string;
  title: string;
  sub: string;
  tint: string;
  action: 'scan' | 'packs';
}

const FEATURE_BENTOS: BentoItem[] = [
  {
    id: 'lift',
    em: '✂️',
    title: 'Neural Lift',
    sub: 'Auto Cutout',
    tint: '#E0F2FE',
    action: 'scan',
  },
  {
    id: 'crisp',
    em: '🧊',
    title: 'Crisp 3D',
    sub: 'Live Unfold',
    tint: '#FEF3C7',
    action: 'packs',
  },
  {
    id: 'pdf',
    em: '🖨️',
    title: 'Exact PDF',
    sub: '1:1 A4 Scale',
    tint: '#DCFCE7',
    action: 'packs',
  },
];

function TactileBentoCard({
  item,
  onPress,
}: {
  item: BentoItem;
  onPress: () => void;
}) {
  const scale = useSharedValue(1);
  const animStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <Animated.View style={[styles.bentoOuterShadow, animStyle]}>
      <Pressable
        onPress={() => {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
          onPress();
        }}
        onPressIn={() => {
          scale.value = withSpring(0.95, { damping: 15, stiffness: 280 });
        }}
        onPressOut={() => {
          scale.value = withSpring(1, { damping: 15, stiffness: 250 });
        }}
        style={styles.bentoInnerClip}
      >
        <View style={styles.bentoSpecular} pointerEvents="none" />
        <View style={[styles.bentoBadge, { backgroundColor: item.tint }]}>
          <Text style={styles.bentoEmoji}>{item.em}</Text>
        </View>
        <Text style={styles.bentoTitle} numberOfLines={1}>
          {item.title}
        </Text>
        <Text style={styles.bentoSub} numberOfLines={1}>
          {item.sub}
        </Text>
      </Pressable>
    </Animated.View>
  );
}

interface HomeTabViewProps {
  creations: CreationItem[];
  stats: UserStats;
  backendOnline: boolean | null;
  onOpenServerModal: () => void;
  onGoToPacks: () => void;
}

export const HomeTabView = React.memo(function HomeTabView({
  creations,
  stats,
  backendOnline,
  onOpenServerModal,
  onGoToPacks,
}: HomeTabViewProps) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const ringProgress = useSharedValue(0);

  const liftedCount = Math.max(stats.objectsScanned, creations.length);
  const builtCount = Math.max(
    stats.craftsBuilt,
    creations.filter((c) => c.status === 'Built').length
  );
  const weekGoalTarget = 5;
  const weekCompleted = Math.min(
    weekGoalTarget,
    Math.max(builtCount, creations.length > 0 ? Math.min(3, creations.length) : 0)
  );
  const goalPct = Math.round((weekCompleted / weekGoalTarget) * 100);
  const streakDays = creations.length > 0 ? Math.min(14, Math.max(1, creations.length)) : 1;

  const ringR = 37;
  const ringCirc = 2 * Math.PI * ringR;
  useEffect(() => {
    ringProgress.value = withTiming(Math.max(0.08, weekCompleted / weekGoalTarget), {
      duration: 750,
      easing: Easing.out(Easing.cubic),
    });
  }, [weekCompleted]);

  const animatedRingProps = useAnimatedProps(() => ({
    strokeDashoffset: ringCirc * (1 - ringProgress.value),
  }));

  const dayCounts = [0, 0, 0, 0, 0, 0, 0];
  creations.forEach((c) => {
    if (!c.updatedAt) return;
    const d = new Date(c.updatedAt).getDay();
    const monFirst = d === 0 ? 6 : d - 1;
    dayCounts[monFirst] += 1;
  });
  const todayJs = new Date().getDay();
  const todayIdx = todayJs === 0 ? 6 : todayJs - 1;
  const maxDayCount = Math.max(3, ...dayCounts);

  const latestCraft = creations.length > 0 ? creations[0] : null;
  const latestTpl =
    latestCraft?.sampleId &&
    SAMPLE_TEMPLATES[latestCraft.sampleId as keyof typeof SAMPLE_TEMPLATES]
      ? SAMPLE_TEMPLATES[latestCraft.sampleId as keyof typeof SAMPLE_TEMPLATES]
      : null;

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
      {/* Top Maker Greeting + Live API Indicator */}
      <View style={styles.headerRow}>
        <View style={styles.greetingLeft}>
          <View style={styles.avatarCircle}>
            <Text style={{ fontSize: 22 }}>🎨</Text>
          </View>
          <View>
            <Text style={styles.greetingTitle}>Hey, Maker!</Text>
            <Text style={styles.greetingSub}>Ready to craft in 3D?</Text>
          </View>
        </View>

        <TouchableOpacity
          onPress={onOpenServerModal}
          activeOpacity={0.82}
          style={styles.serverCircleBtn}
          accessibilityLabel="Server Status"
        >
          <Server size={18} color={Colors.ink} strokeWidth={2.2} />
          <View
            style={[
              styles.liveDot,
              {
                backgroundColor:
                  backendOnline === null
                    ? Colors.gold
                    : backendOnline
                    ? '#22C55E'
                    : Colors.cut,
              },
            ]}
          />
        </TouchableOpacity>
      </View>

      {/* Royal-Blue Hero Goal Card: Two-Layer Shadow + Inner Specular Rim & Bottom Depth Lip */}
      <View style={styles.heroOuterShadow}>
        <LinearGradient
          colors={[Colors.heroBlueStart, Colors.heroBlueEnd]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.heroInnerClip}
        >
          <View style={styles.heroTopSpecular} pointerEvents="none" />
          <View style={styles.heroTopRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.heroOverline}>✂️ Weekly Craft Goal</Text>
              <Text style={styles.heroCount}>
                {weekCompleted} <Text style={styles.heroTotal}>/ {weekGoalTarget}</Text>
              </Text>
              <Text style={styles.heroCaption}>Objects crafted this week</Text>
            </View>

            <View style={styles.ringWrap}>
              <Svg width={92} height={92} viewBox="0 0 92 92">
                <Circle
                  cx={46}
                  cy={46}
                  r={ringR}
                  stroke="rgba(255,255,255,0.24)"
                  strokeWidth={8}
                  fill="none"
                />
                <AnimatedCircle
                  cx={46}
                  cy={46}
                  r={ringR}
                  stroke={Colors.gold}
                  strokeWidth={8}
                  strokeLinecap="round"
                  fill="none"
                  strokeDasharray={`${ringCirc} ${ringCirc}`}
                  animatedProps={animatedRingProps}
                  transform="rotate(-90 46 46)"
                />
              </Svg>
              <View style={styles.ringCenterIcon}>
                <Text style={{ fontSize: 22 }}>🧊</Text>
              </View>
              <View style={styles.pctBadge}>
                <Text style={styles.pctBadgeText}>{goalPct}%</Text>
              </View>
            </View>
          </View>

          <View style={styles.heroPillsRow}>
            <View style={styles.heroPill}>
              <Text style={styles.heroPillText}>✂️ {liftedCount} Lifted</Text>
            </View>
            <View style={styles.heroPill}>
              <Text style={styles.heroPillText}>🧊 {builtCount} Built</Text>
            </View>
            <View style={styles.heroPill}>
              <Text style={styles.heroPillText}>🔥 {streakDays}d Streak</Text>
            </View>
          </View>
        </LinearGradient>
      </View>

      {/* Jet-Black Scan Real Object CTA Card */}
      <PaperSheet elevated style={styles.spotlightCard}>
        <Text style={styles.spotlightTitle}>Snap & Fold in 3D!</Text>
        <Text style={styles.spotlightSub}>
          Turn any real object into a razor-sharp 3D papercraft template.
        </Text>
        <CraftButton
          title="Scan Real Object"
          variant="primary"
          onPress={() => router.push('/workflow')}
          style={{ width: '100%' }}
        />
      </PaperSheet>

      {/* Smart "Continue Building" Card */}
      {latestCraft && (
        <PaperSheet elevated style={styles.continueCard}>
          <View style={styles.continueThumb}>
            {latestCraft.trimmedBase64 || latestCraft.trimmedUrl ? (
              <Image
                source={{ uri: latestCraft.trimmedBase64 || latestCraft.trimmedUrl || '' }}
                style={{ width: 52, height: 52 }}
                resizeMode="contain"
              />
            ) : latestTpl ? (
              <SvgXml xml={latestTpl.svgMarkup} width={52} height={52} />
            ) : (
              <Text style={{ fontSize: 26 }}>✂️</Text>
            )}
          </View>

          <View style={styles.continueMeta}>
            <Text style={styles.continueOverline}>CONTINUE BUILDING</Text>
            <Text style={styles.continueName} numberOfLines={1}>
              {latestCraft.name}
            </Text>
            <Text style={styles.continueSub}>
              {latestCraft.heightCm} cm • {latestCraft.status}
            </Text>
          </View>

          <TouchableOpacity
            activeOpacity={0.86}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
              router.push({
                pathname: '/workflow',
                params: {
                  creationId: latestCraft.id,
                  sampleId: latestCraft.sampleId || undefined,
                },
              });
            }}
            style={styles.resumePill}
          >
            <Text style={styles.resumePillText}>Resume 3D</Text>
            <ArrowRight size={13} color={Colors.white} strokeWidth={2.6} />
          </TouchableOpacity>
        </PaperSheet>
      )}

      {/* What Foldly Builds — 3-Column Feature Showcase Bento Strip */}
      <View style={styles.secHead}>
        <Text style={styles.secTitle}>What Foldly Builds</Text>
        <TouchableOpacity onPress={onGoToPacks} activeOpacity={0.75}>
          <Text style={styles.secLink}>Explore Packs →</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.bentoRow}>
        {FEATURE_BENTOS.map((item) => (
          <TactileBentoCard
            key={item.id}
            item={item}
            onPress={() => {
              if (item.action === 'scan') {
                router.push('/workflow');
              } else {
                onGoToPacks();
              }
            }}
          />
        ))}
      </View>

      {/* Weekly Craft Activity Card */}
      <PaperSheet elevated style={styles.activityCard}>
        <View style={styles.activityHead}>
          <Text style={styles.activityTitle}>Your Craft Activity</Text>
          <Text style={styles.activitySub}>Last 7 days</Text>
        </View>

        <View style={styles.barsRow}>
          {WEEK_DAYS.map((day, i) => {
            const count = dayCounts[i];
            const visualRatio =
              count > 0 ? Math.max(0.32, count / maxDayCount) : 0.24 + (i % 3) * 0.14;
            const barH = Math.round(visualRatio * 74);
            const isToday = i === todayIdx;
            const colors = PASTEL_BARS[i];

            return (
              <View key={day} style={styles.barCol}>
                <View style={styles.barSlot}>
                  {isToday && (
                    <View style={styles.activeCountPill}>
                      <Text style={styles.activeCountText}>{count}</Text>
                    </View>
                  )}
                  <View style={styles.barShadowWrap}>
                    <LinearGradient
                      colors={colors}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 0, y: 1 }}
                      style={[
                        styles.capsuleBar,
                        { height: barH, opacity: count > 0 || isToday ? 1 : 0.68 },
                      ]}
                    >
                      <View style={styles.barTopShine} pointerEvents="none" />
                    </LinearGradient>
                  </View>
                </View>
                <Text style={[styles.dayLabel, isToday && styles.dayLabelActive]}>
                  {day}
                </Text>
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
    gap: 15,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  greetingLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
  },
  avatarCircle: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: Colors.gold,
    borderWidth: 2.5,
    borderColor: Colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    ...Shadows.pill,
  },
  greetingTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: Colors.ink,
    letterSpacing: -0.3,
  },
  greetingSub: {
    fontSize: 12.5,
    fontWeight: '600',
    color: '#2A4E6E',
  },
  serverCircleBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: Colors.white,
    borderBottomWidth: 2,
    borderBottomColor: Colors.paperBottomLip,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    ...Shadows.pill,
  },
  liveDot: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 9,
    height: 9,
    borderRadius: 4.5,
    borderWidth: 1.5,
    borderColor: Colors.white,
  },
  heroOuterShadow: {
    borderRadius: 28,
    backgroundColor: Colors.heroBlueEnd,
    ...Shadows.hero,
  },
  heroInnerClip: {
    borderRadius: 28,
    padding: 18,
    gap: 14,
    overflow: 'hidden',
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.38)',
    borderBottomWidth: 2.5,
    borderBottomColor: Colors.heroBlueBottomLip,
    position: 'relative',
  },
  heroTopSpecular: {
    position: 'absolute',
    top: 1,
    left: 20,
    right: 20,
    height: 1,
    borderRadius: 99,
    backgroundColor: 'rgba(255, 255, 255, 0.45)',
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  heroOverline: {
    fontSize: 13,
    fontWeight: '700',
    color: 'rgba(255,255,255,0.92)',
  },
  heroCount: {
    fontSize: 38,
    fontWeight: '900',
    color: Colors.white,
    lineHeight: 42,
    marginTop: 4,
  },
  heroTotal: {
    fontSize: 22,
    fontWeight: '700',
    color: 'rgba(255,255,255,0.75)',
  },
  heroCaption: {
    fontSize: 12,
    fontWeight: '600',
    color: 'rgba(255,255,255,0.86)',
    marginTop: 2,
  },
  ringWrap: {
    width: 92,
    height: 96,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  ringCenterIcon: {
    position: 'absolute',
    top: 32,
  },
  pctBadge: {
    position: 'absolute',
    bottom: 0,
    paddingVertical: 2,
    paddingHorizontal: 9,
    borderRadius: 99,
    backgroundColor: Colors.goldDeep,
    borderWidth: 1.5,
    borderColor: Colors.white,
    ...Shadows.pill,
  },
  pctBadgeText: {
    fontSize: 10.5,
    fontWeight: '800',
    color: Colors.white,
  },
  heroPillsRow: {
    flexDirection: 'row',
    gap: 7,
  },
  heroPill: {
    flex: 1,
    backgroundColor: Colors.white,
    paddingVertical: 7,
    paddingHorizontal: 6,
    borderRadius: 999,
    borderBottomWidth: 2,
    borderBottomColor: Colors.paperBottomLip,
    alignItems: 'center',
    ...Shadows.pill,
  },
  heroPillText: {
    fontSize: 11,
    fontWeight: '800',
    color: Colors.ink,
  },
  spotlightCard: {
    alignItems: 'center',
    paddingVertical: 18,
    paddingHorizontal: 16,
    gap: 8,
  },
  spotlightTitle: {
    fontSize: 21,
    fontWeight: '800',
    color: Colors.ink,
    textAlign: 'center',
  },
  spotlightSub: {
    fontSize: 12.5,
    color: Colors.muted,
    textAlign: 'center',
    lineHeight: 18,
    marginBottom: 4,
  },
  continueCard: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 13,
    gap: 11,
  },
  continueThumb: {
    width: 62,
    height: 62,
    borderRadius: 18,
    backgroundColor: Colors.softSky,
    borderWidth: 1,
    borderColor: Colors.softSkyBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  continueMeta: {
    flex: 1,
    gap: 2,
  },
  continueOverline: {
    fontSize: 10,
    fontWeight: '800',
    color: Colors.fold,
    letterSpacing: 0.5,
  },
  continueName: {
    fontSize: 14.5,
    fontWeight: '800',
    color: Colors.ink,
  },
  continueSub: {
    fontSize: 11.5,
    fontWeight: '600',
    color: Colors.muted,
  },
  resumePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: Colors.fold,
    paddingVertical: 9,
    paddingHorizontal: 12,
    borderRadius: 999,
    borderBottomWidth: 2,
    borderBottomColor: Colors.heroBlueBottomLip,
    ...Shadows.pill,
    shadowColor: '#246BFD',
  },
  resumePillText: {
    fontSize: 11.5,
    fontWeight: '800',
    color: Colors.white,
  },
  secHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 2,
  },
  secTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.ink,
  },
  secLink: {
    fontSize: 12.5,
    fontWeight: '800',
    color: Colors.fold,
  },
  bentoRow: {
    flexDirection: 'row',
    gap: 9,
  },
  bentoOuterShadow: {
    flex: 1,
    borderRadius: 22,
    backgroundColor: Colors.white,
    ...Shadows.card,
  },
  bentoInnerClip: {
    borderRadius: 22,
    overflow: 'hidden',
    backgroundColor: Colors.white,
    borderTopWidth: 1,
    borderTopColor: Colors.white,
    borderLeftWidth: 1,
    borderLeftColor: 'rgba(255,255,255,0.96)',
    borderRightWidth: 1,
    borderRightColor: 'rgba(255,255,255,0.96)',
    borderBottomWidth: 2.5,
    borderBottomColor: Colors.paperBottomLip,
    paddingVertical: 12,
    paddingHorizontal: 8,
    alignItems: 'center',
    position: 'relative',
  },
  bentoSpecular: {
    position: 'absolute',
    top: 0,
    left: 10,
    right: 10,
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.98)',
  },
  bentoBadge: {
    width: 42,
    height: 42,
    borderRadius: 14,
    borderBottomWidth: 1.5,
    borderBottomColor: 'rgba(15, 45, 85, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 7,
  },
  bentoEmoji: {
    fontSize: 20,
  },
  bentoTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: Colors.ink,
  },
  bentoSub: {
    fontSize: 10.5,
    fontWeight: '600',
    color: Colors.muted,
    marginTop: 2,
  },
  activityCard: {
    gap: 14,
  },
  activityHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  activityTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.ink,
  },
  activitySub: {
    fontSize: 11.5,
    fontWeight: '600',
    color: Colors.muted,
  },
  barsRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    height: 112,
    paddingTop: 20,
  },
  barCol: {
    flex: 1,
    alignItems: 'center',
    gap: 6,
  },
  barSlot: {
    flex: 1,
    justifyContent: 'flex-end',
    alignItems: 'center',
    position: 'relative',
  },
  activeCountPill: {
    position: 'absolute',
    top: -22,
    backgroundColor: Colors.fold,
    paddingVertical: 2,
    paddingHorizontal: 7,
    borderRadius: 99,
    ...Shadows.pill,
  },
  activeCountText: {
    color: Colors.white,
    fontSize: 10,
    fontWeight: '800',
  },
  barShadowWrap: {
    borderRadius: 11,
    backgroundColor: 'transparent',
    ...Shadows.pill,
    elevation: 3,
  },
  capsuleBar: {
    width: 22,
    borderRadius: 11,
    overflow: 'hidden',
    position: 'relative',
  },
  barTopShine: {
    position: 'absolute',
    top: 2,
    left: 4,
    right: 4,
    height: 3,
    borderRadius: 99,
    backgroundColor: 'rgba(255, 255, 255, 0.45)',
  },
  dayLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.muted,
  },
  dayLabelActive: {
    color: Colors.fold,
    fontWeight: '800',
  },
});
