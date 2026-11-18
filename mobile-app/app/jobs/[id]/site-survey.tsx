import React, { useEffect, useState } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  TouchableOpacity, 
  ActivityIndicator,
  Platform,
  StatusBar
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLocalSearchParams, router } from 'expo-router';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../../../src/config/firebase';
import { Lead, SiteSurveyFormStatus } from '../../../src/types';
import { useAuthStore } from '../../../src/stores/useAuthStore';
import { SiteSurveyWizard } from '../../../src/components/survey/SiteSurveyWizard';
import { colors, radius, shadows } from '../../../src/config/theme';
import { ClipboardCheck, X } from 'lucide-react-native';

export default function SiteSurveyScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const { user, profile } = useAuthStore();
  const [lead, setLead] = useState<Lead | null>(null);
  const [loading, setLoading] = useState(true);

  const topSafeInset = Math.max(
    insets.top,
    Platform.OS === 'android' ? (StatusBar.currentHeight || 28) : 20
  );

  useEffect(() => {
    if (!id) return;
    getDoc(doc(db, 'leads', id))
      .then((snap) => {
        if (snap.exists()) {
          setLead({ id: snap.id, ...snap.data() } as Lead);
        }
      })
      .finally(() => setLoading(false));
  }, [id]);

  if (loading || !lead) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color={colors.brand.amber600} />
        <Text style={styles.loadingText}>Loading Site Survey Checklist...</Text>
      </View>
    );
  }

  const currentStatus: SiteSurveyFormStatus = lead.siteSurveyFormStatus || 'NOT_STARTED';

  const getStatusBadgeStyle = (st: SiteSurveyFormStatus) => {
    switch (st) {
      case 'COMPLETED':
        return { bg: '#DCFCE7', text: '#15803D', border: '#86EFAC' };
      case 'SUBMITTED':
        return { bg: '#DBEAFE', text: '#1D4ED8', border: '#93C5FD' };
      case 'IN_PROGRESS':
        return { bg: '#F3E8FF', text: '#7E22CE', border: '#D8B4FE' };
      case 'DRAFT':
        return { bg: '#FEF3C7', text: '#B45309', border: '#FCD34D' };
      default:
        return { bg: '#F1F5F9', text: '#475569', border: '#CBD5E1' };
    }
  };

  const badgeTheme = getStatusBadgeStyle(currentStatus);

  return (
    <View style={styles.container}>
      {/* Top Header Bar Matching Desktop CRM Modal */}
      <View style={[styles.headerWrapper, { paddingTop: topSafeInset }]}>
        <View style={styles.headerBar}>
          <View style={styles.headerLeftGroup}>
            <View style={styles.purpleIconBox}>
              <ClipboardCheck size={20} color="#9333EA" />
            </View>
            <View style={styles.headerTextGroup}>
              <View style={styles.titleRow}>
                <Text style={styles.headerTitle}>SITE SURVEY CHECK LIST</Text>
                <View style={[styles.statusBadge, { backgroundColor: badgeTheme.bg, borderColor: badgeTheme.border }]}>
                  <Text style={[styles.statusBadgeText, { color: badgeTheme.text }]}>
                    {currentStatus.replace('_', ' ')}
                  </Text>
                </View>
                <Text style={styles.leadNumberText}>({lead.leadNumber})</Text>
              </View>
              <Text style={styles.headerSubtitle} numberOfLines={1}>
                Phase 3 — Site Survey Checklist Form (Filled by Technical Engineer)
              </Text>
            </View>
          </View>

          <TouchableOpacity 
            onPress={() => router.back()} 
            style={styles.closeBtn}
            accessibilityLabel="Close Survey"
          >
            <X size={18} color={colors.brand.slate600} />
          </TouchableOpacity>
        </View>
      </View>

      <SiteSurveyWizard
        lead={lead}
        currentUser={{
          uid: user?.uid || 'tech',
          name: profile?.name || 'Technician',
          role: profile?.role,
        }}
        onSuccess={(updated) => {
          setLead(updated);
          router.replace({
            pathname: '/jobs/[id]',
            params: { id: lead.id }
          });
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.brand.slate50,
  },
  headerWrapper: {
    backgroundColor: colors.brand.white,
    borderBottomWidth: 1,
    borderBottomColor: colors.brand.slate200,
    ...shadows.sm,
    zIndex: 10,
  },
  headerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingTop: 8,
    paddingBottom: 12,
  },
  headerLeftGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: 10,
  },
  purpleIconBox: {
    width: 38,
    height: 38,
    borderRadius: radius.md,
    backgroundColor: '#F3E8FF',
    borderWidth: 1,
    borderColor: '#E9D5FF',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  headerTextGroup: {
    flex: 1,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
  },
  headerTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.brand.slate900,
    letterSpacing: 0.3,
  },
  statusBadge: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: radius.full,
    borderWidth: 1,
  },
  statusBadgeText: {
    fontSize: 9,
    fontWeight: '800',
  },
  leadNumberText: {
    fontSize: 11,
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
    color: colors.brand.slate500,
  },
  headerSubtitle: {
    fontSize: 10,
    color: colors.brand.slate500,
    marginTop: 2,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: radius.full,
    backgroundColor: colors.brand.slate100,
    borderWidth: 1,
    borderColor: colors.brand.slate200,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.brand.slate50,
  },
  loadingText: {
    fontSize: 13,
    color: colors.brand.slate500,
    marginTop: 10,
  },
});
