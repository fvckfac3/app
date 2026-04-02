import { useState, useEffect } from 'react';
import { View, StyleSheet, Text, ScrollView, RefreshControl } from 'react-native';
import { Card, Button, ProgressBar } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { supabase } from '../../services/supabase';
import { colors, spacing } from '../../constants/theme';
import { formatPairCode } from '../../utils/pairCode';
import DailyCheckInModal from '../../components/DailyCheckInModal';
import FadeInView from '../../components/animated/FadeInView';
import ScaleButton from '../../components/animated/ScaleButton';
import SkeletonLoader from '../../components/animated/SkeletonLoader';
import { useSubscription } from '../../hooks/useSubscription';
import PaywallModal from '../../components/subscription/PaywallModal';
import PremiumBadge from '../../components/subscription/PremiumBadge';
import UpgradeButton from '../../components/subscription/UpgradeButton';

export default function DashboardScreen() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [user, setUser] = useState(null);
  const [coupleUnit, setCoupleUnit] = useState(null);
  const [partner, setPartner] = useState(null);
  const [completedAssessments, setCompletedAssessments] = useState(0);
  const [streak, setStreak] = useState(0);
  const [showCheckIn, setShowCheckIn] = useState(false);
  const [showPaywall, setShowPaywall] = useState(false);
  
  // Get subscription data
  const { isPremium, packages, usage, loading: subscriptionLoading } = useSubscription(user?.id);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  async function fetchDashboardData() {
    try {
      // Get current user
      const { data: { user: authUser } } = await supabase.auth.getUser();
      if (!authUser) return;

      // Get user profile
      const { data: userData } = await supabase
        .from('users')
        .select('*')
        .eq('id', authUser.id)
        .single();
      
      setUser(userData);

      // Get couple unit
      const { data: coupleData } = await supabase
        .from('couple_units')
        .select('*')
        .or(`user1_id.eq.${authUser.id},user2_id.eq.${authUser.id}`)
        .eq('status', 'active')
        .single();

      if (coupleData) {
        setCoupleUnit(coupleData);
        
        // Get partner info
        const partnerId = coupleData.user1_id === authUser.id 
          ? coupleData.user2_id 
          : coupleData.user1_id;
        
        const { data: partnerData } = await supabase
          .from('users')
          .select('*')
          .eq('id', partnerId)
          .single();
        
        setPartner(partnerData);

        // Get completed assessments count
        const { count } = await supabase
          .from('couple_results')
          .select('*', { count: 'exact', head: true })
          .eq('couple_unit_id', coupleData.id);
        
        setCompletedAssessments(count || 0);

        // Get streak
        const { data: streakData } = await supabase
          .from('streaks')
          .select('*')
          .eq('couple_unit_id', coupleData.id)
          .single();
        
        if (streakData) {
          setStreak(streakData.current_streak);
        }
      }
    } catch (error) {
      console.error('Error fetching dashboard:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }

  function onRefresh() {
    setRefreshing(true);
    fetchDashboardData();
  }

  if (loading) {
    return (
      <SafeAreaView style={styles.container} edges={['bottom']}>
        <LinearGradient
          colors={[colors.blush, colors.white]}
          style={styles.headerGradient}
        >
          <View style={styles.header}>
            <SkeletonLoader height={30} width="70%" style={{ marginBottom: spacing.sm }} />
            <SkeletonLoader height={20} width="90%" />
          </View>
        </LinearGradient>
        <View style={{ padding: spacing.md }}>
          <SkeletonLoader height={150} style={{ marginBottom: spacing.md }} />
          <View style={{ flexDirection: 'row', gap: spacing.md }}>
            <SkeletonLoader height={120} style={{ flex: 1 }} />
            <SkeletonLoader height={120} style={{ flex: 1 }} />
          </View>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      <ScrollView
        style={styles.scrollView}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {/* Welcome Header with Gradient */}
        <LinearGradient
          colors={[colors.blush, colors.white]}
          style={styles.headerGradient}
        >
          <FadeInView>
            <View style={styles.header}>
              <Text style={styles.greeting}>Welcome back, {user?.name}! ❤️</Text>
              {partner ? (
                <Text style={styles.subgreeting}>
                  You and {partner.name} are on this journey together
                </Text>
              ) : (
                <Text style={styles.subgreeting}>
                  Invite your partner to get started
                </Text>
              )}
            </View>
          </FadeInView>
        </LinearGradient>

        {/* Upgrade to Premium CTA (Free Users Only) */}
        {!isPremium && user && (
          <FadeInView delay={100} style={{ marginHorizontal: spacing.md, marginTop: spacing.md }}>
            <Card style={styles.upgradeCard}>
              <Card.Content>
                <View style={styles.upgradeHeader}>
                  <Text style={styles.upgradeTitle}>⭐ Upgrade to Premium</Text>
                </View>
                <Text style={styles.upgradeSubtitle}>
                  You've used {usage?.assessments_used || 0} of {usage?.assessments_limit || 1} free assessments this month
                </Text>
                <View style={styles.upgradeFeatures}>
                  <Text style={styles.upgradeFeature}>✓ Unlimited assessments</Text>
                  <Text style={styles.upgradeFeature}>✓ Full AI insights</Text>
                  <Text style={styles.upgradeFeature}>✓ All activities</Text>
                </View>
                <UpgradeButton onPress={() => setShowPaywall(true)} />
              </Card.Content>
            </Card>
          </FadeInView>
        )}

        {/* Partner Status Card */}
        {!partner && user && (
          <FadeInView delay={100} style={{ marginHorizontal: spacing.md, marginTop: spacing.lg }}>
            <Card style={styles.inviteCard} data-testid="partner-invite-card">
              <Card.Content>
                <Text style={styles.cardTitle}>✨ Invite Your Partner</Text>
                <Text style={styles.cardSubtitle}>
                  Share your Pair Code to connect with your partner
                </Text>
                <View style={styles.pairCodeContainer}>
                  <Text style={styles.pairCode}>{formatPairCode(user.pair_code)}</Text>
                </View>
                <ScaleButton onPress={() => router.push('/(tabs)/partner')} testID="go-to-partner-btn">
                  <View style={styles.outlinedButton}>
                    <Text style={styles.outlinedButtonText}>Go to Partner Section →</Text>
                  </View>
                </ScaleButton>
              </Card.Content>
            </Card>
          </FadeInView>
        )}

        {/* Stats Cards */}
        {partner && (
          <View style={styles.statsContainer}>
            <FadeInView delay={100} style={{ flex: 1 }}>
              <Card style={styles.statCard}>
                <Card.Content>
                  <Text style={styles.statValue}>{completedAssessments}</Text>
                  <Text style={styles.statLabel}>Assessments</Text>
                  <Text style={styles.statLabel}>Completed</Text>
                </Card.Content>
              </Card>
            </FadeInView>
            <FadeInView delay={200} style={{ flex: 1 }}>
              <Card style={styles.statCard}>
                <Card.Content>
                  <Text style={styles.statValue}>🔥 {streak}</Text>
                  <Text style={styles.statLabel}>Day Streak</Text>
                </Card.Content>
              </Card>
            </FadeInView>
          </View>
        )}

        {/* Progress Card */}
        {partner && (
          <FadeInView delay={300} style={{ marginHorizontal: spacing.md, marginTop: spacing.md }}>
            <Card style={styles.card}>
              <Card.Content>
                <Text style={styles.cardTitle}>Your Relationship Journey</Text>
                <Text style={styles.cardSubtitle}>
                  {completedAssessments} of 3 core assessments completed
                </Text>
                <ProgressBar 
                  progress={completedAssessments / 3} 
                  color={colors.teal}
                  style={styles.progressBar}
                />
                <ScaleButton 
                  onPress={() => router.push('/(tabs)/assessments')}
                  testID="start-assessment-btn"
                >
                  <View style={styles.primaryButton}>
                    <Text style={styles.primaryButtonText}>
                      {completedAssessments === 0 ? 'Start First Assessment' : 'Continue Assessments'}
                    </Text>
                  </View>
                </ScaleButton>
              </Card.Content>
            </Card>
          </FadeInView>
        )}

        {/* Quick Actions */}
        <FadeInView delay={400} style={styles.quickActions}>
          <Text style={styles.sectionTitle}>Quick Actions</Text>
          <ScaleButton 
            onPress={() => setShowCheckIn(true)}
            testID="daily-checkin-btn"
          >
            <View style={styles.quickActionCard}>
              <Text style={styles.quickActionIcon}>💝</Text>
              <View style={{ flex: 1 }}>
                <Text style={styles.quickActionTitle}>Daily Check-In</Text>
                <Text style={styles.quickActionSubtitle}>Share how you're feeling today</Text>
              </View>
              <Text style={styles.quickActionArrow}>→</Text>
            </View>
          </ScaleButton>
          <ScaleButton onPress={() => router.push('/(tabs)/activities')}>
            <View style={styles.quickActionCard}>
              <Text style={styles.quickActionIcon}>🎯</Text>
              <View style={{ flex: 1 }}>
                <Text style={styles.quickActionTitle}>Browse Activities</Text>
                <Text style={styles.quickActionSubtitle}>Strengthen your bond together</Text>
              </View>
              <Text style={styles.quickActionArrow}>→</Text>
            </View>
          </ScaleButton>
        </FadeInView>
      </ScrollView>

      {/* Daily Check-In Modal */}
      {coupleUnit && (
        <DailyCheckInModal
          visible={showCheckIn}
          onDismiss={() => setShowCheckIn(false)}
          coupleUnitId={coupleUnit.id}
        />
      )}

      {/* Paywall Modal */}
      <PaywallModal
        visible={showPaywall}
        onClose={() => setShowPaywall(false)}
        packages={packages}
        onSuccess={() => {
          setShowPaywall(false);
          router.push('/subscription/success');
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollView: {
    flex: 1,
  },
  headerGradient: {
    paddingBottom: spacing.md,
  },
  header: {
    padding: spacing.lg,
  },
  greeting: {
    fontSize: 28,
    fontWeight: 'bold',
    color: colors.primary,
    marginBottom: spacing.xs,
  },
  subgreeting: {
    fontSize: 16,
    color: colors.gray,
    lineHeight: 22,
  },
  card: {
    borderRadius: 20,
    elevation: 4,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    backgroundColor: colors.white,
  },
  inviteCard: {
    borderRadius: 20,
    elevation: 4,
    shadowColor: colors.accent,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    backgroundColor: colors.white,
  },
  cardTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: colors.primary,
    marginBottom: spacing.xs,
  },
  cardSubtitle: {
    fontSize: 14,
    color: colors.gray,
    marginBottom: spacing.md,
    lineHeight: 20,
  },
  pairCodeContainer: {
    backgroundColor: colors.blush,
    padding: spacing.xl,
    borderRadius: 16,
    alignItems: 'center',
    marginVertical: spacing.lg,
  },
  pairCode: {
    fontSize: 36,
    fontWeight: 'bold',
    color: colors.primary,
    letterSpacing: 6,
  },
  outlinedButton: {
    borderWidth: 2,
    borderColor: colors.accent,
    borderRadius: 12,
    padding: spacing.md,
    alignItems: 'center',
  },
  outlinedButtonText: {
    color: colors.accent,
    fontSize: 16,
    fontWeight: '600',
  },
  statsContainer: {
    flexDirection: 'row',
    paddingHorizontal: spacing.md,
    marginTop: spacing.md,
    gap: spacing.md,
  },
  statCard: {
    borderRadius: 16,
    elevation: 3,
    backgroundColor: colors.white,
  },
  statValue: {
    fontSize: 32,
    fontWeight: 'bold',
    color: colors.accent,
    textAlign: 'center',
    marginBottom: spacing.xs,
  },
  statLabel: {
    fontSize: 13,
    color: colors.gray,
    textAlign: 'center',
  },
  progressBar: {
    height: 12,
    borderRadius: 6,
    marginTop: spacing.md,
    marginBottom: spacing.lg,
  },
  primaryButton: {
    backgroundColor: colors.accent,
    borderRadius: 12,
    padding: spacing.md,
    alignItems: 'center',
    shadowColor: colors.accent,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5,
  },
  primaryButtonText: {
    color: colors.white,
    fontSize: 16,
    fontWeight: '700',
  },
  quickActions: {
    padding: spacing.lg,
  },
  sectionTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: colors.primary,
    marginBottom: spacing.md,
  },
  quickActionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.white,
    padding: spacing.lg,
    borderRadius: 16,
    marginBottom: spacing.md,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 2,
  },
  quickActionIcon: {
    fontSize: 32,
    marginRight: spacing.md,
  },
  quickActionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.primary,
    marginBottom: spacing.xs / 2,
  },
  quickActionSubtitle: {
    fontSize: 13,
    color: colors.gray,
  },
  quickActionArrow: {
    fontSize: 20,
    color: colors.accent,
    marginLeft: spacing.sm,
  },
  upgradeCard: {
    borderRadius: 20,
    elevation: 4,
    shadowColor: colors.gold,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 12,
    backgroundColor: colors.white,
    borderWidth: 2,
    borderColor: colors.gold,
  },
  upgradeHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  upgradeTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: colors.primary,
  },
  upgradeSubtitle: {
    fontSize: 14,
    color: colors.gray,
    marginBottom: spacing.md,
    lineHeight: 20,
  },
  upgradeFeatures: {
    marginBottom: spacing.md,
  },
  upgradeFeature: {
    fontSize: 14,
    color: colors.primary,
    marginBottom: spacing.xs,
  },
});