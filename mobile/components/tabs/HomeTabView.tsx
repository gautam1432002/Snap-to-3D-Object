import React, { useEffect, useId } from 'react';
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
import Svg, {
  Circle,
  Defs,
  LinearGradient as SvgLinearGradient,
  Stop,
} from 'react-native-svg';
import { SvgXml } from 'react-native-svg';
import * as Haptics from 'expo-haptics';
import { ArrowRight } from 'lucide-react-native';
import { Colors, Shadows } from '../../constants/theme';
import { PaperSheet } from '../PaperSheet';
import { CraftButton } from '../CraftButton';
import {
  MakerBadgeIcon,
  ScissorsLiftIcon,
  OrigamiCubeIcon,
  StreakFlameIcon,
  PrintSheetIcon,
  ServerNodeIcon,
} from '../CraftIcons';
import { CreationItem, UserStats } from '../../services/storage';
import { SAMPLE_TEMPLATES } from '../../utils/sampleTemplates';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

const PASTEL_BARS: Array<[string, string]> = [
  ['#8CE0FF', '#38BDF8'], // Mon
  ['#95F7BD', '#22C55E'], // Tue
  ['#FBCFE8', '#C084FC'], // Wed
  ['#FED7AA', '#FB923C'], // Thu
  ['#DDD6FE', '#818CF8'], // Fri
  ['#BFDBFE', '#3B82F6'], // Sat
  ['#A7F3D0', '#10B981'], // Sun
];

const WEEK_DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

interface BentoItem {
  id: string;
  title: string;
  sub: string;
  gradColors: [string, string];
  shadowColor: string;
  action: 'scan' | 'packs';
  icon: React.ReactNode;
}

