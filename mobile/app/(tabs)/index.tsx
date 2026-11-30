import React, { useCallback, useEffect, useRef, useState } from 'react';
import { View, StyleSheet, useWindowDimensions } from 'react-native';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import Animated, {
  useAnimatedScrollHandler,
  useDerivedValue,
  useSharedValue,
} from 'react-native-reanimated';
import { CuttingMatBackground } from '../../components/CuttingMatBackground';
import { GlassTabBar } from '../../components/GlassTabBar';
import { HomeTabView } from '../../components/tabs/HomeTabView';
import { PacksTabView } from '../../components/tabs/PacksTabView';
import { VaultTabView } from '../../components/tabs/VaultTabView';
import { SetupTabView } from '../../components/tabs/SetupTabView';
import { BackStyle } from '../../services/localVision';
import {
  BadgeState,
  CreationItem,
  deleteCreation,
  getAutoEnhancePreference,
  getBadges,
  getDefaultBackStylePreference,
  getPaperPreference,
  getSavedCreations,
  getStats,
  setAutoEnhancePreference,
  setDefaultBackStylePreference,
  setPaperPreference,
  UserStats,
} from '../../services/storage';

const PAGE_COUNT = 4;

export default function PanoramicTabsScreen() {
  const { width: pageWidth } = useWindowDimensions();
  const router = useRouter();
  const params = useLocalSearchParams<{ tab?: string }>();
  const pagerRef = useRef<Animated.ScrollView>(null);

  const [creations, setCreations] = useState<CreationItem[]>([]);
  const [stats, setStats] = useState<UserStats>({ objectsScanned: 0, craftsBuilt: 0 });
  const [paperPref, setPaperPref] = useState<'A4' | 'Letter'>('A4');
  const [autoEnhance, setAutoEnhance] = useState<boolean>(true);
  const [defaultBackStyle, setDefaultBackStyle] = useState<BackStyle>('mirror');
  const [badges, setBadges] = useState<BadgeState>({
    firstCutout: false,
    crisp3d: false,
    printer: false,
    masterFolder: false,
  });

  const scrollX = useSharedValue(0);
  const isDockControlledSV = useSharedValue(0);
  const dockTargetIdxSV = useSharedValue(0);

  const scrollProgress = useDerivedValue(() => {
    if (pageWidth <= 0) return 0;
    const raw = scrollX.value / pageWidth;
    return Math.max(0, Math.min(PAGE_COUNT - 1, raw));
  }, [pageWidth]);

  const refreshData = useCallback(async () => {
    const [list, userStats, pref, enh, backPref, badgeState] = await Promise.all([
      getSavedCreations(),
      getStats(),
      getPaperPreference(),
      getAutoEnhancePreference(),
      getDefaultBackStylePreference(),
      getBadges(),
    ]);
    setCreations(list);
    setStats(userStats);
    setPaperPref(pref);
    setAutoEnhance(enh);
    setDefaultBackStyle(backPref);
    setBadges(badgeState);
  }, []);

  useFocusEffect(
    useCallback(() => {
      refreshData();
    }, [refreshData])
  );

  const handleSelectTab = useCallback(
    (index: number) => {
      const clamped = Math.max(0, Math.min(PAGE_COUNT - 1, index));
      const targetX = clamped * pageWidth;
      pagerRef.current?.scrollTo({ x: targetX, animated: true });
      if (Math.abs(scrollX.value - targetX) < 2) {
        isDockControlledSV.value = 0;
      }
    },
    [pageWidth]
  );

  const handleOpenSetup = useCallback(() => {
    isDockControlledSV.value = 0;
    pagerRef.current?.scrollTo({ x: 3 * pageWidth, animated: true });
  }, [pageWidth]);

  const handleGoToPacks = useCallback(() => {
    isDockControlledSV.value = 0;
    pagerRef.current?.scrollTo({ x: 1 * pageWidth, animated: true });
  }, [pageWidth]);

  // Honor ?tab=0..3 query param (e.g. from workflow.tsx "View Vault" -> tab=2)
  useEffect(() => {
    if (!params.tab || pageWidth <= 0) return;
    const parsed = Number(params.tab);
    if (!Number.isNaN(parsed) && parsed >= 0 && parsed < PAGE_COUNT) {
      isDockControlledSV.value = 0;
      pagerRef.current?.scrollTo({ x: parsed * pageWidth, animated: true });
      router.setParams({ tab: undefined });
    }
  }, [params.tab, pageWidth, router]);

  const scrollHandler = useAnimatedScrollHandler({
    onBeginDrag: () => {
      isDockControlledSV.value = 0;
    },
    onMomentumEnd: () => {
      isDockControlledSV.value = 0;
    },
    onScroll: (event) => {
      const x = event.contentOffset.x;
      scrollX.value = x;
      if (isDockControlledSV.value === 1 && pageWidth > 0) {
        const currentProg = x / pageWidth;
        if (Math.abs(currentProg - dockTargetIdxSV.value) < 0.015) {
          isDockControlledSV.value = 0;
        }
      }
    },
  });

  const handleDeleteCreation = useCallback(async (id: string) => {
    await deleteCreation(id);
    setCreations((prev) => prev.filter((c) => c.id !== id));
  }, []);

  const handleChangePaperSize = useCallback(async (pref: 'A4' | 'Letter') => {
    setPaperPref(pref);
    await setPaperPreference(pref);
  }, []);

  const handleChangeAutoEnhance = useCallback(async (enabled: boolean) => {
    setAutoEnhance(enabled);
    await setAutoEnhancePreference(enabled);
  }, []);

  const handleChangeDefaultBackStyle = useCallback(async (style: BackStyle) => {
    setDefaultBackStyle(style);
    await setDefaultBackStylePreference(style);
  }, []);

  return (
    <CuttingMatBackground scrollProgress={scrollProgress}>
      <Animated.ScrollView
        ref={pagerRef}
        horizontal
        pagingEnabled
        scrollEnabled={false}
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
            onOpenSetup={handleOpenSetup}
            onGoToPacks={handleGoToPacks}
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
            onGoToPacks={handleGoToPacks}
          />
        </View>

        <View style={[styles.page, { width: pageWidth }]}>
          <SetupTabView
            paperSize={paperPref}
            autoEnhance={autoEnhance}
            defaultBackStyle={defaultBackStyle}
            badges={badges}
            stats={stats}
            creations={creations}
            onChangePaperSize={handleChangePaperSize}
            onChangeAutoEnhance={handleChangeAutoEnhance}
            onChangeDefaultBackStyle={handleChangeDefaultBackStyle}
          />
        </View>
      </Animated.ScrollView>

      <GlassTabBar
        scrollProgress={scrollProgress}
        isDockControlledSV={isDockControlledSV}
        dockTargetIdxSV={dockTargetIdxSV}
        onSelectTab={handleSelectTab}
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
