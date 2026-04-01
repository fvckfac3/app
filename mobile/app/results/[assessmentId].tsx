import { useState, useEffect } from 'react';
import { View, StyleSheet, Text, ScrollView, Dimensions } from 'react-native';
import { Card, Button, Divider, ActivityIndicator } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { supabase } from '../../services/supabase';
import { colors, spacing } from '../../constants/theme';
import { allAssessments } from '../../utils/allAssessments';

const { width } = Dimensions.get('window');

export default function ResultsScreen() {
  const { assessmentId, coupleResultId } = useLocalSearchParams();
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [assessment, setAssessment] = useState(null);
  const [coupleResult, setCoupleResult] = useState(null);
  const [user1Data, setUser1Data] = useState(null);
  const [user2Data, setUser2Data] = useState(null);
  const [generatingInsights, setGeneratingInsights] = useState(false);

  useEffect(() => {
    loadResults();
  }, [assessmentId, coupleResultId]);

  async function loadResults() {
    try {
      // Find assessment
      const foundAssessment = allAssessments.find(a => a.id === assessmentId);
      setAssessment(foundAssessment);

      // Get couple result
      const { data: resultData, error: resultError } = await supabase
        .from('couple_results')
        .select('*')
        .eq('id', coupleResultId)
        .single();

      if (resultError) throw resultError;
      setCoupleResult(resultData);

      // Get both sessions
      const { data: session1 } = await supabase
        .from('assessment_sessions')
        .select('*, users!assessment_sessions_user_id_fkey(name)')
        .eq('id', resultData.user1_session_id)
        .single();

      const { data: session2 } = await supabase
        .from('assessment_sessions')
        .select('*, users!assessment_sessions_user_id_fkey(name)')
        .eq('id', resultData.user2_session_id)
        .single();

      setUser1Data(session1);
      setUser2Data(session2);

      // Generate AI insights if not already generated
      if (!resultData.ai_narrative) {
        await generateAIInsights(resultData.id, session1, session2);
      }
    } catch (error) {
      console.error('Error loading results:', error);
    } finally {
      setLoading(false);
    }
  }

  async function generateAIInsights(resultId, session1, session2) {
    setGeneratingInsights(true);
    try {
      // Call backend to generate AI insights
      const backendUrl = process.env.EXPO_PUBLIC_BACKEND_URL;
      
      if (!backendUrl) {
        console.error('Backend URL not configured');
        Alert.alert('Configuration Error', 'AI insights service is not configured. Please contact support.');
        return;
      }

      const response = await fetch(`${backendUrl}/api/generate-insights`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          assessment_name: assessment.name,
          framework: assessment.framework,
          user1_scores: session1.scores || {},
          user2_scores: session2.scores || {},
          user1_name: session1.users?.name || 'Partner 1',
          user2_name: session2.users?.name || 'Partner 2',
        }),
      });

      if (!response.ok) {
        throw new Error(`Backend returned ${response.status}`);
      }

      const insights = await response.json();

      // Update couple result with AI insights
      await supabase
        .from('couple_results')
        .update({
          ai_narrative: insights.narrative,
          ai_growth_recommendations: insights.growth_recommendations,
          ai_strength_affirmation: insights.strength_affirmation,
          ai_communication_scripts: insights.communication_scripts,
          framework_tags: insights.framework_tags,
        })
        .eq('id', resultId);

      // Reload results
      await loadResults();
    } catch (error) {
      console.error('Error generating insights:', error);
    } finally {
      setGeneratingInsights(false);
    }
  }

  function renderScoreComparison() {
    if (!user1Data?.scores || !user2Data?.scores) return null;

    const scores1 = user1Data.scores;
    const scores2 = user2Data.scores;

    // For love languages
    if (assessmentId === 'love-languages') {
      const categories = ['words', 'time', 'gifts', 'acts', 'touch'];
      return (
        <View style={styles.comparisonContainer}>
          {categories.map(cat => (
            <View key={cat} style={styles.categoryRow}>
              <Text style={styles.categoryLabel}>{cat.charAt(0).toUpperCase() + cat.slice(1)}</Text>
              <View style={styles.barsContainer}>
                <View style={styles.barRow}>
                  <Text style={styles.barLabel}>{user1Data.users?.name}</Text>
                  <View style={[styles.bar, styles.bar1, { width: `${(scores1[cat] || 0) * 10}%` }]}>
                    <Text style={styles.barText}>{scores1[cat] || 0}</Text>
                  </View>
                </View>
                <View style={styles.barRow}>
                  <Text style={styles.barLabel}>{user2Data.users?.name}</Text>
                  <View style={[styles.bar, styles.bar2, { width: `${(scores2[cat] || 0) * 10}%` }]}>
                    <Text style={styles.barText}>{scores2[cat] || 0}</Text>
                  </View>
                </View>
              </View>
            </View>
          ))}
        </View>
      );
    }

    // For likert scale assessments
    if (scores1.averageScore !== undefined) {
      return (
        <View style={styles.comparisonContainer}>
          <View style={styles.scoreCard}>
            <Text style={styles.scoreName}>{user1Data.users?.name}</Text>
            <Text style={styles.scoreValue}>{scores1.averageScore?.toFixed(1)}/5</Text>
          </View>
          <View style={styles.scoreCard}>
            <Text style={styles.scoreName}>{user2Data.users?.name}</Text>
            <Text style={styles.scoreValue}>{scores2.averageScore?.toFixed(1)}/5</Text>
          </View>
        </View>
      );
    }

    return null;
  }

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={colors.accent} />
        <Text style={styles.loadingText}>Loading results...</Text>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      <ScrollView style={styles.scrollView}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.headerIcon}>{assessment?.icon}</Text>
          <Text style={styles.headerTitle}>{assessment?.name} Results</Text>
          <Text style={styles.headerSubtitle}>{assessment?.framework}</Text>
        </View>

        {/* Compatibility Score */}
        {coupleResult?.compatibility_score && (
          <Card style={styles.card}>
            <Card.Content>
              <Text style={styles.compatibilityLabel}>Compatibility Score</Text>
              <Text style={styles.compatibilityScore}>
                {coupleResult.compatibility_score}%
              </Text>
            </Card.Content>
          </Card>
        )}

        {/* Score Comparison */}
        <Card style={styles.card}>
          <Card.Content>
            <Text style={styles.cardTitle}>Your Responses</Text>
            {renderScoreComparison()}
          </Card.Content>
        </Card>

        {/* AI Insights */}
        {generatingInsights ? (
          <Card style={styles.card}>
            <Card.Content>
              <ActivityIndicator size="small" color={colors.accent} />
              <Text style={styles.generatingText}>Generating AI insights...</Text>
            </Card.Content>
          </Card>
        ) : coupleResult?.ai_narrative ? (
          <>
            {/* Narrative */}
            <Card style={styles.card}>
              <Card.Content>
                <Text style={styles.cardTitle}>✨ Insights</Text>
                <Text style={styles.narrative}>{coupleResult.ai_narrative}</Text>
              </Card.Content>
            </Card>

            {/* Strength Affirmation */}
            {coupleResult.ai_strength_affirmation && (
              <Card style={[styles.card, styles.strengthCard]}>
                <Card.Content>
                  <Text style={styles.strengthIcon}>💪</Text>
                  <Text style={styles.strengthText}>{coupleResult.ai_strength_affirmation}</Text>
                </Card.Content>
              </Card>
            )}

            {/* Growth Recommendations */}
            {coupleResult.ai_growth_recommendations?.length > 0 && (
              <Card style={styles.card}>
                <Card.Content>
                  <Text style={styles.cardTitle}>🌱 Growth Recommendations</Text>
                  {coupleResult.ai_growth_recommendations.map((rec, index) => (
                    <View key={index} style={styles.recommendation}>
                      <Text style={styles.recommendationNumber}>{index + 1}</Text>
                      <Text style={styles.recommendationText}>{rec}</Text>
                    </View>
                  ))}
                </Card.Content>
              </Card>
            )}

            {/* Communication Scripts */}
            {coupleResult.ai_communication_scripts && (
              <Card style={styles.card}>
                <Card.Content>
                  <Text style={styles.cardTitle}>💬 Conversation Starters</Text>
                  {coupleResult.ai_communication_scripts.divergence_conversation && (
                    <View style={styles.script}>
                      <Text style={styles.scriptLabel}>For differences:</Text>
                      <Text style={styles.scriptText}>
                        "{coupleResult.ai_communication_scripts.divergence_conversation}"
                      </Text>
                    </View>
                  )}
                  {coupleResult.ai_communication_scripts.appreciation_expression && (
                    <View style={styles.script}>
                      <Text style={styles.scriptLabel}>For appreciation:</Text>
                      <Text style={styles.scriptText}>
                        "{coupleResult.ai_communication_scripts.appreciation_expression}"
                      </Text>
                    </View>
                  )}
                </Card.Content>
              </Card>
            )}
          </>
        ) : null}

        {/* Actions */}
        <View style={styles.actions}>
          <Button
            mode="outlined"
            onPress={() => router.back()}
            style={styles.actionButton}
          >
            Back to Assessments
          </Button>
        </View>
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
  loadingText: {
    marginTop: spacing.md,
    fontSize: 16,
    color: colors.gray,
  },
  scrollView: {
    flex: 1,
  },
  header: {
    padding: spacing.lg,
    backgroundColor: colors.blush,
    alignItems: 'center',
  },
  headerIcon: {
    fontSize: 64,
    marginBottom: spacing.sm,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: colors.primary,
    marginBottom: spacing.xs,
    textAlign: 'center',
  },
  headerSubtitle: {
    fontSize: 14,
    color: colors.teal,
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
  compatibilityLabel: {
    fontSize: 14,
    color: colors.gray,
    textAlign: 'center',
    marginBottom: spacing.sm,
  },
  compatibilityScore: {
    fontSize: 48,
    fontWeight: 'bold',
    color: colors.teal,
    textAlign: 'center',
  },
  comparisonContainer: {
    marginTop: spacing.sm,
  },
  categoryRow: {
    marginBottom: spacing.lg,
  },
  categoryLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.primary,
    marginBottom: spacing.sm,
  },
  barsContainer: {
    gap: spacing.sm,
  },
  barRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  barLabel: {
    width: 80,
    fontSize: 12,
    color: colors.gray,
  },
  bar: {
    height: 30,
    borderRadius: 4,
    justifyContent: 'center',
    paddingHorizontal: spacing.sm,
    minWidth: 40,
  },
  bar1: {
    backgroundColor: colors.accent,
  },
  bar2: {
    backgroundColor: colors.teal,
  },
  barText: {
    fontSize: 12,
    fontWeight: 'bold',
    color: colors.white,
  },
  scoreCard: {
    backgroundColor: colors.blush,
    padding: spacing.lg,
    borderRadius: 12,
    marginBottom: spacing.md,
    alignItems: 'center',
  },
  scoreName: {
    fontSize: 14,
    color: colors.gray,
    marginBottom: spacing.xs,
  },
  scoreValue: {
    fontSize: 32,
    fontWeight: 'bold',
    color: colors.primary,
  },
  generatingText: {
    marginTop: spacing.sm,
    textAlign: 'center',
    color: colors.gray,
  },
  narrative: {
    fontSize: 15,
    lineHeight: 24,
    color: colors.black,
  },
  strengthCard: {
    backgroundColor: colors.blush,
  },
  strengthIcon: {
    fontSize: 32,
    textAlign: 'center',
    marginBottom: spacing.sm,
  },
  strengthText: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.primary,
    textAlign: 'center',
    lineHeight: 24,
  },
  recommendation: {
    flexDirection: 'row',
    marginBottom: spacing.md,
    alignItems: 'flex-start',
  },
  recommendationNumber: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.teal,
    color: colors.white,
    textAlign: 'center',
    lineHeight: 28,
    fontWeight: 'bold',
    marginRight: spacing.md,
  },
  recommendationText: {
    flex: 1,
    fontSize: 15,
    lineHeight: 22,
    color: colors.black,
  },
  script: {
    marginBottom: spacing.md,
  },
  scriptLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.gray,
    marginBottom: spacing.xs,
  },
  scriptText: {
    fontSize: 15,
    fontStyle: 'italic',
    color: colors.primary,
    lineHeight: 22,
  },
  actions: {
    padding: spacing.lg,
  },
  actionButton: {
    borderColor: colors.primary,
    borderRadius: 8,
  },
});
