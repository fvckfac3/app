import { useState, useEffect } from 'react';
import { View, StyleSheet, Text, FlatList, TouchableOpacity, ScrollView } from 'react-native';
import { Card, Chip, Button, Portal, Modal, Divider } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { supabase } from '../../services/supabase';
import { colors, spacing } from '../../constants/theme';

export default function ActivitiesScreen() {
  const [loading, setLoading] = useState(true);
  const [activities, setActivities] = useState([]);
  const [selectedActivity, setSelectedActivity] = useState(null);
  const [selectedCategory, setSelectedCategory] = useState('all');

  const categories = ['all', 'connection', 'communication', 'reflection', 'values'];

  useEffect(() => {
    fetchActivities();
  }, []);

  async function fetchActivities() {
    try {
      const { data, error } = await supabase
        .from('activities')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setActivities(data || []);
    } catch (error) {
      console.error('Error fetching activities:', error);
    } finally {
      setLoading(false);
    }
  }

  const filteredActivities = selectedCategory === 'all'
    ? activities
    : activities.filter(a => a.category === selectedCategory);

  function getIconForType(type) {
    const icons = {
      conversation_starter: '💬',
      journal: '📔',
      challenge: '🎯',
      learning_module: '📚',
      scenario: '🎭',
    };
    return icons[type] || '📝';
  }

  const renderActivityCard = ({ item }) => (
    <TouchableOpacity onPress={() => setSelectedActivity(item)} data-testid={`activity-${item.id}`}>
      <Card style={styles.activityCard}>
        <Card.Content>
          <View style={styles.cardHeader}>
            <Text style={styles.icon}>{getIconForType(item.type)}</Text>
            <View style={styles.headerText}>
              <Text style={styles.activityTitle}>{item.title}</Text>
              <Chip mode="outlined" style={styles.typeChip} textStyle={styles.chipText}>
                {item.type.replace('_', ' ')}
              </Chip>
            </View>
          </View>
          <Text style={styles.description}>{item.description}</Text>
          <View style={styles.metaInfo}>
            <Text style={styles.metaText}>⏱ {item.estimated_time}</Text>
            <Text style={styles.metaText}>• {item.difficulty}</Text>
          </View>
        </Card.Content>
      </Card>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Activity Library</Text>
        <Text style={styles.headerSubtitle}>
          Strengthen your bond through meaningful activities
        </Text>
      </View>

      {/* Category Filter */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.categoryScroll}>
        {categories.map(cat => (
          <Chip
            key={cat}
            selected={selectedCategory === cat}
            onPress={() => setSelectedCategory(cat)}
            style={[
              styles.categoryChip,
              selectedCategory === cat && styles.selectedChip,
            ]}
            textStyle={styles.categoryChipText}
          >
            {cat.charAt(0).toUpperCase() + cat.slice(1)}
          </Chip>
        ))}
      </ScrollView>

      {/* Activities List */}
      <FlatList
        data={filteredActivities}
        renderItem={renderActivityCard}
        keyExtractor={item => item.id}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>No activities found</Text>
          </View>
        }
      />

      {/* Activity Detail Modal */}
      {selectedActivity && (
        <Portal>
          <Modal
            visible={!!selectedActivity}
            onDismiss={() => setSelectedActivity(null)}
            contentContainerStyle={styles.modalContent}
          >
            <Card style={styles.modalCard}>
              <Card.Content>
                <Text style={styles.modalIcon}>{getIconForType(selectedActivity.type)}</Text>
                <Text style={styles.modalTitle}>{selectedActivity.title}</Text>
                <Text style={styles.modalDescription}>{selectedActivity.description}</Text>
                
                <Divider style={styles.divider} />
                
                {selectedActivity.content && (
                  <View style={styles.contentSection}>
                    {selectedActivity.content.prompt && (
                      <Text style={styles.contentText}>{selectedActivity.content.prompt}</Text>
                    )}
                    {selectedActivity.content.instructions && (
                      <Text style={styles.contentText}>{selectedActivity.content.instructions}</Text>
                    )}
                  </View>
                )}
                
                <Button
                  mode="contained"
                  onPress={() => {
                    setSelectedActivity(null);
                    router.push({
                      pathname: '/activity-complete/[id]',
                      params: {
                        id: selectedActivity.id,
                        title: selectedActivity.title,
                        type: selectedActivity.type,
                        content: JSON.stringify(selectedActivity.content),
                      }
                    });
                  }}
                  style={styles.startButton}
                  data-testid="start-activity-btn"
                >
                  Start Activity
                </Button>
                <Button
                  mode="text"
                  onPress={() => setSelectedActivity(null)}
                  style={styles.closeButton}
                >
                  Close
                </Button>
              </Card.Content>
            </Card>
          </Modal>
        </Portal>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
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
  categoryScroll: {
    maxHeight: 60,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  categoryChip: {
    marginRight: spacing.sm,
    backgroundColor: colors.white,
  },
  selectedChip: {
    backgroundColor: colors.accent,
  },
  categoryChipText: {
    fontSize: 14,
  },
  listContent: {
    padding: spacing.md,
  },
  activityCard: {
    marginBottom: spacing.md,
    borderRadius: 16,
    elevation: 2,
  },
  cardHeader: {
    flexDirection: 'row',
    marginBottom: spacing.md,
  },
  icon: {
    fontSize: 40,
    marginRight: spacing.md,
  },
  headerText: {
    flex: 1,
  },
  activityTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: colors.primary,
    marginBottom: spacing.xs,
  },
  typeChip: {
    alignSelf: 'flex-start',
    height: 24,
  },
  chipText: {
    fontSize: 11,
    textTransform: 'capitalize',
  },
  description: {
    fontSize: 14,
    color: colors.gray,
    marginBottom: spacing.md,
    lineHeight: 20,
  },
  metaInfo: {
    flexDirection: 'row',
  },
  metaText: {
    fontSize: 12,
    color: colors.gray,
    marginRight: spacing.sm,
    textTransform: 'capitalize',
  },
  emptyContainer: {
    padding: spacing.xl,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 16,
    color: colors.gray,
  },
  modalContent: {
    padding: spacing.lg,
  },
  modalCard: {
    maxHeight: '80%',
    borderRadius: 16,
  },
  modalIcon: {
    fontSize: 64,
    textAlign: 'center',
    marginBottom: spacing.md,
  },
  modalTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: colors.primary,
    textAlign: 'center',
    marginBottom: spacing.sm,
  },
  modalDescription: {
    fontSize: 16,
    color: colors.gray,
    textAlign: 'center',
    marginBottom: spacing.lg,
    lineHeight: 22,
  },
  divider: {
    marginVertical: spacing.lg,
  },
  contentSection: {
    marginBottom: spacing.lg,
  },
  contentText: {
    fontSize: 15,
    color: colors.black,
    lineHeight: 24,
    marginBottom: spacing.md,
  },
  startButton: {
    backgroundColor: colors.accent,
    borderRadius: 8,
    marginBottom: spacing.sm,
  },
  closeButton: {
    marginTop: spacing.xs,
  },
});