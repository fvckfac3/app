import { useState, useEffect } from 'react';
import { View, StyleSheet, Text, ScrollView, RefreshControl } from 'react-native';
import { Card, Button, ProgressBar } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { supabase } from '../../services/supabase';
import { colors, spacing } from '../../constants/theme';
import { formatPairCode } from '../../utils/pairCode';
import DailyCheckInModal from '../../components/DailyCheckInModal';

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
      <View style={styles.loadingContainer}>
        <Text>Loading...</Text>
      </View>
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
        {/* Welcome Header */}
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

        {/* Partner Status Card */}
        {!partner && user && (
          <Card style={styles.card} data-testid="partner-invite-card">
            <Card.Content>
              <Text style={styles.cardTitle}>Invite Your Partner</Text>
              <Text style={styles.cardSubtitle}>
                Share your Pair Code to connect with your partner
              </Text>
              <View style={styles.pairCodeContainer}>
                <Text style={styles.pairCode}>{formatPairCode(user.pair_code)}</Text>
              </View>
              <Button
                mode="outlined"
                onPress={() => router.push('/(tabs)/partner')}
                style={styles.inviteButton}
                data-testid="go-to-partner-btn"
              >
                Go to Partner Section
              </Button>
            </Card.Content>
          </Card>
        )}

        {/* Stats Cards */}
        {partner && (
          <View style={styles.statsContainer}>
            <Card style={styles.statCard}>
              <Card.Content>
                <Text style={styles.statValue}>{completedAssessments}</Text>
                <Text style={styles.statLabel}>Assessments</Text>
                <Text style={styles.statLabel}>Completed</Text>
              </Card.Content>
            </Card>
            <Card style={styles.statCard}>
              <Card.Content>
                <Text style={styles.statValue}>🔥 {streak}</Text>
                <Text style={styles.statLabel}>Day Streak</Text>
              </Card.Content>
            </Card>
          </View>
        )}

        {/* Progress Card */}
        {partner && (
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
              <Button
                mode="contained"
                onPress={() => router.push('/(tabs)/assessments')}
                style={styles.actionButton}
                data-testid="start-assessment-btn"
              >
                {completedAssessments === 0 ? 'Start First Assessment' : 'Continue Assessments'}
              </Button>
            </Card.Content>
          </Card>
        )}

        {/* Quick Actions */}
        <View style={styles.quickActions}>
          <Text style={styles.sectionTitle}>Quick Actions</Text>
          <Button
            mode="outlined"
            icon="heart"
            onPress={() => setShowCheckIn(true)}
            style={styles.quickActionButton}
            data-testid="daily-checkin-btn"
          >
            Daily Check-In
          </Button>
          <Button
            mode="outlined"
            icon="lightbulb-outline"
            onPress={() => router.push('/(tabs)/activities')}
            style={styles.quickActionButton}
          >
            Browse Activities
          </Button>
        </View>
      </ScrollView>

      {/* Daily Check-In Modal */}
      {coupleUnit && (
        <DailyCheckInModal
          visible={showCheckIn}
          onDismiss={() => setShowCheckIn(false)}
          coupleUnitId={coupleUnit.id}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  scrollView: {
    flex: 1,
  },
  header: {
    padding: spacing.lg,
    backgroundColor: colors.blush,
  },
  greeting: {
    fontSize: 24,
    fontWeight: 'bold',
    color: colors.primary,
    marginBottom: spacing.xs,
  },
  subgreeting: {
    fontSize: 16,
    color: colors.gray,
  },
  card: {
    margin: spacing.md,
    marginTop: spacing.lg,
    borderRadius: 16,
    elevation: 3,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: colors.primary,
    marginBottom: spacing.xs,
  },
  cardSubtitle: {
    fontSize: 14,
    color: colors.gray,
    marginBottom: spacing.md,
  },
  pairCodeContainer: {
    backgroundColor: colors.blush,
    padding: spacing.lg,
    borderRadius: 12,
    alignItems: 'center',
    marginVertical: spacing.md,
  },
  pairCode: {
    fontSize: 32,
    fontWeight: 'bold',
    color: colors.primary,
    letterSpacing: 4,
  },
  inviteButton: {
    borderColor: colors.accent,
    marginTop: spacing.sm,
  },
  statsContainer: {
    flexDirection: 'row',
    paddingHorizontal: spacing.md,
    marginTop: spacing.md,
    gap: spacing.md,
  },
  statCard: {
    flex: 1,
    borderRadius: 12,
    elevation: 2,
  },
  statValue: {
    fontSize: 28,
    fontWeight: 'bold',
    color: colors.accent,
    textAlign: 'center',
    marginBottom: spacing.xs,
  },
  statLabel: {
    fontSize: 12,
    color: colors.gray,
    textAlign: 'center',
  },
  progressBar: {
    height: 10,
    borderRadius: 5,
    marginTop: spacing.md,
    marginBottom: spacing.lg,
  },
  actionButton: {
    backgroundColor: colors.accent,
    borderRadius: 8,
  },
  quickActions: {
    padding: spacing.lg,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: colors.primary,
    marginBottom: spacing.md,
  },
  quickActionButton: {
    borderColor: colors.primary,
    marginBottom: spacing.md,
  },
});