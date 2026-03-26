import { useState, useEffect } from 'react';
import { View, StyleSheet, Text, ScrollView, Alert, TouchableOpacity } from 'react-native';
import { Card, Button, TextInput, Divider } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { supabase } from '../../services/supabase';
import { colors, spacing } from '../../constants/theme';
import { formatPairCode, cleanPairCode } from '../../utils/pairCode';

export default function PartnerScreen() {
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState(null);
  const [coupleUnit, setCoupleUnit] = useState(null);
  const [partner, setPartner] = useState(null);
  const [pairCodeInput, setPairCodeInput] = useState('');
  const [connecting, setConnecting] = useState(false);

  useEffect(() => {
    fetchPartnerData();
  }, []);

  async function fetchPartnerData() {
    try {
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
      }
    } catch (error) {
      console.error('Error fetching partner data:', error);
    } finally {
      setLoading(false);
    }
  }

  async function handleConnectPartner() {
    if (!pairCodeInput) {
      Alert.alert('Error', 'Please enter a pair code');
      return;
    }

    const cleanCode = cleanPairCode(pairCodeInput);
    if (cleanCode.length !== 6) {
      Alert.alert('Error', 'Pair code must be 6 characters');
      return;
    }

    if (cleanCode === user.pair_code) {
      Alert.alert('Error', 'You cannot connect with yourself!');
      return;
    }

    setConnecting(true);
    try {
      // Find partner by pair code
      const { data: partnerData, error: partnerError } = await supabase
        .from('users')
        .select('*')
        .eq('pair_code', cleanCode)
        .single();

      if (partnerError || !partnerData) {
        Alert.alert('Error', 'Partner not found. Please check the pair code.');
        return;
      }

      // Check if already in a couple
      const { data: existingCouple } = await supabase
        .from('couple_units')
        .select('*')
        .or(`user1_id.eq.${user.id},user2_id.eq.${user.id}`)
        .eq('status', 'active')
        .single();

      if (existingCouple) {
        Alert.alert('Error', 'You are already connected with a partner');
        return;
      }

      // Create couple unit
      const { data: newCouple, error: coupleError } = await supabase
        .from('couple_units')
        .insert([{
          user1_id: user.id,
          user2_id: partnerData.id,
          status: 'active',
        }])
        .select()
        .single();

      if (coupleError) throw coupleError;

      // Create initial streak
      await supabase
        .from('streaks')
        .insert([{
          couple_unit_id: newCouple.id,
          current_streak: 0,
          longest_streak: 0,
        }]);

      Alert.alert(
        'Success! 🎉',
        `You are now connected with ${partnerData.name}!`,
        [{ text: 'OK', onPress: () => fetchPartnerData() }]
      );
      setPairCodeInput('');
    } catch (error) {
      console.error('Error connecting:', error);
      Alert.alert('Error', 'Failed to connect with partner');
    } finally {
      setConnecting(false);
    }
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
      <ScrollView style={styles.scrollView}>
        {partner ? (
          // Connected State
          <View>
            <Card style={styles.card}>
              <Card.Content>
                <View style={styles.connectedHeader}>
                  <Text style={styles.heartIcon}>❤️</Text>
                  <Text style={styles.connectedTitle}>Connected</Text>
                </View>
                <Text style={styles.partnerName}>{partner.name}</Text>
                <Text style={styles.partnerEmail}>{partner.email}</Text>
                
                <Divider style={styles.divider} />
                
                <Text style={styles.relationshipInfo}>Relationship Details</Text>
                {coupleUnit?.relationship_stage && (
                  <Text style={styles.infoText}>Stage: {coupleUnit.relationship_stage}</Text>
                )}
                {coupleUnit?.relationship_duration && (
                  <Text style={styles.infoText}>
                    Duration: {Math.floor(coupleUnit.relationship_duration / 12)} years,{' '}
                    {coupleUnit.relationship_duration % 12} months
                  </Text>
                )}
              </Card.Content>
            </Card>

            <Card style={styles.card}>
              <Card.Content>
                <Text style={styles.cardTitle}>Shared Journey</Text>
                <Text style={styles.cardSubtitle}>
                  Your connection strengthens with every assessment and activity you complete together
                </Text>
              </Card.Content>
            </Card>
          </View>
        ) : (
          // Not Connected State
          <View>
            <Card style={styles.card}>
              <Card.Content>
                <Text style={styles.cardTitle}>Your Pair Code</Text>
                <Text style={styles.cardSubtitle}>
                  Share this code with your partner to connect
                </Text>
                <TouchableOpacity style={styles.pairCodeContainer}>
                  <Text style={styles.pairCode}>
                    {user ? formatPairCode(user.pair_code) : '---'}
                  </Text>
                </TouchableOpacity>
                <Text style={styles.hint}>
                  Tap to copy (feature coming soon)
                </Text>
              </Card.Content>
            </Card>

            <Card style={styles.card}>
              <Card.Content>
                <Text style={styles.cardTitle}>Connect with Partner</Text>
                <Text style={styles.cardSubtitle}>
                  Enter your partner's pair code to connect
                </Text>
                <TextInput
                  label="Partner's Pair Code"
                  value={pairCodeInput}
                  onChangeText={setPairCodeInput}
                  mode="outlined"
                  style={styles.input}
                  placeholder="ABC-DEF"
                  autoCapitalize="characters"
                  maxLength={7}
                  data-testid="pair-code-input"
                />
                <Button
                  mode="contained"
                  onPress={handleConnectPartner}
                  loading={connecting}
                  disabled={connecting}
                  style={styles.connectButton}
                  data-testid="connect-partner-btn"
                >
                  Connect
                </Button>
              </Card.Content>
            </Card>

            <Card style={styles.card}>
              <Card.Content>
                <Text style={styles.cardTitle}>How It Works</Text>
                <View style={styles.step}>
                  <Text style={styles.stepNumber}>1</Text>
                  <Text style={styles.stepText}>
                    Share your pair code with your partner
                  </Text>
                </View>
                <View style={styles.step}>
                  <Text style={styles.stepNumber}>2</Text>
                  <Text style={styles.stepText}>
                    They create an account and enter your code
                  </Text>
                </View>
                <View style={styles.step}>
                  <Text style={styles.stepNumber}>3</Text>
                  <Text style={styles.stepText}>
                    Start your journey together!
                  </Text>
                </View>
              </Card.Content>
            </Card>
          </View>
        )}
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
  card: {
    margin: spacing.md,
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
    lineHeight: 20,
  },
  pairCodeContainer: {
    backgroundColor: colors.blush,
    padding: spacing.xl,
    borderRadius: 12,
    alignItems: 'center',
    marginVertical: spacing.md,
  },
  pairCode: {
    fontSize: 36,
    fontWeight: 'bold',
    color: colors.primary,
    letterSpacing: 6,
  },
  hint: {
    fontSize: 12,
    color: colors.gray,
    textAlign: 'center',
  },
  input: {
    marginBottom: spacing.md,
    backgroundColor: colors.white,
  },
  connectButton: {
    backgroundColor: colors.accent,
    borderRadius: 8,
    paddingVertical: spacing.sm,
  },
  step: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  stepNumber: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.accent,
    color: colors.white,
    textAlign: 'center',
    lineHeight: 32,
    fontWeight: 'bold',
    marginRight: spacing.md,
  },
  stepText: {
    flex: 1,
    fontSize: 14,
    color: colors.gray,
    lineHeight: 20,
  },
  connectedHeader: {
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  heartIcon: {
    fontSize: 64,
    marginBottom: spacing.sm,
  },
  connectedTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: colors.teal,
  },
  partnerName: {
    fontSize: 28,
    fontWeight: 'bold',
    color: colors.primary,
    textAlign: 'center',
    marginBottom: spacing.xs,
  },
  partnerEmail: {
    fontSize: 14,
    color: colors.gray,
    textAlign: 'center',
    marginBottom: spacing.lg,
  },
  divider: {
    marginVertical: spacing.lg,
  },
  relationshipInfo: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.primary,
    marginBottom: spacing.sm,
  },
  infoText: {
    fontSize: 14,
    color: colors.gray,
    marginBottom: spacing.xs,
  },
});