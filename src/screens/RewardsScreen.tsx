import React, { useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Alert,
  Image,
  Modal,
} from "react-native";
import LinearGradient from "react-native-linear-gradient";
import Animated, {
  Easing,
  FadeInUp,
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  cancelAnimation,
  withSequence,
} from "react-native-reanimated";
import { QrCode, User, Gift, Trophy, Sparkles, Zap, Flame, Rocket } from "lucide-react-native";
import firestore from "@react-native-firebase/firestore";
import ConfettiCannon from "react-native-confetti-cannon";
import { BottomNavigation } from "./BottomNavigation";

// -------------------- Types --------------------
export interface UserData {
  pincode?: string;
}

export interface StreakData {
  currentStreak: number;
  multiplier: number;
}

export interface Reward {
  id: string;
  title: string;
  description: string;
  pointsRequired: number;
  imageUrl?: string;
}

type RewardsScreenProps = {
  userId: string;
  onScanQR: () => void;
  onProfile: () => void;
  currentBottomScreen: string;
  onNavigateBottom: (key: string) => void;
  isLuxeUnlocked?: boolean;
  userData?: UserData | null;
  streakData: StreakData;

  // Provide rewards externally or swap in your useAvailableRewards hook here if you prefer.
  rewards?: Reward[];
  loadingRewards?: boolean;
};

