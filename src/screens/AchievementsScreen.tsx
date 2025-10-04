import React from 'react';
import { View, Text, Button, ScrollView, StyleSheet, ProgressBarAndroid, Platform } from 'react-native';
import { Achievement, StreakData } from '../App';
import {
  ArrowLeft,
  Award,
  Trophy,
  Star,
  Flame,
  Users,
  Zap,
  Target,
  Calendar,
  Gift,
  CheckCircle,
  Lock
} from 'lucide-react-native';

interface AchievementsScreenProps {
  achievements: Achievement[];
  streakData: StreakData;
  onBack: () => void;
}

const achievementCategories = [
  { id: 'streaks', name: 'Streak Master', icon: Flame },
  { id: 'referrals', name: 'Social Star', icon: Users },
  { id: 'points', name: 'Point Collector', icon: Star },
  { id: 'social', name: 'Community', icon: Gift }
];

const milestones = [
  { points: 100, title: 'Getting Started', icon: '🎯', unlocked: true },
  { points: 500, title: 'Point Hunter', icon: '🏹', unlocked: true },
  { points: 1000, title: 'Luxe Member', icon: '👑', unlocked: false },
  { points: 2500, title: 'Elite Collector', icon: '💎', unlocked: false },
  { points: 5000, title: 'Legend', icon: '🏆', unlocked: false }
];

export function AchievementsScreen({ achievements, streakData, onBack }: AchievementsScreenProps) {
  const totalAchievements = achievements.length;
  const unlockedAchievements = achievements.filter(a => a.unlocked).length;
  const completionRate = Math.round((unlockedAchievements / totalAchievements) * 100);

  const getAchievementsByCategory = (category: string) => {
    return achievements.filter(a => a.category === category);
  };

  return (
    <ScrollView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Button title="Back" onPress={onBack} />
        <View style={styles.headerTitle}>
          <Award color="white" size={24} />
          <Text style={styles.headerText}>Achievements</Text>
        </View>
      </View>

      {/* Progress Overview */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Progress</Text>
        <Text style={styles.cardSubtitle}>
          {unlockedAchievements} of {totalAchievements} unlocked
        </Text>
        <Text style={styles.cardProgressText}>{completionRate}% Complete</Text>
        {Platform.OS === 'android' ? (
          <ProgressBarAndroid
            styleAttr="Horizontal"
            indeterminate={false}
            progress={completionRate / 100}
            color="#4f46e5"
          />
        ) : (
          <View style={[styles.progressBar, { width: `${completionRate}%` }]} />
        )}
      </View>

      {/* Milestones */}
      <Text style={styles.sectionTitle}>Point Milestones</Text>
      {milestones.map((m) => (
        <View
          key={m.points}
          style={[styles.milestone, m.unlocked ? styles.unlocked : styles.locked]}
        >
          <Text style={styles.milestoneIcon}>{m.icon}</Text>
          <View style={{ flex: 1 }}>
            <Text style={styles.milestoneTitle}>{m.title}</Text>
            <Text style={styles.milestoneDesc}>{m.points} total points</Text>
          </View>
          {m.unlocked ? (
            <CheckCircle color="green" size={20} />
          ) : (
            <Lock color="gray" size={20} />
          )}
        </View>
      ))}

      {/* Achievement Categories */}
      {achievementCategories.map((category) => {
        const Icon = category.icon;
        const categoryAchievements = getAchievementsByCategory(category.id);

        return (
          <View key={category.id} style={styles.card}>
            <View style={styles.categoryHeader}>
              <Icon color="#4f46e5" size={20} />
              <Text style={styles.cardTitle}>{category.name}</Text>
            </View>
            {categoryAchievements.map((a) => (
              <View
                key={a.id}
                style={[styles.achievement, a.unlocked ? styles.unlocked : styles.locked]}
              >
                <Text style={styles.achievementIcon}>{a.icon}</Text>
                <View style={{ flex: 1 }}>
                  <Text style={styles.achievementTitle}>{a.title}</Text>
                  <Text style={styles.achievementDesc}>{a.description}</Text>
                  {a.unlocked && a.unlockedDate && (
                    <Text style={styles.unlockedDate}>
                      <Calendar size={12} /> {new Date(a.unlockedDate).toLocaleDateString()}
                    </Text>
                  )}
                </View>
                {!a.unlocked && <Lock color="gray" size={20} />}
              </View>
            ))}
          </View>
        );
      })}

      {/* Summary */}
      <View style={styles.card}>
        <Trophy color="#7c3aed" size={32} />
        <Text style={styles.cardTitle}>Keep Going!</Text>
        <Text style={styles.cardSubtitle}>
          {unlockedAchievements < totalAchievements
            ? `${totalAchievements - unlockedAchievements} more achievements to unlock!`
            : 'Congratulations! You’ve unlocked all achievements!'}
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff', padding: 16 },
  header: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#4f46e5', padding: 12 },
  headerTitle: { flexDirection: 'row', alignItems: 'center', marginLeft: 8 },
  headerText: { color: 'white', fontSize: 18, fontWeight: 'bold', marginLeft: 4 },
  card: { backgroundColor: '#f9f9f9', padding: 12, borderRadius: 8, marginVertical: 8 },
  cardTitle: { fontWeight: 'bold', fontSize: 16 },
  cardSubtitle: { fontSize: 12, color: '#666' },
  cardProgressText: { fontSize: 14, fontWeight: 'bold', marginVertical: 4 },
  progressBar: { height: 6, backgroundColor: '#4f46e5', borderRadius: 3 },
  sectionTitle: { fontSize: 18, fontWeight: 'bold', marginVertical: 12 },
  milestone: { flexDirection: 'row', alignItems: 'center', padding: 10, borderRadius: 6, marginBottom: 8 },
  unlocked: { backgroundColor: '#dcfce7' },
  locked: { backgroundColor: '#f3f4f6' },
  milestoneIcon: { fontSize: 20, marginRight: 8 },
  milestoneTitle: { fontWeight: 'bold' },
  milestoneDesc: { fontSize: 12, color: '#555' },
  categoryHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
  achievement: { flexDirection: 'row', alignItems: 'center', padding: 8, borderRadius: 6, marginBottom: 8 },
  achievementIcon: { fontSize: 22, marginRight: 8 },
  achievementTitle: { fontWeight: 'bold' },
  achievementDesc: { fontSize: 12, color: '#555' },
  unlockedDate: { fontSize: 10, color: 'green' }
});
