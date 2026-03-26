import { useState, useEffect } from 'react';
import { View, StyleSheet, Text, ScrollView, Alert } from 'react-native';
import { Button, RadioButton, Card, ProgressBar } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { supabase } from '../../services/supabase';
import { colors, spacing } from '../../constants/theme';
import {
  allAssessments,
  assessmentQuestionBanks,
  generateGenericQuestions,
} from '../../utils/allAssessments';

export default function AssessmentTakeScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [assessment, setAssessment] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState({});
  const [userId, setUserId] = useState(null);
  const [sessionId, setSessionId] = useState(null);

  useEffect(() => {
    loadAssessment();
  }, [id]);

  async function loadAssessment() {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      setUserId(user.id);

      // Find assessment
      const foundAssessment = allAssessments.find((a) => a.id === id);
      setAssessment(foundAssessment);

      // Load questions based on assessment - use specific bank or generate generic
      let assessmentQuestions = assessmentQuestionBanks[id] || generateGenericQuestions(foundAssessment?.questionsCount || 15);
      setQuestions(assessmentQuestions);

      // Create or load session
      const { data: existingSession } = await supabase
        .from('assessment_sessions')
        .select('*')
        .eq('user_id', user.id)
        .eq('assessment_id', id)
        .eq('completed', false)
        .single();

      if (existingSession) {
        setSessionId(existingSession.id);
        setAnswers(existingSession.answers || {});
      } else {
        // Create new session
        const { data: newSession } = await supabase
          .from('assessment_sessions')
          .insert([{
            user_id: user.id,
            assessment_id: id,
            answers: {},
            completed: false,
          }])
          .select()
          .single();
        setSessionId(newSession.id);
      }
    } catch (error) {
      console.error('Error loading assessment:', error);
      Alert.alert('Error', 'Failed to load assessment');
    } finally {
      setLoading(false);
    }
  }

  async function saveAnswer(questionId, answer) {
    const newAnswers = { ...answers, [questionId]: answer };
    setAnswers(newAnswers);

    // Auto-save to database
    if (sessionId) {
      await supabase
        .from('assessment_sessions')
        .update({ answers: newAnswers })
        .eq('id', sessionId);
    }
  }

  function handleNext() {
    if (currentQuestionIndex < questions.length - 1) {
      setCurrentQuestionIndex(currentQuestionIndex + 1);
    }
  }

  function handlePrevious() {
    if (currentQuestionIndex > 0) {
      setCurrentQuestionIndex(currentQuestionIndex - 1);
    }
  }

  async function handleSubmit() {
    // Check if all questions answered
    const unanswered = questions.filter((q) => !answers[q.id]);
    if (unanswered.length > 0) {
      Alert.alert(
        'Incomplete',
        `Please answer all questions. ${unanswered.length} remaining.`
      );
      return;
    }

    Alert.alert(
      'Submit Assessment',
      'Once submitted, you cannot change your answers. Your partner will be notified when both of you complete this assessment.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Submit',
          onPress: async () => {
            setSubmitting(true);
            try {
              // Calculate scores based on assessment type
              let scores = {};
              if (id === 'love-languages') {
                scores = calculateLoveLanguageScores();
              } else if (id === 'attachment-style') {
                scores = calculateAttachmentScores();
              } else if (id === 'communication-style') {
                scores = calculateCommunicationScores();
              }

              // Mark session as completed
              await supabase
                .from('assessment_sessions')
                .update({
                  completed: true,
                  submitted_at: new Date().toISOString(),
                  scores,
                })
                .eq('id', sessionId);

              // Check if partner has completed
              const { data: { user } } = await supabase.auth.getUser();
              const { data: coupleUnit } = await supabase
                .from('couple_units')
                .select('*')
                .or(`user1_id.eq.${user.id},user2_id.eq.${user.id}`)
                .eq('status', 'active')
                .single();

              if (coupleUnit) {
                const partnerId = coupleUnit.user1_id === user.id
                  ? coupleUnit.user2_id
                  : coupleUnit.user1_id;

                const { data: partnerSession } = await supabase
                  .from('assessment_sessions')
                  .select('*')
                  .eq('user_id', partnerId)
                  .eq('assessment_id', id)
                  .eq('completed', true)
                  .single();

                if (partnerSession) {
                  // Both completed - create couple result
                  const coupleResult = await createCoupleResult(coupleUnit.id, sessionId, partnerSession.id);
                  Alert.alert(
                    'Success! 🎉',
                    'Both you and your partner have completed this assessment. View your results now!',
                    [{ 
                      text: 'View Results', 
                      onPress: () => router.push({
                        pathname: '/results/[assessmentId]',
                        params: { 
                          assessmentId: id,
                          coupleResultId: coupleResult.id 
                        }
                      })
                    }]
                  );
                } else {
                  Alert.alert(
                    'Submitted! ✅',
                    'Your answers are saved. You'll see results once your partner completes the assessment.',
                    [{ text: 'OK', onPress: () => router.back() }]
                  );
                }
              }
            } catch (error) {
              console.error('Error submitting:', error);
              Alert.alert('Error', 'Failed to submit assessment');
            } finally {
              setSubmitting(false);
            }
          },
        },
      ]
    );
  }

  function calculateLoveLanguageScores() {
    const counts = { words: 0, time: 0, gifts: 0, acts: 0, touch: 0 };
    Object.values(answers).forEach((answer) => {
      if (answer.category) {
        counts[answer.category] = (counts[answer.category] || 0) + 1;
      }
    });
    return counts;
  }

  function calculateAttachmentScores() {
    // Simplified scoring - in production, use validated scoring algorithm
    const values = Object.values(answers).map(Number);
    const avg = values.reduce((a, b) => a + b, 0) / values.length;
    return { averageScore: avg, type: avg > 3.5 ? 'secure' : 'insecure' };
  }

  function calculateCommunicationScores() {
    const values = Object.values(answers).map(Number);
    const avg = values.reduce((a, b) => a + b, 0) / values.length;
    return { averageScore: avg, level: avg > 4 ? 'excellent' : avg > 3 ? 'good' : 'needs improvement' };
  }

  async function createCoupleResult(coupleUnitId, session1Id, session2Id) {
    // Create couple result record
    const { data, error } = await supabase
      .from('couple_results')
      .insert([{
        couple_unit_id: coupleUnitId,
        assessment_id: id,
        user1_session_id: session1Id,
        user2_session_id: session2Id,
        compatibility_score: 75, // Simplified - calculate properly
        combined_scores: {},
      }])
      .select()
      .single();
    
    if (error) throw error;
    return data;
  }

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <Text>Loading assessment...</Text>
      </View>
    );
  }

  const currentQuestion = questions[currentQuestionIndex];
  const progress = (currentQuestionIndex + 1) / questions.length;
  const currentAnswer = answers[currentQuestion?.id];

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      <View style={styles.header}>
        <Text style={styles.assessmentTitle}>{assessment?.name}</Text>
        <Text style={styles.questionCounter}>
          Question {currentQuestionIndex + 1} of {questions.length}
        </Text>
        <ProgressBar progress={progress} color={colors.teal} style={styles.progressBar} />
      </View>

      <ScrollView style={styles.content} contentContainerStyle={styles.contentContainer}>
        <Card style={styles.questionCard}>
          <Card.Content>
            <Text style={styles.questionText}>{currentQuestion?.text}</Text>

            {currentQuestion?.type === 'likert' && (
              <View style={styles.likertContainer}>
                <RadioButton.Group
                  onValueChange={(value) => saveAnswer(currentQuestion.id, value)}
                  value={currentAnswer || ''}
                >
                  {[1, 2, 3, 4, 5].map((value) => (
                    <View key={value} style={styles.radioItem}>
                      <RadioButton value={String(value)} color={colors.accent} />
                      <Text style={styles.radioLabel}>
                        {value === 1 && 'Strongly Disagree'}
                        {value === 2 && 'Disagree'}
                        {value === 3 && 'Neutral'}
                        {value === 4 && 'Agree'}
                        {value === 5 && 'Strongly Agree'}
                      </Text>
                    </View>
                  ))}
                </RadioButton.Group>
              </View>
            )}

            {currentQuestion?.type === 'choice' && (
              <View style={styles.choiceContainer}>
                <RadioButton.Group
                  onValueChange={(value) => {
                    const selectedOption = currentQuestion.options[parseInt(value)];
                    saveAnswer(currentQuestion.id, selectedOption);
                  }}
                  value={currentAnswer ? String(currentQuestion.options.indexOf(currentAnswer)) : ''}
                >
                  {currentQuestion.options?.map((option, index) => (
                    <View key={index} style={styles.choiceItem}>
                      <RadioButton value={String(index)} color={colors.accent} />
                      <Text style={styles.choiceText}>{option.text}</Text>
                    </View>
                  ))}
                </RadioButton.Group>
              </View>
            )}
          </Card.Content>
        </Card>
      </ScrollView>

      <View style={styles.footer}>
        <Button
          mode="outlined"
          onPress={handlePrevious}
          disabled={currentQuestionIndex === 0}
          style={styles.navButton}
        >
          Previous
        </Button>

        {currentQuestionIndex === questions.length - 1 ? (
          <Button
            mode="contained"
            onPress={handleSubmit}
            loading={submitting}
            disabled={submitting || !currentAnswer}
            style={[styles.navButton, styles.submitButton]}
            data-testid="submit-assessment-btn"
          >
            Submit
          </Button>
        ) : (
          <Button
            mode="contained"
            onPress={handleNext}
            disabled={!currentAnswer}
            style={[styles.navButton, styles.nextButton]}
          >
            Next
          </Button>
        )}
      </View>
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
  header: {
    padding: spacing.lg,
    backgroundColor: colors.white,
    borderBottomWidth: 1,
    borderBottomColor: colors.lightGray,
  },
  assessmentTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: colors.primary,
    marginBottom: spacing.xs,
  },
  questionCounter: {
    fontSize: 14,
    color: colors.gray,
    marginBottom: spacing.sm,
  },
  progressBar: {
    height: 8,
    borderRadius: 4,
  },
  content: {
    flex: 1,
  },
  contentContainer: {
    padding: spacing.lg,
  },
  questionCard: {
    borderRadius: 16,
    elevation: 2,
  },
  questionText: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.primary,
    marginBottom: spacing.lg,
    lineHeight: 26,
  },
  likertContainer: {
    marginTop: spacing.md,
  },
  radioItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.sm,
  },
  radioLabel: {
    fontSize: 16,
    color: colors.gray,
    marginLeft: spacing.sm,
  },
  choiceContainer: {
    marginTop: spacing.md,
  },
  choiceItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.lightGray,
  },
  choiceText: {
    flex: 1,
    fontSize: 16,
    color: colors.black,
    marginLeft: spacing.sm,
    lineHeight: 22,
  },
  footer: {
    flexDirection: 'row',
    padding: spacing.lg,
    backgroundColor: colors.white,
    borderTopWidth: 1,
    borderTopColor: colors.lightGray,
    gap: spacing.md,
  },
  navButton: {
    flex: 1,
    borderRadius: 8,
  },
  submitButton: {
    backgroundColor: colors.teal,
  },
  nextButton: {
    backgroundColor: colors.accent,
  },
});
