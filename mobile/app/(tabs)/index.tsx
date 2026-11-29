import React, { useCallback, useEffect, useRef, useState } from 'react';
import { View, StyleSheet, useWindowDimensions } from 'react-native';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import Animated, {
  useAnimatedScrollHandler,
  useDerivedValue,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { CuttingMatBackground } from '../../components/CuttingMatBackground';
import { GlassTabBar } from '../../components/GlassTabBar';
import { ServerUrlModal } from '../../components/ServerUrlModal';
import { HomeTabView } from '../../components/tabs/HomeTabView';
import { PacksTabView } from '../../components/tabs/PacksTabView';
import { VaultTabView } from '../../components/tabs/VaultTabView';
import { SetupTabView } from '../../components/tabs/SetupTabView';
import { checkBackendHealth, getActiveApiBaseUrl } from '../../services/api';
import {
  BadgeState,
  CreationItem,
  deleteCreation,
  getBadges,
  getPaperPreference,
  getSavedCreations,
  getStats,
  setPaperPreference,
  UserStats,
} from '../../services/storage';

const PAGE_COUNT = 4;

export default function PanoramicTabsScreen() {
  const { width: pageWidth } = useWindowDimensions();
  const router = useRouter();
  const params = useLocalSearchParams<{ tab?: string }>();
  const pagerRef = useRef<Animated.ScrollView>(null);

  const [backendOnline, setBackendOnline] = useState<boolean | null>(null);
  const [apiUrl, setApiUrl] = useState('');
  const [creations, setCreations] = useState<CreationItem[]>([]);
  const [stats, setStats] = useState<UserStats>({ objectsScanned: 0, craftsBuilt: 0 });
  const [paperPref, setPaperPref] = useState<'A4' | 'Letter'>('A4');
  const [badges, setBadges] = useState<BadgeState>({
    firstCutout: false,
    crisp3d: false,
    printer: false,
    masterFolder: false,
  });
  const [serverModalOpen, setServerModalOpen] = useState(false);

  const scrollX = useSharedValue(0);
  const isScrubbingSV = useSharedValue(0);

  const scrollProgress = useDerivedValue(() => {
    if (pageWidth <= 0) return 0;
    const raw = scrollX.value / pageWidth;
    return Math.max(0, Math.min(PAGE_COUNT - 1, raw));
  }, [pageWidth]);

  const refreshData = useCallback(async () => {
    const [health, list, userStats, pref, badgeState, activeUrl] = await Promise.all([
      checkBackendHealth(),
      getSavedCreations(),
      getStats(),
      getPaperPreference(),
      getBadges(),
      getActiveApiBaseUrl(),
    ]);
    setBackendOnline(health.ok);
    setCreations(list);
    setStats(userStats);
    setPaperPref(pref);
    setBadges(badgeState);
    setApiUrl(activeUrl);
  }, []);

  useFocusEffect(
    useCallback(() => {
      refreshData();
    }, [refreshData])
  );

  const jumpToPage = useCallback(
    (index: number, animated = true) => {
      const clamped = Math.max(0, Math.min(PAGE_COUNT - 1, index));
      isScrubbingSV.value = 0;
      pagerRef.current?.scrollTo({ x: clamped * pageWidth, animated });
      if (!animated) {
        scrollX.value = clamped * pageWidth;
      }
    },
    [pageWidth]
  );

  // Honor ?tab=0..3 query param (e.g. from workflow.tsx "View Creations" -> tab=2)
  useEffect(() => {
    if (!params.tab || pageWidth <= 0) return;
    const parsed = Number(params.tab);
    if (!Number.isNaN(parsed) && parsed >= 0 && parsed < PAGE_COUNT) {
      jumpToPage(parsed, true);
      router.setParams({ tab: undefined });
    }
  }, [params.tab, pageWidth, jumpToPage, router]);

  const scrollHandler = useAnimatedScrollHandler({
    onBeginDrag: () => {
      isScrubbingSV.value = 0;
    },
    onScroll: (event) => {
      if (isScrubbingSV.value === 0) {
        scrollX.value = event.contentOffset.x;
      }
    },
  });

  const handleScrubStart = useCallback(() => {
    // Shared value lock is already active inside GlassTabBar
  }, []);

  const handleScrubMove = useCallback(
    (progress: number) => {
      const targetX = progress * pageWidth;
      scrollX.value = targetX;
      pagerRef.current?.scrollTo({ x: targetX, animated: false });
    },
    [pageWidth]
  );

  const handleScrubEnd = useCallback(
    (targetIdx: number) => {
      const targetX = targetIdx * pageWidth;
      scrollX.value = withSpring(targetX, { damping: 17, stiffness: 200 });
      pagerRef.current?.scrollTo({ x: targetX, animated: true });
    },
    [pageWidth]
  );

  const handleDeleteCreation = useCallback(async (id: string) => {
    await deleteCreation(id);
    setCreations((prev) => prev.filter((c) => c.id !== id));
  }, []);

  const handleChangePaperSize = useCallback(async (pref: 'A4' | 'Letter') => {
    setPaperPref(pref);
    await setPaperPreference(pref);
  }, []);

  const handleServerSaved = useCallback((newUrl: string, ok: boolean) => {
    setApiUrl(newUrl);
    setBackendOnline(ok);
  }, []);

  return (
    <CuttingMatBackground scrollProgress={scrollProgress}>
      <Animated.ScrollView
        ref={pagerRef}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        bounces={false}
        scrollEventThrottle={16}
        nestedScrollEnabled
        onScroll={scrollHandler}
        style={styles.pager}
      >
        <View style={[styles.page, { width: pageWidth }]}>
          <HomeTabView
            creations={creations}
            stats={stats}
            backendOnline={backendOnline}
            onOpenServerModal={() => setServerModalOpen(true)}
            onGoToPacks={() => jumpToPage(1, true)}
          />
        </View>

        <View style={[styles.page, { width: pageWidth }]}>
          <PacksTabView />
        </View>

        <View style={[styles.page, { width: pageWidth }]}>
          <VaultTabView
            creations={creations}
            paperPref={paperPref}
            onDeleteCreation={handleDeleteCreation}
            onGoToPacks={() => jumpToPage(1, true)}
          />
        </View>

        <View style={[styles.page, { width: pageWidth }]}>
          <SetupTabView
            apiUrl={apiUrl}
            backendOnline={backendOnline}
            paperSize={paperPref}
            badges={badges}
            stats={stats}
            creations={creations}
            onChangePaperSize={handleChangePaperSize}
            onServerSaved={handleServerSaved}
          />
        </View>
      </Animated.ScrollView>

      <GlassTabBar
        scrollProgress={scrollProgress}
        isScrubbingSV={isScrubbingSV}
        onSelectTab={(idx) => jumpToPage(idx, true)}
        onScrubStart={handleScrubStart}
        onScrubMove={handleScrubMove}
        onScrubEnd={handleScrubEnd}
      />

      <ServerUrlModal
        visible={serverModalOpen}
        onClose={() => setServerModalOpen(false)}
        onSaved={handleServerSaved}
      />
    </CuttingMatBackground>
  );
}

const styles = StyleSheet.create({
  pager: {
    flex: 1,
  },
  page: {
    flex: 1,
  },
});
