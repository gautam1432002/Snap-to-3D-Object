import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  Modal,
} from 'react-native';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { SvgXml } from 'react-native-svg';
import { Trash2 } from 'lucide-react-native';
import { Colors, Shadows } from '../../constants/theme';
import { PaperSheet } from '../PaperSheet';
import { CraftButton } from '../CraftButton';
import {
  OrigamiCubeIcon,
  RibbonBadgeIcon,
  PrintSheetIcon,
  ScissorsLiftIcon,
} from '../CraftIcons';
import { CreationItem } from '../../services/storage';
import { SAMPLE_TEMPLATES } from '../../utils/sampleTemplates';

interface VaultTabViewProps {
  creations: CreationItem[];
  paperPref: 'A4' | 'Letter';
  onDeleteCreation: (id: string) => Promise<void>;
  onGoToPacks: () => void;
}

export const VaultTabView = React.memo(function VaultTabView({
  creations,
  paperPref,
  onDeleteCreation,
  onGoToPacks,
}: VaultTabViewProps) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [pendingDelete, setPendingDelete] = useState<CreationItem | null>(null);

  const confirmDelete = async () => {
    if (!pendingDelete) return;
    await onDeleteCreation(pendingDelete.id);
    setPendingDelete(null);
  };

  const openCreation = (item: CreationItem) => {
    router.push({
      pathname: '/workflow',
      params: {
        creationId: item.id,
        sampleId: item.sampleId || undefined,
      },
    });
  };

  const builtCount = creations.filter((c) => c.status === 'Built').length;

  return (
    <View style={styles.flexOne}>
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
        <Text style={styles.vaultTitle}>Craft Vault</Text>

        <View style={styles.summaryRow}>
          <View style={styles.summaryPillOuter}>
            <LinearGradient
              colors={['#FFFFFF', '#EEF5FF']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.summaryPill}
            >
              <OrigamiCubeIcon size={16} />
              <Text style={styles.summaryText}>{creations.length} Saved</Text>
            </LinearGradient>
          </View>
          <View style={styles.summaryPillOuter}>
            <LinearGradient
              colors={['#FFFFFF', '#EEF5FF']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.summaryPill}
            >
              <RibbonBadgeIcon size={16} />
              <Text style={styles.summaryText}>{builtCount} Built</Text>
            </LinearGradient>
          </View>
          <View style={styles.summaryPillOuter}>
            <LinearGradient
              colors={['#FFFFFF', '#EEF5FF']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.summaryPill}
            >
              <PrintSheetIcon size={16} />
              <Text style={styles.summaryText}>{paperPref}</Text>
            </LinearGradient>
          </View>
        </View>

        {creations.length === 0 ? (
          <PaperSheet elevated style={styles.emptyCard}>
            <View style={styles.emptyBadgeShadow}>
              <LinearGradient
                colors={['#E4F2FF', '#CBE6FF']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.emptyBadge}
              >
                <ScissorsLiftIcon size={36} />
              </LinearGradient>
            </View>
            <Text style={styles.emptyTitle}>Your Craft Vault is empty</Text>
            <Text style={styles.emptyDesc}>
              Tap the camera button below to scan an object or try a ready Pack!
            </Text>
            <CraftButton
              title="Browse Craft Packs"
              variant="soft"
              small
              onPress={onGoToPacks}
              style={{ marginTop: 12 }}
            />
          </PaperSheet>
        ) : (
          <View style={styles.grid}>
            {creations.map((c, idx) => {
              const tpl = c.sampleId
                ? SAMPLE_TEMPLATES[c.sampleId as keyof typeof SAMPLE_TEMPLATES]
                : null;
              const isBuilt = c.status === 'Built';
              return (
                <Animated.View
                  key={c.id}
                  entering={FadeInDown.duration(260).delay(idx * 40).springify()}
                  style={styles.gridItem}
                >
                  <TouchableOpacity
                    activeOpacity={0.88}
                    onPress={() => openCreation(c)}
                  >
                    <PaperSheet elevated style={styles.card}>
                      <TouchableOpacity
                        onPress={() => setPendingDelete(c)}
                        style={styles.delBtn}
                        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                      >
                        <Trash2 size={14} color={Colors.dangerText} />
                      </TouchableOpacity>

                      <LinearGradient
                        colors={['#F2F8FF', '#DCEEFF']}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 1 }}
                        style={styles.thumbBox}
                      >
                        {c.trimmedBase64 || c.trimmedUrl ? (
                          <Image
                            source={{ uri: c.trimmedBase64 || c.trimmedUrl || '' }}
                            style={{ width: 84, height: 84 }}
                            resizeMode="contain"
                          />
                        ) : tpl ? (
                          <SvgXml xml={tpl.svgMarkup} width={84} height={84} />
                        ) : (
                          <ScissorsLiftIcon size={36} />
                        )}
                      </LinearGradient>

                      <Text style={styles.cardTitle} numberOfLines={1}>
                        {c.name}
                      </Text>

                      <View style={styles.cardMetaRow}>
                        <Text style={styles.cardMeta}>{c.heightCm} cm</Text>
                        <View
                          style={[
                            styles.statusTag,
                            isBuilt ? styles.tagBuilt : styles.tagReady,
                          ]}
                        >
                          <Text
                            style={[
                              styles.statusTagText,
                              isBuilt ? styles.textBuilt : styles.textReady,
                            ]}
                          >
                            {c.status}
                          </Text>
                        </View>
                      </View>
                    </PaperSheet>
                  </TouchableOpacity>
                </Animated.View>
              );
            })}
          </View>
        )}
      </ScrollView>

      <Modal
        visible={!!pendingDelete}
        transparent
        animationType="fade"
        onRequestClose={() => setPendingDelete(null)}
      >
        <View style={styles.backdrop}>
          <PaperSheet elevated style={styles.modalCard}>
            <LinearGradient
              colors={['#FFEBEF', '#FFD6DC']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.modalTrashBadge}
            >
              <Trash2 size={28} color={Colors.dangerText} strokeWidth={2.2} />
            </LinearGradient>
            <Text style={styles.modalTitle}>Delete this craft?</Text>
            <Text style={styles.modalDesc}>
              Remove "{pendingDelete?.name}" from your Craft Vault?
            </Text>
            <View style={styles.modalBtnRow}>
              <CraftButton
                title="Cancel"
                variant="soft"
                small
                onPress={() => setPendingDelete(null)}
                style={{ flex: 1 }}
              />
              <CraftButton
                title="Delete"
                variant="danger"
                small
                onPress={confirmDelete}
                style={{ flex: 1 }}
              />
            </View>
          </PaperSheet>
        </View>
      </Modal>
    </View>
  );
});

