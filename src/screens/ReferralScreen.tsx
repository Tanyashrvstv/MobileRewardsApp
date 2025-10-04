// RewardsScreen.tsx
import React, { useState, useEffect } from "react";
import { View, Text, ScrollView, TouchableOpacity, Image, StyleSheet } from "react-native";
import { MotiView } from "moti";
import { QrCode, User, Star, Gift } from "lucide-react-native";

import { BottomNavigation } from "./BottomNavigation"; // adjust path
import { InstagramFeedScreen } from "./InstagramFeedScreen";
import { UserProfileScreen } from "./UserProfileScreen";

interface RewardsScreenProps {
  rewardPoints: number;
  userData: { pincode: string } | null;
  streakData: { currentStreak: number; multiplier: number };
  onScanQR: () => void;
}

interface SeasonalReward {
  id: string;
  name: string;
  brand: string;
  points: number;
  originalPoints?: number;
  discount?: number;
  endDate?: string;
  image: string;
  seasonal?: boolean;
}

const seasonalRewards: SeasonalReward[] = [
  {
    id: "valentine-dinner",
    name: "Valentine's Dinner for Two",
    brand: "Romantic Restaurants",
    points: 400,
    originalPoints: 600,
    discount: 33,
    endDate: "2024-02-14",
    image: "https://images.unsplash.com/photo-1713937187304-65ae0120e978?w=600&q=80",
    seasonal: true,
  },
];

const availableRewards: SeasonalReward[] = [
  {
    id: "1",
    name: "Starbucks Coffee",
    brand: "Starbucks",
    points: 150,
    image: "https://images.unsplash.com/photo-1637290742802-3c8a0f5bd49b?w=600&q=80",
  },
  {
    id: "2",
    name: "Shoppers Stop Voucher",
    brand: "Shoppers Stop",
    points: 300,
    image: "https://images.unsplash.com/photo-1713937187304-65ae0120e978?w=600&q=80",
  },
];

export function RewardsScreen({
  rewardPoints,
  userData,
  streakData,
  onScanQR,
}: RewardsScreenProps) {
  const [currentTab, setCurrentTab] = useState<"rewards" | "feed" | "luxeItems" | "profile">("rewards");
  const isLuxeUnlocked = true;

  const renderTabScreen = () => {
    switch (currentTab) {
      case "rewards":
        return (
          <ScrollView style={styles.container}>
            {/* Header */}
            <View style={styles.header}>
              <View>
                <Text style={styles.headerTitle}>
                  Welcome back{userData ? `, ${userData.name}!` : "!"}
                </Text>
                <Text style={styles.headerSubtitle}>Ready to earn more rewards?</Text>
              </View>
              <TouchableOpacity style={styles.profileButton} onPress={() => setCurrentTab("profile")}>
                <User color="white" size={20} />
              </TouchableOpacity>
            </View>

            {/* Points Card */}
            <MotiView
              from={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              style={styles.card}
            >
              <Text style={styles.points}>{rewardPoints}</Text>
              <Text style={styles.pointsLabel}>Pep Points</Text>
            </MotiView>

            {/* QR Scan */}
            <TouchableOpacity onPress={onScanQR} style={styles.qrButton}>
              <QrCode color="white" size={24} />
              <Text style={styles.qrText}>Scan QR Code</Text>
            </TouchableOpacity>

            {/* Seasonal Rewards */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Special Offers</Text>
              {seasonalRewards.map((reward) => (
                <MotiView
                  key={reward.id}
                  from={{ opacity: 0, translateY: 20 }}
                  animate={{ opacity: 1, translateY: 0 }}
                  style={styles.rewardCard}
                >
                  <Image source={{ uri: reward.image }} style={styles.rewardImage} />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.rewardName}>{reward.name}</Text>
                    <Text style={styles.rewardPoints}>{reward.points} pts</Text>
                    {reward.discount && (
                      <Text style={styles.rewardDiscount}>
                        {reward.discount}% OFF (ends {reward.endDate})
                      </Text>
                    )}
                  </View>
                </MotiView>
              ))}
            </View>

            {/* Available Rewards */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Available Rewards</Text>
              {availableRewards.map((reward) => {
                const canRedeem = rewardPoints >= reward.points;
                return (
                  <MotiView
                    key={reward.id}
                    from={{ opacity: 0, translateX: -20 }}
                    animate={{ opacity: 1, translateX: 0 }}
                    style={[styles.rewardCard, !canRedeem && { opacity: 0.5 }]}
                  >
                    <Image source={{ uri: reward.image }} style={styles.rewardImage} />
                    <View style={{ flex: 1 }}>
                      <Text style={styles.rewardName}>{reward.name}</Text>
                      <Text style={styles.rewardPoints}>{reward.points} pts</Text>
                      <TouchableOpacity
                        disabled={!canRedeem}
                        style={[styles.redeemButton, !canRedeem && { backgroundColor: "#ccc" }]}
                      >
                        <Text style={styles.redeemText}>
                          {canRedeem
                            ? "🎉 Redeem Now"
                            : `Need ${reward.points - rewardPoints} more points`}
                        </Text>
                      </TouchableOpacity>
                    </View>
                  </MotiView>
                );
              })}
            </View>
          </ScrollView>
        );

      case "feed":
        return <InstagramFeedScreen />;
      case "luxeItems":
        return (
          <View style={styles.container}>
            <Text>Luxe Items Screen</Text>
          </View>
        );
      case "profile":
        return <UserProfileScreen onViewFeed={() => setCurrentTab("feed")} />;
      default:
        return null;
    }
  };

  return (
    <View style={{ flex: 1 }}>
      {renderTabScreen()}
      <BottomNavigation
        currentScreen={currentTab}
        onNavigate={(tab) => setCurrentTab(tab)}
        isLuxeUnlocked={isLuxeUnlocked}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#fff" },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    padding: 16,
    backgroundColor: "#2563eb",
  },
  headerTitle: { color: "white", fontSize: 18, fontWeight: "bold" },
  headerSubtitle: { color: "white", fontSize: 12 },
  profileButton: { backgroundColor: "rgba(255,255,255,0.2)", padding: 8, borderRadius: 20 },
  card: { backgroundColor: "#ef4444", margin: 16, padding: 24, borderRadius: 12, alignItems: "center" },
  points: { fontSize: 36, color: "white", fontWeight: "bold" },
  pointsLabel: { color: "white", fontSize: 14 },
  qrButton: { flexDirection: "row", backgroundColor: "#2563eb", margin: 16, padding: 16, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  qrText: { color: "white", marginLeft: 8, fontSize: 16 },
  section: { padding: 16 },
  sectionTitle: { fontSize: 18, fontWeight: "600", marginBottom: 12 },
  rewardCard: { flexDirection: "row", backgroundColor: "#f9fafb", padding: 12, borderRadius: 10, marginBottom: 12, alignItems: "center" },
  rewardImage: { width: 60, height: 60, borderRadius: 8, marginRight: 12 },
  rewardName: { fontSize: 16, fontWeight: "500" },
  rewardPoints: { fontSize: 14, color: "#2563eb", marginVertical: 4 },
  rewardDiscount: { fontSize: 12, color: "red" },
  redeemButton: { marginTop: 6, backgroundColor: "#2563eb", padding: 8, borderRadius: 8, alignItems: "center" },
  redeemText: { color: "white", fontSize: 12 },
});
