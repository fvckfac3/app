import { useState, useEffect } from 'react';
import { View, StyleSheet, Text, ScrollView, FlatList, TouchableOpacity, Alert } from 'react-native';
import { Card, Chip, ProgressBar } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { supabase } from '../../services/supabase';
import { colors, spacing } from '../../constants/theme';
import { allAssessments } from '../../utils/allAssessments';
import FadeInView from '../../components/animated/FadeInView';
import ScaleButton from '../../components/animated/ScaleButton';
import { useSubscription } from '../../hooks/useSubscription';
import PaywallModal from '../../components/subscription/PaywallModal';

export default function AssessmentsScreen() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState(null);
  const [coupleUnit, setCoupleUnit] = useState(null);
  const [completedAssessments, setCompletedAssessments] = useState([]);
  const [assessmentResults, setAssessmentResults] = useState({});
  const [showPaywall, setShowPaywall] = useState(false);
  
  // Get subscription status
  const { canUseFeature, isPremium, packages } = useSubscription(user?.id);

  useEffect(() => {
    fetchAssessments();
  }, []);

  async function fetchAssessments() {
    try {
      const { data: { user: authUser } } = await supabase.auth.getUser();
      if (!authUser) return;
      
      setUser(authUser);

      // Get couple unit
      const { data: coupleData } = await supabase
        .from('couple_units')
        .select('*')
        .or(`user1_id.eq.${authUser.id},user2_id.eq.${authUser.id}`)
        .eq('status', 'active')
        .single();

      setCoupleUnit(coupleData);

      if (coupleData) {
        // Get completed couple results
        const { data: results } = await supabase
          .from('couple_results')
          .select('assessment_id, id')
          .eq('couple_unit_id', coupleData.id);

        setCompletedAssessments(results?.map(r => r.assessment_id) || []);
        
        // Create a map of assessment_id to result_id
        const resultsMap = {};
        results?.forEach(r => {
          resultsMap[r.assessment_id] = r.id;
        });
        setAssessmentResults(resultsMap);
      }
    } catch (error) {
      console.error('Error fetching assessments:', error);
    } finally {
      setLoading(false);
    }
  }

  function getAssessmentStatus(assessmentId) {
    return completedAssessments.includes(assessmentId) ? 'completed' : 'available';
  }

  function handleAssessmentPress(assessment) {
    if (!coupleUnit) {
      Alert.alert('Partner Required', 'Please connect with your partner first to take assessments!');
      return;
    }
    
    // Check if user can use assessment feature (free tier limit)
    if (!canUseFeature('assessment')) {
      setShowPaywall(true);
      return;
    }
    
    router.push(`/assessment/${assessment.id}`);
  }

  const renderAssessmentCard = ({ item: assessment, index }) => {
    const status = getAssessmentStatus(assessment.id);
    const isCompleted = status === 'completed';

    return (
      <FadeInView delay={index * 100}>
        <ScaleButton
          onPress={() => handleAssessmentPress(assessment)}
          testID={`assessment-${assessment.id}`}
        >
          <Card style={styles.assessmentCard}>
            <Card.Content>
              <View style={styles.cardHeader}>
                <Text style={styles.icon}>{assessment.icon}</Text>
                <View style={styles.headerText}>
                  <Text style={styles.assessmentTitle}>{assessment.name}</Text>
                  <Chip
                    mode="outlined"
                    style={[
                      styles.statusChip,
                      isCompleted && styles.completedChip,
                    ]}
                    textStyle={styles.chipText}
                  >
                    {isCompleted ? '✓ Completed' : 'Available'}
                  </Chip>
                </View>
              </View>

              <Text style={styles.framework}>{assessment.framework}</Text>
              <Text style={styles.description}>{assessment.description}</Text>

              <View style={styles.metaInfo}>
                <Text style={styles.metaText}>⏱ {assessment.estimatedTime}</Text>
                <Text style={styles.metaText}>• {assessment.questionsCount} questions</Text>
              </View>

              {isCompleted && (
                <TouchableOpacity
                  style={styles.viewResultsButton}
                  onPress={() => router.push({
                    pathname: '/results/[assessmentId]',
                    params: {
                      assessmentId: assessment.id,
                      coupleResultId: assessmentResults[assessment.id]
                    }
                  })}
                >
                  <Text style={styles.viewResultsText}>View Results →</Text>
                </TouchableOpacity>
              )}
            </Card.Content>
          </Card>
        </ScaleButton>
      </FadeInView>
    );
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <Text>Loading assessments...</Text>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      <LinearGradient
        colors={[colors.blush, colors.white]}
        style={styles.headerGradient}
      >
        <FadeInView style={styles.header}>
          <Text style={styles.headerTitle}>Relationship Assessments</Text>
          <Text style={styles.headerSubtitle}>
            Discover deeper insights about your relationship through science-backed assessments
          </Text>
          {!coupleUnit && (
            <View style={styles.warningBox}>
              <Text style={styles.warningText}>
                ⚠️ Connect with your partner to start assessments
              </Text>
            </View>
          )}
          {coupleUnit && (
            <ProgressBar
              progress={completedAssessments.length / allAssessments.length}
              color={colors.teal}
              style={styles.progressBar}
            />
          )}
        </FadeInView>
      </LinearGradient>

      <FlatList
        data={allAssessments}
        renderItem={renderAssessmentCard}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
      />
      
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
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerGradient: {
    paddingBottom: spacing.md,
  },
  header: {
    padding: spacing.lg,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: colors.primary,
    marginBottom: spacing.xs,
  },
  headerSubtitle: {
    fontSize: 14,
    color: colors.gray,
    marginBottom: spacing.md,
    lineHeight: 20,
  },
  warningBox: {
    backgroundColor: '#FEF3C7',
    padding: spacing.md,
    borderRadius: 12,
    marginTop: spacing.sm,
  },
  warningText: {
    color: '#92400E',
    fontSize: 14,
    fontWeight: '500',
  },
  progressBar: {
    height: 10,
    borderRadius: 5,
    marginTop: spacing.md,
  },
  listContent: {
    padding: spacing.md,
  },
  assessmentCard: {
    marginBottom: spacing.lg,
    borderRadius: 20,
    elevation: 3,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    backgroundColor: colors.white,
  },
  cardHeader: {
    flexDirection: 'row',
    marginBottom: spacing.md,
  },
  icon: {
    fontSize: 56,
    marginRight: spacing.md,
  },
  headerText: {
    flex: 1,
    justifyContent: 'space-between',
  },
  assessmentTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: colors.primary,
    marginBottom: spacing.xs,
  },
  statusChip: {
    alignSelf: 'flex-start',
    borderColor: colors.accent,
  },
  completedChip: {
    backgroundColor: colors.teal,
    borderColor: colors.teal,
  },
  chipText: {
    fontSize: 12,
    fontWeight: '600',
  },
  framework: {
    fontSize: 13,
    color: colors.teal,
    marginBottom: spacing.sm,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  description: {
    fontSize: 15,
    color: colors.gray,
    marginBottom: spacing.md,
    lineHeight: 22,
  },
  metaInfo: {
    flexDirection: 'row',
    marginTop: spacing.sm,
  },
  metaText: {
    fontSize: 13,
    color: colors.gray,
    marginRight: spacing.md,
  },
  viewResultsButton: {
    marginTop: spacing.md,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.lightGray,
  },
  viewResultsText: {
    color: colors.accent,
    fontWeight: '700',
    fontSize: 15,
  },
});