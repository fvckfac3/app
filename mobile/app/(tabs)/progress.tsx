import { useState, useEffect } from 'react';
import { View, StyleSheet, Text, ScrollView, Dimensions } from 'react-native';
import { Card } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { supabase } from '../../services/supabase';
import { colors, spacing } from '../../constants/theme';

const { width } = Dimensions.get('window');

export default function ProgressScreen() {
  const [loading, setLoading] = useState(true);
  const [coupleUnit, setCoupleUnit] = useState(null);
  const [stats, setStats] = useState({
    totalAssessments: 0,
    totalActivities: 0,
    checkInsCount: 0,
    messagesCount: 0,
    currentStreak: 0,
    longestStreak: 0,
  });
  const [recentCheckIns, setRecentCheckIns] = useState([]);

  useEffect(() => {
    fetchProgressData();
  }, []);

  async function fetchProgressData() {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      // Get couple unit
      const { data: coupleData } = await supabase
        .from('couple_units')
        .select('*')
        .or(`user1_id.eq.${user.id},user2_id.eq.${user.id}`)
        .eq('status', 'active')
        .single();

      if (!coupleData) {
        setLoading(false);
        return;
      }

      setCoupleUnit(coupleData);

      // Get completed assessments count
      const { count: assessmentsCount } = await supabase
        .from('couple_results')
        .select('*', { count: 'exact', head: true })
        .eq('couple_unit_id', coupleData.id);

      // Get completed activities count
      const { count: activitiesCount } = await supabase
        .from('activity_completions')
        .select('*', { count: 'exact', head: true })
        .eq('couple_unit_id', coupleData.id);

      // Get check-ins count
      const { count: checkInsCount } = await supabase
        .from('daily_checkins')
        .select('*', { count: 'exact', head: true })
        .eq('couple_unit_id', coupleData.id);

      // Get messages count
      const { count: messagesCount } = await supabase
        .from('messages')
        .select('*', { count: 'exact', head: true })
        .eq('couple_unit_id', coupleData.id);

      // Get streak
      const { data: streakData } = await supabase
        .from('streaks')
        .select('*')
        .eq('couple_unit_id', coupleData.id)
        .single();

      // Get recent check-ins
      const { data: checkInsData } = await supabase
        .from('daily_checkins')
        .select('*, users!daily_checkins_user_id_fkey(name)')
        .eq('couple_unit_id', coupleData.id)
        .order('date', { ascending: false })
        .limit(7);

      setStats({
        totalAssessments: assessmentsCount || 0,
        totalActivities: activitiesCount || 0,
        checkInsCount: checkInsCount || 0,
        messagesCount: messagesCount || 0,
        currentStreak: streakData?.current_streak || 0,
        longestStreak: streakData?.longest_streak || 0,
      });

      setRecentCheckIns(checkInsData || []);
    } catch (error) {
      console.error('Error fetching progress:', error);
    } finally {
      setLoading(false);
    }
  }

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <Text>Loading progress...</Text>
      </View>
    );
  }

  if (!coupleUnit) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyIcon}>📊</Text>
          <Text style={styles.emptyTitle}>No Progress Data</Text>
          <Text style={styles.emptyText}>
            Connect with your partner to start tracking your journey
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      <ScrollView style={styles.scrollView}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Your Progress</Text>
          <Text style={styles.headerSubtitle}>
            Tracking your relationship wellness journey
          </Text>
        </View>

        {/* Stats Grid */}
        <View style={styles.statsGrid}>
          <Card style={styles.statCard}>
            <Card.Content>
              <Text style={styles.statIcon}>📋</Text>
              <Text style={styles.statValue}>{stats.totalAssessments}</Text>
              <Text style={styles.statLabel}>Assessments</Text>
              <Text style={styles.statLabel}>Completed</Text>
            </Card.Content>
          </Card>

          <Card style={styles.statCard}>
            <Card.Content>
              <Text style={styles.statIcon}>🎯</Text>
              <Text style={styles.statValue}>{stats.totalActivities}</Text>
              <Text style={styles.statLabel}>Activities</Text>
              <Text style={styles.statLabel}>Done</Text>
            </Card.Content>
          </Card>

          <Card style={styles.statCard}>
            <Card.Content>
              <Text style={styles.statIcon}>💬</Text>
              <Text style={styles.statValue}>{stats.messagesCount}</Text>
              <Text style={styles.statLabel}>Messages</Text>
              <Text style={styles.statLabel}>Exchanged</Text>
            </Card.Content>
          </Card>

          <Card style={styles.statCard}>
            <Card.Content>
              <Text style={styles.statIcon}>✅</Text>
              <Text style={styles.statValue}>{stats.checkInsCount}</Text>
              <Text style={styles.statLabel}>Check-Ins</Text>
              <Text style={styles.statLabel}>Logged</Text>
            </Card.Content>
          </Card>
        </View>

        {/* Streak Card */}
        <Card style={styles.card}>
          <Card.Content>
            <Text style={styles.cardTitle}>🔥 Streak</Text>
            <View style={styles.streakContainer}>
              <View style={styles.streakItem}>
                <Text style={styles.streakValue}>{stats.currentStreak}</Text>
                <Text style={styles.streakLabel}>Current Streak</Text>
              </View>
              <View style={styles.streakDivider} />
              <View style={styles.streakItem}>
                <Text style={styles.streakValue}>{stats.longestStreak}</Text>
                <Text style={styles.streakLabel}>Longest Streak</Text>
              </View>
            </View>
          </Card.Content>
        </Card>

        {/* Recent Check-Ins */}
        {recentCheckIns.length > 0 && (
          <Card style={styles.card}>
            <Card.Content>
              <Text style={styles.cardTitle}>Recent Check-Ins</Text>
              {recentCheckIns.map((checkIn, index) => (
                <View key={checkIn.id} style={styles.checkInItem}>
                  <View style={styles.checkInHeader}>
                    <Text style={styles.checkInName}>{checkIn.users?.name}</Text>
                    <Text style={styles.checkInDate}>
                      {new Date(checkIn.date).toLocaleDateString()}
                    </Text>
                  </View>
                  <View style={styles.checkInDetails}>
                    <Text style={styles.checkInMood}>😊 {checkIn.mood}</Text>
                    <Text style={styles.checkInScore}>
                      Connection: {checkIn.connection_score}/10
                    </Text>
                  </View>
                  {checkIn.appreciation && (
                    <Text style={styles.checkInAppreciation}>
                      💝 {checkIn.appreciation}
                    </Text>
                  )}
                </View>
              ))}
            </Card.Content>
          </Card>
        )}

        {/* Milestones */}
        <Card style={styles.card}>
          <Card.Content>
            <Text style={styles.cardTitle}>🏆 Milestones</Text>
            <View style={styles.milestone}>
              <Text style={styles.milestoneIcon}>
                {stats.totalAssessments >= 3 ? '✅' : '⭕'}
              </Text>
              <Text style={styles.milestoneText}>Complete 3 assessments</Text>
            </View>
            <View style={styles.milestone}>
              <Text style={styles.milestoneIcon}>
                {stats.currentStreak >= 7 ? '✅' : '⭕'}
              </Text>
              <Text style={styles.milestoneText}>7-day streak</Text>
            </View>
            <View style={styles.milestone}>
              <Text style={styles.milestoneIcon}>
                {stats.totalActivities >= 5 ? '✅' : '⭕'}
              </Text>
              <Text style={styles.milestoneText}>Complete 5 activities</Text>
            </View>
            <View style={styles.milestone}>
              <Text style={styles.milestoneIcon}>
                {stats.messagesCount >= 50 ? '✅' : '⭕'}
              </Text>
              <Text style={styles.milestoneText}>Exchange 50 messages</Text>
            </View>
          </Card.Content>
        </Card>
      </ScrollView>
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
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: colors.primary,
    marginBottom: spacing.xs,
  },
  headerSubtitle: {
    fontSize: 14,
    color: colors.gray,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    padding: spacing.md,
    gap: spacing.md,
  },
  statCard: {
    width: (width - spacing.md * 3) / 2,
    borderRadius: 12,
    elevation: 2,
  },
  statIcon: {
    fontSize: 32,
    textAlign: 'center',
    marginBottom: spacing.sm,
  },
  statValue: {
    fontSize: 28,
    fontWeight: 'bold',
    color: colors.accent,
    textAlign: 'center',
  },
  statLabel: {
    fontSize: 12,
    color: colors.gray,
    textAlign: 'center',
  },
  card: {
    margin: spacing.md,
    borderRadius: 16,
    elevation: 2,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: colors.primary,
    marginBottom: spacing.md,
  },
  streakContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
  },
  streakItem: {
    flex: 1,
    alignItems: 'center',
  },
  streakValue: {
    fontSize: 36,
    fontWeight: 'bold',
    color: colors.gold,
  },
  streakLabel: {
    fontSize: 13,
    color: colors.gray,
    marginTop: spacing.xs,
  },
  streakDivider: {
    width: 1,
    height: 60,
    backgroundColor: colors.lightGray,
  },
  checkInItem: {
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.lightGray,
  },
  checkInHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: spacing.xs,
  },
  checkInName: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.primary,
  },
  checkInDate: {
    fontSize: 13,
    color: colors.gray,
  },
  checkInDetails: {
    flexDirection: 'row',
    gap: spacing.md,
    marginBottom: spacing.xs,
  },
  checkInMood: {
    fontSize: 14,
    color: colors.black,
  },
  checkInScore: {
    fontSize: 14,
    color: colors.teal,
  },
  checkInAppreciation: {
    fontSize: 14,
    fontStyle: 'italic',
    color: colors.gray,
    marginTop: spacing.xs,
  },
  milestone: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.sm,
  },
  milestoneIcon: {
    fontSize: 24,
    marginRight: spacing.md,
    width: 32,
    textAlign: 'center',
  },
  milestoneText: {
    fontSize: 15,
    color: colors.black,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.xl,
  },
  emptyIcon: {
    fontSize: 64,
    marginBottom: spacing.md,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: colors.primary,
    marginBottom: spacing.sm,
  },
  emptyText: {
    fontSize: 16,
    color: colors.gray,
    textAlign: 'center',
  },
});