// -------------------- Component --------------------
export function RewardsScreen({
  userId,
  onScanQR,
  onProfile,
  currentBottomScreen,
  onNavigateBottom,
  isLuxeUnlocked,
  userData,
  streakData,
  rewards = [],
  loadingRewards = false,
}: RewardsScreenProps) {
  const [rewardPoints, setRewardPoints] = useState<number>(0);
  const [claiming, setClaiming] = useState<string | null>(null);
  const [vouchers] = useState<number>(7); // mock
  const confettiRef = useRef<any>(null);

  // --- Firestore listener for points (stable top-level hook) ---
  useEffect(() => {
    const unsub = firestore()
      .collection("users")
      .doc(userId)
      .onSnapshot((doc) => {
        const pts = doc.exists ? (doc.get("rewardPoints") ?? 0) : 0;
        setRewardPoints(Number(pts));
      });
    return () => unsub();
  }, [userId]);

  // --- Points bump animation (single hook, stable) ---
  const pointsScale = useSharedValue(1);
  useEffect(() => {
    pointsScale.value = withSequence(
      withTiming(1.06, { duration: 140 }),
      withTiming(1, { duration: 140 })
    );
  }, [rewardPoints, pointsScale]);

  const pointsScaleStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pointsScale.value }],
  }));

  // --- Summer Blast (visual) ---
  const seasonalOffer = {
    title: "☀️ Summer Blast Challenge!",
    description: "2× Rewards active for next 24 hours!",
    timeLeft: "24h left",
    multiplier: 2,
    active: true,
  };

  // --- Daily challenges (derived from streak, no hooks in loops) ---
  type DailyChallenge = {
    id: string;
    title: string;
    description: string;
    progress: number;
    target: number;
    reward: number;
    icon: string;
    completed: boolean;
  };

  const [dailyChallenges] = useState<DailyChallenge[]>([
    {
      id: "scan-qr",
      title: "QR Master",
      description: "Scan 3 QR codes today",
      progress: 1,
      target: 3,
      reward: 150,
      icon: "📱",
      completed: false,
    },
    {
      id: "daily-login",
      title: "Streak Champion",
      description: "Maintain your daily streak",
      progress: streakData.currentStreak,
      target: 5,
      reward: 200,
      icon: "🔥",
      completed: streakData.currentStreak >= 5,
    },
    {
      id: "social-share",
      title: "Social Butterfly",
      description: "Share your achievement",
      progress: 0,
      target: 1,
      reward: 100,
      icon: "🦋",
      completed: false,
    },
    {
      id: "combo-master",
      title: "Combo Master",
      description: "Complete 2 challenges in a row",
      progress: 0,
      target: 2,
      reward: 300,
      icon: "⚡",
      completed: false,
    },
  ]);

  // --- Daily Spin Modal (simple slot feel) ---
  const [showSpin, setShowSpin] = useState(false);
  const [spinResult, setSpinResult] = useState<string>("");
  const wheelRotate = useSharedValue(0);

  const spinIconStyle = useAnimatedStyle(() => {
    return { transform: [{ rotate: `${wheelRotate.value}deg` }] };
  });

  const openSpin = () => {
    setSpinResult("");
    setShowSpin(true);
  };

  const performSpin = () => {
    setSpinResult("");

    // Start fast rotation
    wheelRotate.value = withRepeat(
      withTiming(wheelRotate.value + 360, { duration: 300, easing: Easing.linear }),
      -1,
      false
    );

    const options = [
      "+50 Points",
      "+100 Points",
      "+25 Points",
      "Free Coffee!",
      "+200 Points",
      "Double XP",
    ];
    const pick = options[Math.floor(Math.random() * options.length)];

    // Stop after 2s with a nice decel
    setTimeout(() => {
      cancelAnimation(wheelRotate);
      const current = wheelRotate.value;
      wheelRotate.value = withTiming(current + 360, {
        duration: 650,
        easing: Easing.out(Easing.cubic),
      });
      setSpinResult(pick);

      if (pick !== "+25 Points") {
        confettiRef.current?.start?.();
      }
    }, 2000);
  };

  const closeSpin = () => {
    setShowSpin(false);
    setSpinResult("");
    cancelAnimation(wheelRotate);
  };

  // --- Rewards claim flow ---
  const handleClaimReward = async (reward: Reward) => {
    if (rewardPoints < reward.pointsRequired) {
      Alert.alert("Not enough points", "You do not have enough points to claim this reward.");
      return;
    }
    setClaiming(reward.id);
    try {
      const transactionRef = firestore().collection("transactions").doc();
      await transactionRef.set({
        userId,
        rewardId: reward.id,
        rewardTitle: reward.title,
        rewardPoints: reward.pointsRequired,
        redeemedAt: firestore.FieldValue.serverTimestamp(),
        type: "redeem",
      });
      Alert.alert("Reward Claimed!", `You successfully claimed ${reward.title}`);
    } catch (e) {
      console.error("Error claiming reward:", e);
      Alert.alert("Error", "Failed to claim reward. Please try again.");
    } finally {
      setClaiming(null);
    }
  };

  // --- Level helpers (pure functions) ---
  const getCurrentLevel = () => Math.floor(rewardPoints / 100) + 1;
  const getCurrentLevelProgress = () => ((rewardPoints % 100) / 100) * 100;
  const getPointsToNextLevel = () => 100 - (rewardPoints % 100);

  return (
    <View style={styles.root}>
      {/* Confetti */}
      <ConfettiCannon ref={confettiRef} count={100} origin={{ x: 200, y: 0 }} autoStart={false} fadeOut />

      {/* Background gradient */}
      <LinearGradient
        colors={["#2563eb", "#4f46e5", "#ef4444"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.bg}
      />

      {/* Decorative orbs (static, light) */}
      <View style={styles.orbPink} />
      <View style={styles.orbBlue} />

      {/* Header */}
      <LinearGradient colors={["#00000040", "#00000010"]} style={styles.header}>
        <View>
          <Text style={styles.helloText}>
            Hello, {userData?.pincode ? `User ${userData.pincode}` : "Champion"}! 👋
          </Text>
          <Text style={styles.subtitle}>Ready to level up your rewards?</Text>
        </View>
        <TouchableOpacity onPress={onProfile} activeOpacity={0.8} style={styles.profileBtn}>
          <User size={22} color="#fff" />
        </TouchableOpacity>
      </LinearGradient>

      <ScrollView contentContainerStyle={{ paddingBottom: 150 }} showsVerticalScrollIndicator={false}>
        {/* Pep Points (static UI) */}
        <Animated.View entering={FadeInUp.duration(500)} style={styles.pointsCardWrapper}>
          <LinearGradient
            colors={["#2563eb", "#ef4444"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.pointsCard}
          >
            <View style={{ alignItems: "center" }}>
              <View style={styles.pointsTitleRow}>
                <Sparkles size={18} color="#fde68a" />
                <Text style={styles.pointsTitle}>Your Pep Points</Text>
                <Sparkles size={18} color="#fde68a" />
              </View>
              <Animated.Text style={[styles.pointsValue, pointsScaleStyle]}>{rewardPoints}</Animated.Text>

              {/* Level progress */}
              <View style={{ width: "100%", marginTop: 6 }}>
                <View style={styles.levelRow}>
                  <Text style={styles.levelText}>Level {getCurrentLevel()}</Text>
                  <Text style={styles.levelText}>
                    {getPointsToNextLevel()} pts to Level {getCurrentLevel() + 1}
                  </Text>
                </View>
                <View style={styles.progressTrack}>
                  <View style={[styles.progressFill, { width: `${getCurrentLevelProgress()}%` }]} />
                </View>
              </View>

              {/* Streak + Multiplier */}
              <View style={styles.streakRow}>
                <View style={styles.streakPill}>
                  <Flame size={16} color="#fff" />
                  <Text style={styles.streakPillText}>{streakData.currentStreak} days</Text>
                </View>
                <View style={styles.boostRow}>
                  <Zap size={16} color="#fde68a" />
                  <Text style={styles.boostText}>{streakData.multiplier}x boost</Text>
                </View>
              </View>
            </View>
          </LinearGradient>
        </Animated.View>

        {/* Summer Blast Challenge */}
        {seasonalOffer.active && (
          <Animated.View entering={FadeInUp.delay(150)} style={styles.offerCard}>
            <LinearGradient
              colors={["#fb923c", "#ec4899", "#ef4444"]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.offerGradient}
            >
              <Sparkles size={20} color="#fff" />
              <View style={{ flex: 1, marginHorizontal: 8 }}>
                <Text style={styles.offerTitle}>{seasonalOffer.title}</Text>
                <Text style={styles.offerDesc}>{seasonalOffer.description}</Text>
                <View style={styles.offerChip}>
                  <Text style={styles.offerChipText}>⏰ Ends in: {seasonalOffer.timeLeft}</Text>
                </View>
              </View>
              <View style={{ alignItems: "center" }}>
                <Text style={styles.offerX}>{seasonalOffer.multiplier}x</Text>
                <Text style={styles.offerXLabel}>REWARDS</Text>
              </View>
            </LinearGradient>
          </Animated.View>
        )}

        {/* Action Buttons */}
        <View style={styles.grid2}>
          <Animated.View entering={FadeInUp.delay(200)} style={styles.actionCardBlue}>
            <TouchableOpacity onPress={onScanQR} activeOpacity={0.9} style={{ alignItems: "center" }}>
              <QrCode size={30} color="#fff" />
              <Text style={styles.actionTitle}>Scan QR</Text>
              <Text style={styles.actionSub}>Earn instant points</Text>
              <View style={styles.badge}>
                <Text style={styles.badgeText}>+{Math.floor(50 * streakData.multiplier)}</Text>
              </View>
            </TouchableOpacity>
          </Animated.View>

          <Animated.View entering={FadeInUp.delay(250)} style={styles.actionCardPurple}>
            <TouchableOpacity onPress={openSpin} activeOpacity={0.9} style={{ alignItems: "center" }}>
              <Animated.View style={spinIconStyle}>
                <Text style={{ fontSize: 28, marginBottom: 6 }}>🎰</Text>
              </Animated.View>
              <Text style={styles.actionTitle}>Daily Spin</Text>
              <Text style={styles.actionSub}>Free daily bonus</Text>
              <View style={[styles.badge, { backgroundColor: "#34d399" }]}>
                <Text style={[styles.badgeText, { color: "#064e3b" }]}>FREE</Text>
              </View>
            </TouchableOpacity>
          </Animated.View>
        </View>

        {/* Daily Challenges */}
        <Animated.View entering={FadeInUp.delay(300)} style={{ marginHorizontal: 16, marginTop: 6 }}>
          <View style={styles.sectionHeader}>
            <Gift size={18} color="#374151" />
            <Text style={styles.sectionTitle}>Daily Challenges</Text>
            <View style={styles.sectionCounter}>
              <Text style={styles.sectionCounterText}>
                {dailyChallenges.filter((c) => c.completed).length}/{dailyChallenges.length}
              </Text>
            </View>
          </View>

          {dailyChallenges.map((c, idx) => {
            const pct = Math.min((c.progress / c.target) * 100, 100);
            return (
              <Animated.View
                key={c.id}
                entering={FadeInUp.delay(330 + idx * 60)}
                style={[styles.challengeCard, c.completed ? styles.challengeDone : styles.challengeTodo]}
              >
                {/* Icon + done dot */}
                <View style={{ marginRight: 12 }}>
                  <Text style={{ fontSize: 22 }}>{c.icon}</Text>
                  {c.completed && <View style={styles.doneDot} />}
                </View>

                <View style={{ flex: 1 }}>
                  <View style={styles.challengeTopRow}>
                    <Text style={styles.challengeTitle}>{c.title}</Text>
                    {c.completed && (
                      <View style={styles.donePill}>
                        <Trophy size={12} color="#fff" style={{ marginRight: 4 }} />
                        <Text style={styles.donePillText}>DONE</Text>
                      </View>
                    )}
                  </View>

                  <Text style={styles.challengeDesc}>{c.description}</Text>

                  <View style={styles.progressRow}>
                    <View style={styles.progressTrackLight}>
                      <View
                        style={[
                          styles.progressFillLight,
                          { width: `${pct}%`, backgroundColor: c.completed ? "#34d399" : "#22d3ee" },
                        ]}
                      />
                    </View>
                    <View style={styles.progressLabels}>
                      <Text style={styles.progressSmall}>
                        {c.progress}/{c.target}
                      </Text>
                      <Text style={styles.progressSmall}>{Math.round(pct)}%</Text>
                    </View>
                  </View>
                </View>

                <View style={{ alignItems: "center", marginLeft: 10 }}>
                  <Text style={{ fontSize: 12, color: "#059669", fontWeight: "700" }}>+{c.reward}</Text>
                </View>
              </Animated.View>
            );
          })}
        </Animated.View>

        {/* Quick Stats */}
        <Animated.View entering={FadeInUp.delay(420)} style={styles.grid3}>
          <View style={[styles.statCard, { borderColor: "#93c5fd" }]}>
            <Text style={styles.statEmoji}>🎯</Text>
            <Text style={styles.statValue}>12</Text>
            <Text style={styles.statLabel}>QR Scanned</Text>
          </View>
          <View style={[styles.statCard, { borderColor: "#86efac" }]}>
            <Text style={styles.statEmoji}>🏆</Text>
            <Text style={styles.statValue}>3</Text>
            <Text style={styles.statLabel}>Achievements</Text>
          </View>
          <View style={[styles.statCard, { borderColor: "#d8b4fe" }]}>
            <Text style={styles.statEmoji}>📈</Text>
            <Text style={styles.statValue}>Level {getCurrentLevel()}</Text>
            <Text style={styles.statLabel}>Profile Level</Text>
          </View>
        </Animated.View>

        {/* Progress to next reward */}
        <Animated.View entering={FadeInUp.delay(480)} style={styles.nextRewardCard}>
          <View style={styles.nextHeader}>
            <Gift size={18} color="#92400e" />
            <Text style={styles.nextTitle}>Next Reward Unlock</Text>
          </View>
          <Text style={styles.nextDesc}>
            Collect {getPointsToNextLevel()} more points to reach Level {getCurrentLevel() + 1} and unlock premium rewards!
          </Text>

          <View>
            <View style={styles.nextTrack}>
              <View style={[styles.nextFill, { width: `${getCurrentLevelProgress()}%` }]} />
            </View>
            <View style={styles.nextRow}>
              <View style={{ flexDirection: "row", alignItems: "center" }}>
                <Rocket size={14} color="#92400e" />
                <Text style={styles.nextInfo}>
                  {rewardPoints} / {getCurrentLevel() * 100} points
                </Text>
              </View>
              <Text style={styles.nextPct}>{Math.round(getCurrentLevelProgress())}% Complete</Text>
            </View>
          </View>

          <View style={styles.nextPreview}>
            <Text style={{ fontSize: 20, marginRight: 10 }}>☕</Text>
            <View style={{ flex: 1 }}>
              <Text style={styles.nextPreviewTitle}>Free Premium Coffee</Text>
              <Text style={styles.nextPreviewSub}>Level {getCurrentLevel() + 1} Reward</Text>
            </View>
            <View style={styles.nextBadge}>
              <Text style={styles.nextBadgeText}>NEXT!</Text>
            </View>
          </View>
        </Animated.View>

        {/* Voucher Count */}
        <Animated.View entering={FadeInUp.delay(520)} style={styles.voucherCard}>
          <Gift size={20} color="#ef4444" style={{ marginRight: 8 }} />
          <View>
            <Text style={styles.voucherTitle}>You have {vouchers} vouchers 🎁</Text>
            <Text style={styles.voucherSub}>Redeem them before they expire!</Text>
          </View>
        </Animated.View>

        {/* Rewards List */}
        <Animated.View entering={FadeInUp.delay(560)}>
          <View style={styles.rewardsHeader}>
            <Gift size={20} color="#111827" style={{ marginRight: 8 }} />
            <Text style={styles.sectionTitle2}>Available Rewards</Text>
          </View>

          {loadingRewards && <Text style={{ marginLeft: 16, color: "#6b7280" }}>Loading...</Text>}

          {!loadingRewards &&
            rewards.map((r) => {
              const canClaim = rewardPoints >= r.pointsRequired;
              return (
                <View key={r.id} style={styles.rewardCardRow}>
                  {r.imageUrl ? (
                    <Image source={{ uri: r.imageUrl }} style={styles.rewardImg} />
                  ) : (
                    <View style={styles.rewardImgFallback}>
                      <Text style={{ fontSize: 16 }}>🎁</Text>
                    </View>
                  )}
                  <View style={{ flex: 1 }}>
                    <Text style={styles.rewardTitle}>{r.title}</Text>
                    <Text style={styles.rewardDesc}>{r.description}</Text>
                    <Text style={styles.rewardPts}>Points Required: {r.pointsRequired}</Text>
                  </View>
                  <TouchableOpacity
                    onPress={() => handleClaimReward(r)}
                    disabled={!canClaim || claiming === r.id}
                    style={[
                      styles.claimBtn,
                      { backgroundColor: canClaim ? "#10b981" : "#9ca3af" },
                    ]}
                  >
                    <Text style={styles.claimText}>{canClaim ? "Claim" : "Locked"}</Text>
                  </TouchableOpacity>
                </View>
              );
            })}
        </Animated.View>
      </ScrollView>

      {/* Bottom Navigation */}
      <View style={styles.bottomNav}>
        <BottomNavigation
          currentScreen={currentBottomScreen}
          onNavigate={onNavigateBottom}
          isLuxeUnlocked={isLuxeUnlocked}
        />
      </View>

      {/* Spin Modal */}
      <Modal visible={showSpin} transparent animationType="fade" onRequestClose={closeSpin}>
        <View style={styles.modalOverlay}>
          <Animated.View entering={FadeInUp.duration(300)} style={styles.modalCard}>
            <LinearGradient colors={["#faf5ff", "#fff7ed"]} style={StyleSheet.absoluteFill} />

            <View style={{ alignItems: "center", marginBottom: 14 }}>
              <Animated.View style={spinIconStyle}>
                <Text style={{ fontSize: 58, marginBottom: 10 }}>🎰</Text>
              </Animated.View>
              <Text style={styles.modalTitle}>Daily Spin Wheel</Text>
              <Text style={styles.modalSub}>{spinResult ? "Nice win! 🎉" : "Spin to win amazing rewards!"}</Text>

              {!!spinResult && (
                <View style={styles.resultChip}>
                  <Text style={styles.resultChipText}>🎉 You won: {spinResult}!</Text>
                </View>
              )}
            </View>

            {/* Rewards grid preview */}
            <View style={styles.grid2}>
              {["+50 Points", "+100 Points", "+200 Points", "Free Coffee!", "Double XP", "+25 Points"].map(
                (txt) => (
                  <View key={txt} style={styles.previewBox}>
                    <Text style={styles.previewText}>{txt}</Text>
                  </View>
                )
              )}
            </View>

            <View style={styles.modalActions}>
              <TouchableOpacity style={styles.modalGhost} onPress={closeSpin} disabled={!showSpin}>
                <Text style={styles.modalGhostText}>Maybe Later</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.modalPrimary,
                  { backgroundColor: spinResult ? "#10b981" : "#8b5cf6" },
                ]}
                onPress={spinResult ? closeSpin : performSpin}
                activeOpacity={0.9}
              >
                <Text style={styles.modalPrimaryText}>
                  {spinResult ? "Collect Reward!" : "Spin Now! 🎲"}
                </Text>
              </TouchableOpacity>
            </View>
          </Animated.View>
        </View>
      </Modal>
    </View>
  );
}