const styles = StyleSheet.create({
  flexOne: { flex: 1 },
  scrollContent: {
    paddingHorizontal: 16,
    gap: 14,
  },
  vaultTitle: {
    fontSize: 30,
    fontWeight: '900',
    color: Colors.white,
    textShadowColor: 'rgba(36, 107, 253, 0.42)',
    textShadowOffset: { width: 0, height: 3 },
    textShadowRadius: 8,
    letterSpacing: -0.5,
  },
  summaryRow: {
    flexDirection: 'row',
    gap: 8,
  },
  summaryPillOuter: {
    flex: 1,
    borderRadius: 999,
    backgroundColor: Colors.white,
    ...Shadows.pill,
  },
  summaryPill: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.96)',
  },
  summaryText: {
    fontSize: 11.5,
    fontWeight: '800',
    color: Colors.ink,
  },
  emptyCard: {
    alignItems: 'center',
    paddingVertical: 30,
    paddingHorizontal: 18,
  },
  emptyBadgeShadow: {
    borderRadius: 24,
    marginBottom: 14,
    ...Shadows.pill,
  },
  emptyBadge: {
    width: 72,
    height: 72,
    borderRadius: 24,
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.96)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyTitle: {
    fontSize: 16.5,
    fontWeight: '800',
    color: Colors.ink,
  },
  emptyDesc: {
    fontSize: 12.5,
    color: Colors.muted,
    textAlign: 'center',
    marginTop: 5,
    lineHeight: 18,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 11,
  },
  gridItem: {
    width: '48.2%',
  },
  card: {
    padding: 11,
    gap: 8,
    position: 'relative',
  },
  delBtn: {
    position: 'absolute',
    top: 9,
    right: 9,
    zIndex: 4,
    padding: 6,
    borderRadius: 99,
    backgroundColor: Colors.dangerBg,
    ...Shadows.pill,
    elevation: 2,
  },
  thumbBox: {
    height: 104,
    borderRadius: 20,
    borderWidth: 1.2,
    borderColor: 'rgba(255, 255, 255, 0.92)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: Colors.ink,
  },
  cardMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  cardMeta: {
    fontSize: 11.5,
    fontWeight: '700',
    color: Colors.muted,
  },
  statusTag: {
    paddingVertical: 3,
    paddingHorizontal: 8,
    borderRadius: 99,
  },
  tagReady: { backgroundColor: '#DBEAFE' },
  tagBuilt: { backgroundColor: '#DCFCE7' },
  statusTagText: {
    fontSize: 10,
    fontWeight: '800',
  },
  textReady: { color: '#1D4ED8' },
  textBuilt: { color: '#15803D' },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 34, 56, 0.45)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: {
    width: '100%',
    maxWidth: 330,
    alignItems: 'center',
    padding: 18,
  },
  modalTrashBadge: {
    width: 60,
    height: 60,
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.9)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: Colors.ink,
  },
  modalDesc: {
    fontSize: 12.5,
    color: Colors.muted,
    textAlign: 'center',
    marginTop: 6,
    marginBottom: 14,
  },
  modalBtnRow: {
    flexDirection: 'row',
    gap: 8,
    width: '100%',
  },
});
