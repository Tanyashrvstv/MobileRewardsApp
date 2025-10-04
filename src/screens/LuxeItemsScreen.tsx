import React from 'react';
import { View, Text, StyleSheet, ScrollView, Image, TouchableOpacity } from 'react-native';
import {
  Crown,
  Watch,
  Car,
  Gem,
  Star,
  Sparkles,
  CheckCircle
} from 'lucide-react-native';

interface LuxeItemsScreenProps {
  rewardPoints: number;
  onBack: () => void;
}

const luxeRewards = [
  {
    id: 1,
    name: "Luxury Swiss Watch",
    brand: "Premium Collection",
    points: 5000,
    icon: Watch,
    description: "Elegant timepiece with Swiss movement",
    image: "https://images.unsplash.com/photo-1670177257750-9b47927f68eb?w=1080",
    value: "₹25,000"
  },
  {
    id: 2,
    name: "5-Star Spa Weekend",
    brand: "Luxury Resorts",
    points: 3000,
    icon: Gem,
    description: "2-day luxury spa retreat at premium resort",
    image: "https://images.unsplash.com/photo-1722480417258-62f2fe681219?w=1080",
    value: "₹15,000"
  },
  {
    id: 3,
    name: "Premium Hotel Suite",
    brand: "5-Star Hotels",
    points: 2500,
    icon: Crown,
    description: "3 nights in luxury suite with all amenities",
    image: "https://images.unsplash.com/photo-1674043502516-19ba589d6cb4?w=1080",
    value: "₹12,000"
  },
  {
    id: 4,
    name: "Luxury Car Experience",
    brand: "Premium Automotive",
    points: 4000,
    icon: Car,
    description: "Weekend drive with luxury car rental",
    image: "https://images.unsplash.com/photo-1485291571150-772bcfc10da5?w=1080",
    value: "₹20,000"
  }
];

export function LuxeItemsScreen({ rewardPoints, onBack }: LuxeItemsScreenProps) {
  return (
    <ScrollView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Crown color="white" size={24} />
        <Text style={styles.headerText}>Luxe Collection</Text>
      </View>

      {/* Points Display */}
      <View style={styles.pointsCard}>
        <View style={styles.pointsRow}>
          <Star color="gold" size={28} />
          <Text style={styles.points}>{rewardPoints}</Text>
          <Sparkles color="gold" size={24} />
        </View>
        <Text style={styles.subText}>Premium Pep Points Available</Text>
      </View>

      {/* Luxe Badge */}
      <View style={styles.memberCard}>
        <CheckCircle color="green" size={20} />
        <Text style={styles.memberText}>Luxe Member - Exclusive Rewards</Text>
      </View>

      {/* Luxe Rewards */}
      <Text style={styles.sectionTitle}>Premium Rewards</Text>
      {luxeRewards.map((reward) => {
        const IconComponent = reward.icon;
        const canRedeem = rewardPoints >= reward.points;
        return (
          <View key={reward.id} style={[styles.rewardCard, !canRedeem && { opacity: 0.5 }]}>
            <Image source={{ uri: reward.image }} style={styles.rewardImage} />
            <View style={styles.rewardContent}>
              <Text style={styles.rewardName}>{reward.name}</Text>
              <Text style={styles.rewardBrand}>{reward.brand}</Text>
              <Text style={styles.rewardValue}>{reward.value}</Text>
              <Text style={styles.rewardDesc}>{reward.description}</Text>
              <TouchableOpacity
                style={[styles.redeemButton, { backgroundColor: canRedeem ? '#fbbf24' : '#d1d5db' }]}
                disabled={!canRedeem}
              >
                {canRedeem ? (
                  <Text style={styles.redeemText}>Redeem Luxe Reward</Text>
                ) : (
                  <Text style={styles.redeemText}>Need {reward.points - rewardPoints} more pts</Text>
                )}
              </TouchableOpacity>
            </View>
            <View style={styles.iconOverlay}>
              <IconComponent color="white" size={20} />
            </View>
          </View>
        );
      })}

      {/* Member Benefits */}
      <View style={styles.benefitsCard}>
        <Text style={styles.sectionTitle}>Luxe Member Benefits</Text>
        <View style={styles.benefitRow}>
          <CheckCircle color="green" size={18} />
          <Text style={styles.benefitText}>Priority customer support</Text>
        </View>
        <View style={styles.benefitRow}>
          <CheckCircle color="green" size={18} />
          <Text style={styles.benefitText}>Exclusive early access to new rewards</Text>
        </View>
        <View style={styles.benefitRow}>
          <CheckCircle color="green" size={18} />
          <Text style={styles.benefitText}>Special birthday rewards</Text>
        </View>
        <View style={styles.benefitRow}>
          <CheckCircle color="green" size={18} />
          <Text style={styles.benefitText}>Invitation to exclusive events</Text>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: 'white', padding: 16 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: '#f59e0b', padding: 12, borderRadius: 8, marginBottom: 16 },
  headerText: { color: 'white', fontSize: 18, fontWeight: 'bold', marginLeft: 8 },
  pointsCard: { backgroundColor: '#facc15', padding: 16, borderRadius: 8, alignItems: 'center', marginBottom: 16 },
  pointsRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 },
  points: { fontSize: 28, fontWeight: 'bold', color: 'white', marginHorizontal: 8 },
  subText: { color: 'white', fontSize: 14 },
  memberCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fef3c7', padding: 12, borderRadius: 8, marginBottom: 16 },
  memberText: { marginLeft: 8, color: '#92400e', fontWeight: 'bold' },
  sectionTitle: { fontSize: 18, fontWeight: 'bold', marginVertical: 12, color: '#111' },
  rewardCard: { backgroundColor: '#f9fafb', borderRadius: 12, marginBottom: 16, overflow: 'hidden', elevation: 2 },
  rewardImage: { width: '100%', height: 150 },
  rewardContent: { padding: 12 },
  rewardName: { fontWeight: 'bold', fontSize: 16, color: '#111' },
  rewardBrand: { fontSize: 12, color: '#6b7280' },
  rewardValue: { fontSize: 14, fontWeight: 'bold', color: '#16a34a' },
  rewardDesc: { fontSize: 12, color: '#374151', marginVertical: 6 },
  redeemButton: { padding: 10, borderRadius: 6, alignItems: 'center' },
  redeemText: { color: 'white', fontWeight: 'bold' },
  iconOverlay: { position: 'absolute', top: 10, right: 10, backgroundColor: '#f59e0b', padding: 6, borderRadius: 20 },
  benefitsCard: { backgroundColor: '#f3e8ff', padding: 16, borderRadius: 12, marginTop: 16 },
  benefitRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 6 },
  benefitText: { marginLeft: 8, color: '#6b21a8' }
});