// -------------------- Styles --------------------
const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#0b1220" },
  bg: { ...StyleSheet.absoluteFillObject },

  // Decorative orbs (static)
  orbPink: {
    position: "absolute",
    top: 40,
    right: 20,
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: "#f472b6",
    opacity: 0.18,
  },
  orbBlue: {
    position: "absolute",
    bottom: 100,
    left: 20,
    width: 150,
    height: 150,
    borderRadius: 75,
    backgroundColor: "#60a5fa",
    opacity: 0.12,
  },

  header: {
    paddingTop: 18,
    paddingBottom: 14,
    paddingHorizontal: 16,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  helloText: { color: "#fff", fontSize: 20, fontWeight: "800" },
  subtitle: { color: "rgba(255,255,255,0.8)" },
  profileBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderColor: "rgba(255,255,255,0.25)",
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255,255,255,0.15)",
  },

  pointsCardWrapper: { marginHorizontal: 16, marginTop: 12, borderRadius: 22, overflow: "hidden" },
  pointsCard: { padding: 18, borderRadius: 22 },
  pointsTitleRow: { flexDirection: "row", alignItems: "center", gap: 8, justifyContent: "center" },
  pointsTitle: { color: "#fef3c7", fontWeight: "700", marginHorizontal: 6 },
  pointsValue: { fontSize: 52, fontWeight: "900", color: "#fff", marginTop: 6, textAlign: "center" },
  levelRow: { flexDirection: "row", justifyContent: "space-between" },
  levelText: { color: "#f3f4f6", fontSize: 12 },
  progressTrack: {
    height: 8,
    backgroundColor: "rgba(255,255,255,0.25)",
    borderRadius: 999,
    marginTop: 6,
    overflow: "hidden",
  },
  progressFill: {
    height: 8,
    backgroundColor: "#f59e0b",
    borderRadius: 999,
  },
  streakRow: { flexDirection: "row", justifyContent: "center", gap: 14, marginTop: 10 },
  streakPill: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(239,68,68,0.35)",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
  },
  streakPillText: { color: "#fff", fontWeight: "800", marginLeft: 6, fontSize: 12 },
  boostRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  boostText: { color: "#fde68a", fontWeight: "700", fontSize: 12 },

  offerCard: { marginTop: 16, marginHorizontal: 16, borderRadius: 18, overflow: "hidden" },
  offerGradient: {
    padding: 14,
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 18,
  },
  offerTitle: { color: "#fff", fontWeight: "800", fontSize: 16 },
  offerDesc: { color: "#fff", opacity: 0.95, fontSize: 13, marginTop: 2 },
  offerChip: {
    alignSelf: "flex-start",
    backgroundColor: "rgba(255,255,255,0.25)",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    marginTop: 6,
  },
  offerChipText: { color: "#fff", fontSize: 12, fontWeight: "700" },
  offerX: { color: "#fff", fontWeight: "900", fontSize: 20, lineHeight: 20, textAlign: "center" },
  offerXLabel: { color: "#fff", fontSize: 10, opacity: 0.9 },

  grid2: { flexDirection: "row", gap: 12, marginHorizontal: 16, marginTop: 14 },
  actionCardBlue: {
    flex: 1,
    backgroundColor: "rgba(37,99,235,0.9)",
    borderRadius: 18,
    padding: 16,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.2)",
  },
  actionCardPurple: {
    flex: 1,
    backgroundColor: "rgba(147,51,234,0.9)",
    borderRadius: 18,
    padding: 16,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.2)",
  },
  actionTitle: { color: "#fff", fontWeight: "800", marginTop: 6 },
  actionSub: { color: "rgba(255,255,255,0.9)", fontSize: 12, marginTop: 2 },
  badge: {
    position: "absolute",
    top: 8,
    right: 8,
    backgroundColor: "#facc15",
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  badgeText: { fontWeight: "800", color: "#111827", fontSize: 11 },

  sectionHeader: { flexDirection: "row", alignItems: "center", marginBottom: 6 },
  sectionTitle: { color: "#111827", fontWeight: "800", marginLeft: 8, fontSize: 16 },
  sectionCounter: {
    marginLeft: "auto",
    backgroundColor: "#dbeafe",
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  sectionCounterText: { color: "#1d4ed8", fontWeight: "800", fontSize: 12 },

  challengeCard: {
    flexDirection: "row",
    alignItems: "center",
    padding: 12,
    borderRadius: 14,
    borderWidth: 2,
    marginBottom: 10,
  },
  challengeDone: { backgroundColor: "#ecfdf5", borderColor: "#a7f3d0" },
  challengeTodo: { backgroundColor: "#fff", borderColor: "#e5e7eb" },
  doneDot: {
    position: "absolute",
    top: -2,
    right: -2,
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: "#22c55e",
    borderWidth: 2,
    borderColor: "#fff",
  },
  challengeTopRow: { flexDirection: "row", alignItems: "center" },
  challengeTitle: { fontWeight: "800", color: "#111827", flex: 1 },
  donePill: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#22c55e",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  donePillText: { color: "#fff", fontSize: 11, fontWeight: "800" },
  challengeDesc: { color: "#4b5563", fontSize: 12, marginTop: 2 },
  progressRow: { marginTop: 8 },
  progressTrackLight: { height: 10, borderRadius: 999, backgroundColor: "#e5e7eb", overflow: "hidden" },
  progressFillLight: { height: 10, borderRadius: 999 },
  progressLabels: { flexDirection: "row", justifyContent: "space-between", marginTop: 2 },
  progressSmall: { color: "#6b7280", fontSize: 11 },

  grid3: { flexDirection: "row", gap: 10, marginHorizontal: 16, marginTop: 8 },
  statCard: {
    flex: 1,
    backgroundColor: "#fff",
    borderRadius: 14,
    padding: 12,
    borderWidth: 2,
    alignItems: "center",
  },
  statEmoji: { fontSize: 20, marginBottom: 4 },
  statValue: { fontWeight: "900", color: "#111827" },
  statLabel: { color: "#6b7280", fontSize: 12 },

  nextRewardCard: {
    marginHorizontal: 16,
    marginTop: 12,
    backgroundColor: "#fff7ed",
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: "#fde68a",
  },
  nextHeader: { flexDirection: "row", alignItems: "center", marginBottom: 6, gap: 6 },
  nextTitle: { color: "#92400e", fontWeight: "800", fontSize: 16 },
  nextDesc: { color: "#b45309", fontSize: 13, marginBottom: 8 },
  nextTrack: { height: 12, backgroundColor: "#fde68a", borderRadius: 999, overflow: "hidden" },
  nextFill: { height: 12, backgroundColor: "#f97316", borderRadius: 999 },
  nextRow: { flexDirection: "row", justifyContent: "space-between", marginTop: 6 },
  nextInfo: { color: "#92400e", fontWeight: "700", marginLeft: 6, fontSize: 12 },
  nextPct: { color: "#92400e", fontWeight: "800", fontSize: 12 },
  nextPreview: {
    marginTop: 10,
    backgroundColor: "rgba(255,255,255,0.6)",
    borderRadius: 10,
    padding: 10,
    borderWidth: 1,
    borderColor: "rgba(250,204,21,0.3)",
    flexDirection: "row",
    alignItems: "center",
  },
  nextPreviewTitle: { color: "#1f2937", fontWeight: "700", fontSize: 13 },
  nextPreviewSub: { color: "#6b7280", fontSize: 11 },
  nextBadge: { backgroundColor: "#facc15", paddingHorizontal: 8, paddingVertical: 4, borderRadius: 999 },
  nextBadgeText: { color: "#92400e", fontWeight: "900", fontSize: 11 },

  voucherCard: {
    marginHorizontal: 16,
    marginTop: 12,
    backgroundColor: "#fff",
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: "#e5e7eb",
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  voucherTitle: { color: "#111827", fontWeight: "800" },
  voucherSub: { color: "#6b7280", fontSize: 12 },

  rewardsHeader: { flexDirection: "row", alignItems: "center", marginLeft: 16, marginTop: 18, marginBottom: 8 },
  sectionTitle2: { color: "#111827", fontWeight: "900", fontSize: 18 },
  rewardCardRow: {
    flexDirection: "row",
    padding: 12,
    marginHorizontal: 16,
    marginBottom: 10,
    backgroundColor: "#fafafa",
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#e5e7eb",
    alignItems: "center",
    gap: 10,
  },
  rewardImg: { width: 64, height: 64, borderRadius: 10 },
  rewardImgFallback: {
    width: 64,
    height: 64,
    borderRadius: 10,
    backgroundColor: "#fff",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#e5e7eb",
  },
  rewardTitle: { color: "#111827", fontWeight: "800" },
  rewardDesc: { color: "#4b5563", fontSize: 12, marginTop: 2 },
  rewardPts: { color: "#2563eb", fontWeight: "700", marginTop: 2, fontSize: 12 },
  claimBtn: { paddingVertical: 8, paddingHorizontal: 14, borderRadius: 8 },
  claimText: { color: "#fff", fontWeight: "700" },

  bottomNav: { position: "absolute", left: 16, right: 16, bottom: 16 },

  // Modal
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.6)",
    alignItems: "center",
    justifyContent: "center",
    padding: 16,
  },
  modalCard: {
    width: "100%",
    maxWidth: 420,
    backgroundColor: "#fff",
    borderRadius: 22,
    padding: 16,
    overflow: "hidden",
  },
  modalTitle: { color: "#1f2937", fontWeight: "900", fontSize: 20 },
  modalSub: { color: "#6b7280", marginTop: 2, textAlign: "center" },
  resultChip: {
    marginTop: 10,
    backgroundColor: "#10b981",
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  resultChipText: { color: "#fff", fontWeight: "900" },
  previewBox: {
    flex: 1,
    backgroundColor: "#f3f4f6",
    paddingVertical: 10,
    borderRadius: 10,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#e5e7eb",
  },
  previewText: { color: "#111827", fontWeight: "700", fontSize: 12 },
  modalActions: { flexDirection: "row", gap: 10, marginTop: 14 },
  modalGhost: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: "#d1d5db",
    alignItems: "center",
  },
  modalGhostText: { color: "#374151", fontWeight: "700" },
  modalPrimary: { flex: 1, paddingVertical: 12, borderRadius: 12, alignItems: "center" },
  modalPrimaryText: { color: "#fff", fontWeight: "900" },
});