const FEATURE_BENTOS: BentoItem[] = [
  {
    id: 'lift',
    title: 'Neural Lift',
    sub: 'Auto Cutout',
    gradColors: ['#E4F2FF', '#CBE6FF'],
    shadowColor: '#246BFD',
    action: 'scan',
    icon: <ScissorsLiftIcon size={27} />,
  },
  {
    id: 'crisp',
    title: 'Crisp 3D',
    sub: 'Live Unfold',
    gradColors: ['#FFF3D6', '#FFE2A8'],
    shadowColor: '#D97706',
    action: 'packs',
    icon: <OrigamiCubeIcon size={27} />,
  },
  {
    id: 'pdf',
    title: 'Exact PDF',
    sub: '1:1 A4 Scale',
    gradColors: ['#E3F9EB', '#C4F2D7'],
    shadowColor: '#059669',
    action: 'packs',
    icon: <PrintSheetIcon size={27} />,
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
        <LinearGradient
          colors={['#FFFFFF', '#F3F8FF']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={StyleSheet.absoluteFill}
          pointerEvents="none"
        />
        <View style={[styles.bentoBadgeShadow, { shadowColor: item.shadowColor }]}>
          <LinearGradient
            colors={item.gradColors}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.bentoBadge}
          >
            {item.icon}
          </LinearGradient>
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
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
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
      {/* Top Maker Greeting + Live API Clay Indicator */}
      <View style={styles.headerRow}>
        <View style={styles.greetingLeft}>
          <View style={styles.avatarOuter}>
            <LinearGradient
              colors={['#FFD166', '#FF9F1C']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.avatarCircle}
            >
              <MakerBadgeIcon size={29} />
            </LinearGradient>
          </View>
          <View>
            <Text style={styles.greetingTitle}>Hey, Maker!</Text>
            <Text style={styles.greetingSub}>Ready to craft in 3D?</Text>
          </View>
        </View>

        <TouchableOpacity
          onPress={onOpenServerModal}
          activeOpacity={0.82}
          style={styles.serverOuter}
          accessibilityLabel="Server Status"
        >
          <LinearGradient
            colors={['#FFFFFF', '#EEF5FF']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.serverCircleBtn}
          >
            <ServerNodeIcon size={22} />
          </LinearGradient>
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

      {/* Claymorphic Royal-Blue Hero Goal Card */}
      <View style={styles.heroOuterShadow}>
        <LinearGradient
          colors={['#5EA8FF', '#2B6EF5', '#1D55D8']}
          locations={[0, 0.55, 1]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.heroInnerClip}
        >
          <View style={styles.heroTopRow}>
            <View style={{ flex: 1 }}>
              <View style={styles.heroKickerRow}>
                <View style={styles.kickerIconBadge}>
                  <ScissorsLiftIcon size={16} />
                </View>
                <Text style={styles.heroOverline}>Weekly Craft Goal</Text>
              </View>
              <Text style={styles.heroCount}>
                {weekCompleted} <Text style={styles.heroTotal}>/ {weekGoalTarget}</Text>
              </Text>
              <Text style={styles.heroCaption}>Objects crafted this week</Text>
            </View>

            <View style={styles.ringWrap}>
              <Svg width={94} height={94} viewBox="0 0 94 94">
                <Defs>
                  <SvgLinearGradient id={`ring_${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
                    <Stop offset="0%" stopColor="#FFD166" />
                    <Stop offset="100%" stopColor="#FF9F1C" />
                  </SvgLinearGradient>
                </Defs>
                <Circle
                  cx={47}
                  cy={47}
                  r={ringR}
                  stroke="rgba(255,255,255,0.24)"
                  strokeWidth={9}
                  fill="none"
                />
                <AnimatedCircle
                  cx={47}
                  cy={47}
                  r={ringR}
                  stroke={`url(#ring_${uid})`}
                  strokeWidth={9}
                  strokeLinecap="round"
                  fill="none"
                  strokeDasharray={`${ringCirc} ${ringCirc}`}
                  animatedProps={animatedRingProps}
                  transform="rotate(-90 47 47)"
                />
              </Svg>
              <View style={styles.ringCenterIcon}>
                <OrigamiCubeIcon size={30} />
              </View>
              <View style={styles.pctBadgeOuter}>
                <LinearGradient
                  colors={['#FFB020', '#FF7A00']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.pctBadge}
                >
                  <Text style={styles.pctBadgeText}>{goalPct}%</Text>
                </LinearGradient>
              </View>
            </View>
          </View>

          <View style={styles.heroPillsRow}>
            <View style={styles.heroPillOuter}>
              <LinearGradient
                colors={['#FFFFFF', '#EEF5FF']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.heroPill}
              >
                <ScissorsLiftIcon size={16} />
                <Text style={styles.heroPillText}>{liftedCount} Lifted</Text>
              </LinearGradient>
            </View>
            <View style={styles.heroPillOuter}>
              <LinearGradient
                colors={['#FFFFFF', '#EEF5FF']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.heroPill}
              >
                <OrigamiCubeIcon size={16} />
                <Text style={styles.heroPillText}>{builtCount} Built</Text>
              </LinearGradient>
            </View>
            <View style={styles.heroPillOuter}>
              <LinearGradient
                colors={['#FFFFFF', '#EEF5FF']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.heroPill}
              >
                <StreakFlameIcon size={16} />
                <Text style={styles.heroPillText}>{streakDays}d Streak</Text>
              </LinearGradient>
            </View>
          </View>
        </LinearGradient>
      </View>

      {/* Jet-Black Clay Scan Real Object CTA Card */}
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

      {/* Smart "Continue Building" Clay Card */}
      {latestCraft && (
        <PaperSheet elevated style={styles.continueCard}>
          <LinearGradient
            colors={['#EAF5FF', '#D5EAFF']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.continueThumb}
          >
            {latestCraft.trimmedBase64 || latestCraft.trimmedUrl ? (
              <Image
                source={{ uri: latestCraft.trimmedBase64 || latestCraft.trimmedUrl || '' }}
                style={{ width: 52, height: 52 }}
                resizeMode="contain"
              />
            ) : latestTpl ? (
              <SvgXml xml={latestTpl.svgMarkup} width={52} height={52} />
            ) : (
              <ScissorsLiftIcon size={30} />
            )}
          </LinearGradient>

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
            style={styles.resumePillOuter}
          >
            <LinearGradient
              colors={['#5EA8FF', '#246BFD']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.resumePill}
            >
              <Text style={styles.resumePillText}>Resume 3D</Text>
              <ArrowRight size={13} color={Colors.white} strokeWidth={2.6} />
            </LinearGradient>
          </TouchableOpacity>
        </PaperSheet>
      )}

      {/* What Foldly Builds — 3 Clay Cushion Feature Cards */}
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

      {/* Weekly Craft Activity Clay Tubes Card */}
      <PaperSheet elevated style={styles.activityCard}>
        <View style={styles.activityHead}>
          <Text style={styles.activityTitle}>Your Craft Activity</Text>
          <Text style={styles.activitySub}>Last 7 days</Text>
        </View>

        <View style={styles.barsRow}>
          {WEEK_DAYS.map((day, i) => {
            const count = dayCounts[i];
            const visualRatio =
              count > 0 ? Math.max(0.34, count / maxDayCount) : 0.26 + (i % 3) * 0.14;
            const barH = Math.round(visualRatio * 74);
            const isToday = i === todayIdx;
            const colors = PASTEL_BARS[i];

            return (
              <View key={day} style={styles.barCol}>
                <View style={styles.barSlot}>
                  {isToday && (
                    <View style={styles.activeCountOuter}>
                      <LinearGradient
                        colors={['#5EA8FF', '#246BFD']}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 1 }}
                        style={styles.activeCountPill}
                      >
                        <Text style={styles.activeCountText}>{count}</Text>
                      </LinearGradient>
                    </View>
                  )}
                  <View style={styles.barShadowWrap}>
                    <LinearGradient
                      colors={colors}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 1 }}
                      style={[
                        styles.capsuleBar,
                        { height: barH, opacity: count > 0 || isToday ? 1 : 0.75 },
                      ]}
                    >
                      <View style={styles.clayTubeGloss} pointerEvents="none" />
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
  avatarOuter: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#FF9F1C',
    ...Shadows.pill,
  },
  avatarCircle: {
    flex: 1,
    borderRadius: 24,
    borderWidth: 2,
    borderColor: Colors.white,
    alignItems: 'center',
    justifyContent: 'center',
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
  serverOuter: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: Colors.white,
    position: 'relative',
    ...Shadows.pill,
  },
  serverCircleBtn: {
    flex: 1,
    borderRadius: 23,
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.96)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  liveDot: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 10,
    height: 10,
    borderRadius: 5,
    borderWidth: 1.5,
    borderColor: Colors.white,
  },
  heroOuterShadow: {
    borderRadius: 30,
    backgroundColor: '#1D55D8',
    ...Shadows.hero,
  },
  heroInnerClip: {
    borderRadius: 30,
    padding: 18,
    gap: 14,
    overflow: 'hidden',
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  heroKickerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  kickerIconBadge: {
    width: 24,
    height: 24,
    borderRadius: 10,
    backgroundColor: 'rgba(255, 255, 255, 0.94)',
    alignItems: 'center',
    justifyContent: 'center',
    ...Shadows.pill,
  },
  heroOverline: {
    fontSize: 13,
    fontWeight: '700',
    color: 'rgba(255,255,255,0.96)',
  },
  heroCount: {
    fontSize: 38,
    fontWeight: '900',
    color: Colors.white,
    lineHeight: 42,
    marginTop: 5,
  },
  heroTotal: {
    fontSize: 22,
    fontWeight: '700',
    color: 'rgba(255,255,255,0.75)',
  },
  heroCaption: {
    fontSize: 12,
    fontWeight: '600',
    color: 'rgba(255,255,255,0.88)',
    marginTop: 2,
  },
  ringWrap: {
    width: 94,
    height: 98,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  ringCenterIcon: {
    position: 'absolute',
    top: 29,
  },
  pctBadgeOuter: {
    position: 'absolute',
    bottom: 0,
    borderRadius: 99,
    ...Shadows.pill,
  },
  pctBadge: {
    paddingVertical: 2.5,
    paddingHorizontal: 10,
    borderRadius: 99,
    borderWidth: 1.5,
    borderColor: Colors.white,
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
  heroPillOuter: {
    flex: 1,
    borderRadius: 999,
    backgroundColor: Colors.white,
    ...Shadows.pill,
  },
  heroPill: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 7.5,
    paddingHorizontal: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.96)',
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
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.92)',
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
  resumePillOuter: {
    borderRadius: 999,
    backgroundColor: Colors.fold,
    ...Shadows.pill,
    shadowColor: '#246BFD',
  },
  resumePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingVertical: 9,
    paddingHorizontal: 12,
    borderRadius: 999,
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
    borderRadius: 24,
    backgroundColor: Colors.white,
    ...Shadows.card,
  },
  bentoInnerClip: {
    borderRadius: 24,
    overflow: 'hidden',
    backgroundColor: Colors.white,
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.96)',
    paddingVertical: 13,
    paddingHorizontal: 8,
    alignItems: 'center',
  },
  bentoBadgeShadow: {
    borderRadius: 16,
    marginBottom: 8,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.16,
    shadowRadius: 8,
    elevation: 4,
  },
  bentoBadge: {
    width: 46,
    height: 46,
    borderRadius: 16,
    borderWidth: 1.2,
    borderColor: 'rgba(255, 255, 255, 0.92)',
    alignItems: 'center',
    justifyContent: 'center',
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
  activeCountOuter: {
    position: 'absolute',
    top: -22,
    borderRadius: 99,
    ...Shadows.pill,
  },
  activeCountPill: {
    paddingVertical: 2,
    paddingHorizontal: 8,
    borderRadius: 99,
  },
  activeCountText: {
    color: Colors.white,
    fontSize: 10,
    fontWeight: '800',
  },
  barShadowWrap: {
    borderRadius: 12,
    backgroundColor: 'transparent',
    ...Shadows.pill,
    elevation: 4,
  },
  capsuleBar: {
    width: 24,
    borderRadius: 12,
    overflow: 'hidden',
  },
  clayTubeGloss: {
    width: 6,
    height: 12,
    borderRadius: 3,
    backgroundColor: 'rgba(255, 255, 255, 0.56)',
    marginTop: 4,
    marginLeft: 4,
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
