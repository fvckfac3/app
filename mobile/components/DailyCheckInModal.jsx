import { useState } from 'react';
import { View, StyleSheet, Text, Alert, Modal } from 'react-native';
import { Card, Button, TextInput, Portal } from 'react-native-paper';
import { Slider } from '@react-native-community/slider';
import { supabase } from '../services/supabase';
import { colors, spacing } from '../constants/theme';

export default function DailyCheckInModal({ visible, onDismiss, coupleUnitId }) {
  const [connectionScore, setConnectionScore] = useState(5);
  const [mood, setMood] = useState('');
  const [appreciation, setAppreciation] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit() {
    if (!mood.trim()) {
      Alert.alert('Required', 'Please enter your mood');
      return;
    }

    setSubmitting(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      
      await supabase
        .from('daily_checkins')
        .insert([{
          user_id: user.id,
          couple_unit_id: coupleUnitId,
          connection_score: connectionScore,
          mood: mood.trim(),
          appreciation: appreciation.trim() || null,
          date: new Date().toISOString().split('T')[0],
        }]);

      Alert.alert('Success! ✨', 'Daily check-in completed');
      resetForm();
      onDismiss();
    } catch (error) {
      console.error('Error submitting check-in:', error);
      Alert.alert('Error', 'Failed to submit check-in');
    } finally {
      setSubmitting(false);
    }
  }

  function resetForm() {
    setConnectionScore(5);
    setMood('');
    setAppreciation('');
  }

  return (
    <Portal>
      <Modal
        visible={visible}
        onDismiss={onDismiss}
        contentContainerStyle={styles.modalContent}
      >
        <Card style={styles.card}>
          <Card.Content>
            <Text style={styles.title}>Daily Check-In ❤️</Text>
            <Text style={styles.subtitle}>Take a moment to reflect on your day</Text>

            {/* Connection Score Slider */}
            <View style={styles.section}>
              <Text style={styles.label}>How connected do you feel today?</Text>
              <View style={styles.sliderContainer}>
                <Text style={styles.sliderValue}>{connectionScore}/10</Text>
                <Slider
                  style={styles.slider}
                  minimumValue={1}
                  maximumValue={10}
                  step={1}
                  value={connectionScore}
                  onValueChange={setConnectionScore}
                  minimumTrackTintColor={colors.accent}
                  maximumTrackTintColor={colors.lightGray}
                  thumbTintColor={colors.accent}
                />
                <View style={styles.sliderLabels}>
                  <Text style={styles.sliderLabelText}>Disconnected</Text>
                  <Text style={styles.sliderLabelText}>Very Connected</Text>
                </View>
              </View>
            </View>

            {/* Mood Input */}
            <View style={styles.section}>
              <Text style={styles.label}>How are you feeling? *</Text>
              <TextInput
                value={mood}
                onChangeText={setMood}
                placeholder="e.g., happy, stressed, grateful"
                mode="outlined"
                style={styles.input}
                data-testid="checkin-mood-input"
              />
            </View>

            {/* Appreciation (Optional) */}
            <View style={styles.section}>
              <Text style={styles.label}>Appreciation (optional)</Text>
              <TextInput
                value={appreciation}
                onChangeText={setAppreciation}
                placeholder="Something you appreciate about your partner today"
                mode="outlined"
                multiline
                numberOfLines={3}
                style={styles.input}
                data-testid="checkin-appreciation-input"
              />
            </View>

            {/* Buttons */}
            <View style={styles.buttons}>
              <Button
                mode="outlined"
                onPress={onDismiss}
                style={styles.button}
              >
                Cancel
              </Button>
              <Button
                mode="contained"
                onPress={handleSubmit}
                loading={submitting}
                disabled={submitting}
                style={[styles.button, styles.submitButton]}
                data-testid="checkin-submit-btn"
              >
                Submit
              </Button>
            </View>
          </Card.Content>
        </Card>
      </Modal>
    </Portal>
  );
}

const styles = StyleSheet.create({
  modalContent: {
    padding: spacing.lg,
  },
  card: {
    maxHeight: '90%',
    borderRadius: 16,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: colors.primary,
    marginBottom: spacing.xs,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 14,
    color: colors.gray,
    textAlign: 'center',
    marginBottom: spacing.xl,
  },
  section: {
    marginBottom: spacing.lg,
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.primary,
    marginBottom: spacing.sm,
  },
  sliderContainer: {
    marginTop: spacing.sm,
  },
  sliderValue: {
    fontSize: 32,
    fontWeight: 'bold',
    color: colors.accent,
    textAlign: 'center',
    marginBottom: spacing.sm,
  },
  slider: {
    width: '100%',
    height: 40,
  },
  sliderLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: spacing.xs,
  },
  sliderLabelText: {
    fontSize: 12,
    color: colors.gray,
  },
  input: {
    backgroundColor: colors.white,
  },
  buttons: {
    flexDirection: 'row',
    gap: spacing.md,
    marginTop: spacing.md,
  },
  button: {
    flex: 1,
    borderRadius: 8,
  },
  submitButton: {
    backgroundColor: colors.accent,
  },
});