import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors, Shadows } from '../../constants/theme';
import { PaperSheet } from '../PaperSheet';
import { CraftButton } from '../CraftButton';
import {
  ServerNodeIcon,
  PrintSheetIcon,
  TrophyCraftIcon,
  ScissorsLiftIcon,
  OrigamiCubeIcon,
  RibbonBadgeIcon,
} from '../CraftIcons';
import {
  checkBackendHealth,
  getEnvDefaultApiUrl,
  saveActiveApiBaseUrl,
} from '../../services/api';
import { BadgeState, CreationItem, UserStats } from '../../services/storage';

interface SetupTabViewProps {
  apiUrl: string;
  backendOnline: boolean | null;
  paperSize: 'A4' | 'Letter';
  badges: BadgeState;
  stats: UserStats;
  creations: CreationItem[];
  onChangePaperSize: (pref: 'A4' | 'Letter') => Promise<void>;
  onServerSaved: (newUrl: string, ok: boolean) => void;
}

export const SetupTabView = React.memo(function SetupTabView({
  apiUrl,
  backendOnline,
  paperSize,
  badges,
  stats,
  creations,
  onChangePaperSize,
  onServerSaved,
}: SetupTabViewProps) {
  const insets = useSafeAreaInsets();
  const [urlInput, setUrlInput] = useState(apiUrl);
  const [testing, setTesting] = useState(false);
  const [connMsg, setConnMsg] = useState<string | null>(null);
  const [connOk, setConnOk] = useState<boolean>(!!backendOnline);

  useEffect(() => {
    setUrlInput(apiUrl);
  }, [apiUrl]);

  useEffect(() => {
    if (backendOnline !== null) {
      setConnOk(backendOnline);
      setConnMsg((prev) =>
        prev && !prev.startsWith('Connected') && !prev.startsWith('Offline')
          ? prev
          : backendOnline
          ? 'Connected (HTTP 200)'
          : 'Offline (unreachable)'
      );
    }
  }, [backendOnline]);

  const handleTestConnection = async () => {
    const clean = urlInput.trim().replace(/\/+$/, '');
    if (!clean) {
      setConnOk(false);
      setConnMsg('Enter a valid URL like http://192.168.1.5:8000');
      return;
    }
    setTesting(true);
    await saveActiveApiBaseUrl(clean);
    const res = await checkBackendHealth(clean);
    setTesting(false);
    setConnOk(res.ok);
    setConnMsg(
      res.ok
        ? `Connected to ${res.url} (${res.statusText})`
        : `Cannot reach ${res.url}: ${res.statusText}`
    );
    onServerSaved(res.url, res.ok);
  };

  const handleResetUrl = async () => {
    const def = getEnvDefaultApiUrl();
    setUrlInput(def);
    await saveActiveApiBaseUrl(null);
    const res = await checkBackendHealth(def);
    setConnOk(res.ok);
    setConnMsg(
      res.ok
        ? `Reset & connected to ${def}`
        : `Reset to ${def} (${res.statusText})`
    );
    onServerSaved(def, res.ok);
  };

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
        <View style={styles.headingRow}>
          <ServerNodeIcon size={21} />
          <Text style={styles.cardHeading}>Backend Vision Server URL</Text>
        </View>
        <Text style={styles.cardSub}>
          Enter your PC's Wi-Fi IPv4 address running FastAPI on port 8000.
        </Text>
        <TextInput
          value={urlInput}
          onChangeText={setUrlInput}
          placeholder="http://192.168.1.5:8000"
          placeholderTextColor="#94a3b8"
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="url"
          style={styles.input}
        />
        {connMsg && (
          <View style={[styles.statusBox, connOk ? styles.statusOk : styles.statusErr]}>
            <Text style={[styles.statusText, connOk ? styles.textOk : styles.textErr]}>
              {connMsg}
            </Text>
          </View>
        )}
        <CraftButton
          title={testing ? 'Testing...' : 'Test Connection'}
          variant="primary"
          loading={testing}
          onPress={handleTestConnection}
        />
        <CraftButton
          title="Reset to Default IP"
          variant="soft"
          small
          onPress={handleResetUrl}
        />
      </PaperSheet>

      <PaperSheet elevated style={styles.paperRow}>
        <View style={{ flex: 1 }}>
          <View style={styles.headingRow}>
            <PrintSheetIcon size={21} />
            <Text style={styles.cardHeading}>Paper Format</Text>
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
    gap: 14,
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
  headingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  cardHeading: {
    fontSize: 15.5,
    fontWeight: '800',
    color: Colors.ink,
  },
  cardSub: {
    fontSize: 12,
    color: Colors.muted,
    lineHeight: 17,
  },
  input: {
    paddingVertical: 11,
    paddingHorizontal: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.softSkyBorder,
    backgroundColor: Colors.softSky,
    color: Colors.ink,
    fontSize: 14,
    fontWeight: '600',
  },
  statusBox: {
    padding: 9,
    borderRadius: 12,
  },
  statusOk: { backgroundColor: '#DCFCE7' },
  statusErr: { backgroundColor: Colors.dangerBg },
  statusText: { fontSize: 12, fontWeight: '700' },
  textOk: { color: '#166534' },
  textErr: { color: Colors.dangerText },
  paperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  segBtns: {
    flexDirection: 'row',
    gap: 5,
    backgroundColor: Colors.softSky,
    borderWidth: 1,
    borderColor: Colors.softSkyBorder,
    padding: 4,
    borderRadius: 999,
    width: 142,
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
    fontSize: 12,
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
