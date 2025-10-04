import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Alert,
  Share,
  Image,
  ActivityIndicator,
  ProgressViewIOS, // iOS specific
  ProgressBarAndroid, // Android specific
  Platform,
} from "react-native";
import LinearGradient from "react-native-linear-gradient";
import * as Animatable from "react-native-animatable";
import {
  User,
  Calendar,
  MapPin,
  Trophy,
  Users,
  Copy,
  Share2,
  ArrowLeft,
  CheckCircle,
  LogOut,
  Settings,
  HelpCircle,
  ChevronRight,
  Zap,
  Star,
  Flame,
  Target,
} from "lucide-react-native";

// Mock/Interface Data Structures (Define these locally for portability)
interface UserData {
  name?: string;
  photoURL?: string;
  dob?: string;
  gender?: string;
  pincode?: string;
}
interface ReferralData {
  referralCode: string;
  referredFriends: number;
}
interface Achievement {
  id: string;
  title: string;
  unlocked: boolean;
}
interface StreakData {
  currentStreak: number;
  longestStreak: number;
}
interface ProfileLevel {
  level: number;
  title: string;
  minXP: number;
  maxXP: number;
  color: string[];
  perks: string[];
}
interface ProfileChallenge {
  id: string;
  title: string;
  description: string;
  progress: number;
  target: number;
  reward: string;
  icon: string;
  type: "profile" | "social" | "activity";
  completed: boolean;
}

interface UserProfileScreenProps {
  userData: UserData | null;
  referralData: ReferralData | null | undefined;
  streakData: StreakData | null | undefined;
  // Allow achievements to be null or undefined
  achievements: Achievement[] | null | undefined;
  rewardPoints: number;
  onBack: () => void;
  onAccountSettings: () => void;
  onReferrals: () => void;
  onAchievements: () => void;
  onReferralSuccess: () => void;
}

// ----------------------------------------------------------------------
// 🏆 Level System Logic (Static data)
// ----------------------------------------------------------------------

const profileLevels: ProfileLevel[] = [
  { level: 1, title: "Newcomer", minXP: 0, maxXP: 100, color: ['#9CA3AF', '#6B7280'], perks: ['Basic Profile Features'] },
  { level: 2, title: "Explorer", minXP: 100, maxXP: 250, color: ['#10B981', '#059669'], perks: ['Custom Avatar', 'Profile Themes'] },
  { level: 3, title: "Socialite", minXP: 250, maxXP: 500, color: ['#3B82F6', '#2563EB'], perks: ['Referral Bonuses', 'Special Badges'] },
  { level: 4, title: "Influencer", minXP: 500, maxXP: 1000, color: ['#A855F7', '#7C3AED'], perks: ['Premium Features', 'Exclusive Rewards'] },
  { level: 5, title: "Legend", minXP: 1000, maxXP: 999999, color: ['#F59E0B', '#D97706'], perks: ['VIP Status', 'All Features Unlocked'] }
];

// 🛠️ FIX 1: Safely calculate XP using optional chaining and nullish coalescing for ALL optional props
const calculateXP = (userData: UserData | null, referralData: ReferralData | null | undefined, achievements: Achievement[] | null | undefined, streakData: StreakData | null | undefined, rewardPoints: number, profileCompletion: number) => {
  const baseXP = rewardPoints * 0.5;

  const referredFriendsCount = referralData?.referredFriends ?? 0;
  const referralXP = referredFriendsCount * 25;

  // 💡 FIX applied for achievements access (Line ~102 from error):
  // If achievements is null/undefined, use an empty array []
  const achievementXP = (achievements ?? []).filter(a => a.unlocked).length * 30;

  const longestStreakCount = streakData?.longestStreak ?? 0;
  const streakXP = longestStreakCount * 5;

  const completionXP = (profileCompletion / 100) * 50;

  const totalXP = Math.floor(baseXP + referralXP + achievementXP + streakXP + completionXP);
  return totalXP;
};

const getCurrentLevel = (xp: number): ProfileLevel => {
  return profileLevels.find(level => xp >= level.minXP && xp < level.maxXP) || profileLevels[profileLevels.length - 1];
};

const getNextLevel = (xp: number): ProfileLevel | null => {
  const currentLevel = getCurrentLevel(xp);
  const nextLevelIndex = profileLevels.findIndex(l => l.level === currentLevel.level) + 1;
  return nextLevelIndex < profileLevels.length ? profileLevels[nextLevelIndex] : null;
};

const getLevelProgress = (xp: number): number => {
  const currentLevel = getCurrentLevel(xp);
  const progressInLevel = xp - currentLevel.minXP;
  const levelRange = currentLevel.maxXP - currentLevel.minXP;
  return Math.min(progressInLevel / levelRange, 1);
};


// ----------------------------------------------------------------------
// ⚙️ Main Component
// ----------------------------------------------------------------------

export function UserProfileScreen({
  userData,
  referralData,
  streakData,
  achievements,
  rewardPoints,
  onBack,
  onAccountSettings,
  onReferralSuccess,
}: UserProfileScreenProps) {
  const [activeTab, setActiveTab] = useState<"profile" | "refer" | "badges">(
    "profile"
  );
  const [profileCompletion, setProfileCompletion] = useState(0);
  const [currentXP, setCurrentXP] = useState(0);

  // 🛠️ FIX 2: Use default values for safe prop access
  const safeReferralData = referralData ?? { referralCode: "PEPSI123ABC", referredFriends: 0 };
  const referredFriendsCount = safeReferralData.referredFriends;

  const safeStreakData = streakData ?? { currentStreak: 0, longestStreak: 0 };
  const currentStreakCount = safeStreakData.currentStreak;

  // 💡 FIX APPLIED HERE: Create a safe default array for achievements
  const safeAchievements = achievements ?? [];
  const unlockedAchievements = safeAchievements.filter((a) => a.unlocked).length || 0;
  const totalAchievements = safeAchievements.length || 0;


  // 🔹 Calculate Data on Prop Change
  useEffect(() => {
    // 1. Calculate Profile Completion
    let completion = 0;
    if (userData?.dob) completion += 25;
    if (userData?.gender) completion += 25;
    if (userData?.pincode) completion += 25;
    if (referredFriendsCount > 0) completion += 25;
    setProfileCompletion(completion);

    // 2. Calculate XP
    const totalXP = calculateXP(
      userData,
      safeReferralData,
      safeAchievements, // Pass the safe array
      safeStreakData,
      rewardPoints,
      completion
    );
    setCurrentXP(totalXP);
  }, [userData, safeReferralData, safeStreakData, safeAchievements, rewardPoints]);


  // 🔹 Derived Gamification States
  const currentLevel = getCurrentLevel(currentXP);
  const nextLevel = getNextLevel(currentXP);
  const levelProgress = getLevelProgress(currentXP);

  const profileChallenges: ProfileChallenge[] = [
    {
      id: 'complete-profile',
      title: 'Profile Master',
      description: 'Complete 100% of your profile',
      progress: profileCompletion,
      target: 100,
      reward: '+50 XP',
      icon: '👤',
      type: 'profile',
      completed: profileCompletion >= 100
    },
    {
      id: 'refer-friends',
      title: 'Social Network',
      description: 'Refer a friend to the app',
      progress: referredFriendsCount,
      target: 1,
      reward: '+25 XP',
      icon: '👥',
      type: 'social',
      completed: referredFriendsCount >= 1
    },
    {
      id: 'daily-streak',
      title: 'Consistency King',
      description: 'Maintain a 7-day streak',
      progress: currentStreakCount,
      target: 7,
      reward: '+50 XP',
      icon: '🔥',
      type: 'activity',
      completed: currentStreakCount >= 7
    },
  ];

  const handleShareReferralCode = async () => {
    const code = safeReferralData.referralCode;
    await Share.share({
      message: `Join Pep Rewards! Use my referral code ${code} to get bonus points!`,
    });
    onReferralSuccess();
  };

  const handleCopyReferralCode = () => {
    if (safeReferralData.referralCode) {
      import("@react-native-clipboard/clipboard").then((Clipboard) => {
        Clipboard.default.setString(safeReferralData.referralCode);
        Alert.alert("Copied!", "Referral code copied to clipboard.");
        onReferralSuccess();
      });
    }
  };

  const handleLogout = () => {
    Alert.alert("Logout", "You have been signed out.");
    // Simulate sign out
  };

  const userInitial = userData?.name?.[0]?.toUpperCase() || "?";

  // ----------------------------------------------------------------------
  // 🎨 Sub-Components for Tab Content
  // ----------------------------------------------------------------------

  const XPProgressBar = ({ progress, color, height = 10 }: { progress: number, color: string, height?: number }) => {
    if (Platform.OS === 'ios') {
      return (
        <ProgressViewIOS
          progressTintColor={color}
          trackTintColor="#e5e7eb"
          progress={progress}
          style={{ transform: [{ scaleY: height / 2 }], marginVertical: 4 }}
        />
      );
    }
    return (
      <ProgressBarAndroid
        styleAttr="Horizontal"
        indeterminate={false}
        progress={progress}
        color={color}
        style={{ height }}
      />
    );
  };

  const renderProfileLevelCard = () => (
    <Animatable.View animation="fadeIn" style={styles.levelCardWrapper}>
      <LinearGradient
        colors={currentLevel.color}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.levelCardGradient}
      >
        <View style={styles.levelHeader}>
          <Text style={styles.levelText}>LEVEL {currentLevel.level}</Text>
          <Text style={styles.xpBadge}>💎 {currentXP} XP</Text>
        </View>

        <Text style={styles.levelTitle}>{currentLevel.title}</Text>

        <View style={styles.progressContainer}>
          <Text style={styles.progressLabel}>
            {nextLevel ? `Progress to ${nextLevel.title}: ${Math.floor(levelProgress * 100)}%` : 'Max Level Reached!'}
          </Text>
          <XPProgressBar progress={levelProgress} color="white" height={10} />
        </View>

        <View style={styles.perksContainer}>
          <Text style={styles.perksTitle}>Current Perks:</Text>
          {currentLevel.perks.map((perk, index) => (
            <Text key={index} style={styles.perkText}>• {perk}</Text>
          ))}
        </View>
      </LinearGradient>
    </Animatable.View>
  );

  const renderChallengesCard = () => (
    <Animatable.View animation="fadeInUp" delay={200} style={[styles.card, { backgroundColor: '#fff', borderColor: '#FECACA', borderWidth: 1 }]}>
      <View style={styles.cardHeader}>
        <Target size={24} color="#EF4444" />
        <Text style={styles.cardTitle}>Daily Challenges</Text>
      </View>
      <View style={styles.challengeList}>
        {profileChallenges.map((challenge, i) => (
          <Animatable.View
            key={challenge.id}
            animation="fadeInRight"
            delay={i * 100}
            style={[
              styles.challengeRow,
              challenge.completed && styles.challengeCompleted,
            ]}
          >
            <Text style={styles.challengeIcon}>{challenge.icon}</Text>
            <View style={styles.challengeDetails}>
              <Text style={styles.challengeTitleText}>{challenge.title}</Text>
              <Text style={styles.challengeDescription}>{challenge.description}</Text>
              <View style={styles.challengeProgressRow}>
                <View style={styles.challengeProgressBarWrapper}>
                  <XPProgressBar
                    progress={Math.min(challenge.progress / challenge.target, 1)}
                    color={challenge.completed ? "#10B981" : "#F59E0B"}
                    height={6}
                  />
                </View>
                <Text style={styles.challengeRewardText}>
                  {challenge.completed ? 'CLAIMED' : challenge.reward}
                </Text>
              </View>
            </View>
          </Animatable.View>
        ))}
      </View>
    </Animatable.View>
  );

  const renderReferralTab = () => (
    <Animatable.View animation="fadeInUp" delay={200} style={styles.card}>
      <Text style={[styles.cardTitle, { marginBottom: 16 }]}>Invite Friends 🎉</Text>
      <LinearGradient
        colors={["#004B93", "#2563EB"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={styles.referralCodeBox}
      >
        <Text style={styles.referralCodeText}>
          {safeReferralData.referralCode}
        </Text>
      </LinearGradient>
      <Text style={styles.referralInfo}>Share your code and you both earn **+50 Points**!</Text>

      <View style={styles.referralStatsRow}>
        <View style={styles.referralStat}>
          <Users size={20} color="#004B93" />
          <Text style={styles.referralStatValue}>{referredFriendsCount}</Text>
          <Text style={styles.referralStatLabel}>Friends Referred</Text>
        </View>
        <View style={styles.referralStat}>
          <Zap size={20} color="#F59E0B" />
          <Text style={styles.referralStatValue}>{referredFriendsCount * 25}</Text>
          <Text style={styles.referralStatLabel}>Bonus XP Earned</Text>
        </View>
      </View>

      <View style={styles.buttonRow}>
        <TouchableOpacity style={styles.buttonOutline} onPress={handleCopyReferralCode}>
          <Copy size={18} color="#004B93" />
          <Text style={styles.buttonText}>Copy Code</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.buttonFilled} onPress={handleShareReferralCode}>
          <Share2 size={18} color="white" />
          <Text style={styles.buttonTextFilled}>Share Link</Text>
        </TouchableOpacity>
      </View>
    </Animatable.View>
  );

  const renderBadgesTab = () => (
    <Animatable.View animation="fadeInUp" delay={200} style={styles.card}>
      <Text style={styles.cardTitle}>Achievements 🏆</Text>
      <Text style={styles.cardSubtitle}>
        {unlockedAchievements}/{totalAchievements} Unlocked
      </Text>
      <View style={styles.badgesGrid}>
        {safeAchievements.map((a, i) => (
          <Animatable.View
            key={a.id}
            animation="zoomIn"
            delay={i * 100}
            style={[styles.badge, { opacity: a.unlocked ? 1 : 0.4 }]}
          >
            <Trophy size={32} color={a.unlocked ? "#F59E0B" : "#9ca3af"} />
            <Text style={styles.badgeText}>{a.title}</Text>
            {a.unlocked && <CheckCircle size={16} color="#10B981" style={styles.badgeCheck} />}
          </Animatable.View>
        ))}
      </View>
    </Animatable.View>
  );

  const renderProfileTab = () => (
    <>
      {renderProfileLevelCard()}
      {renderChallengesCard()}

      {/* Profile Completion Card */}
      <Animatable.View animation="fadeInUp" delay={300} style={[styles.card, { marginTop: 16, backgroundColor: '#ECFDF5', borderColor: '#A7F3D0', borderWidth: 1 }]}>
        <View style={styles.cardHeader}>
          <CheckCircle size={24} color="#059669" />
          <Text style={styles.cardTitle}>Profile Completion</Text>
          <Text style={styles.completionBadge}>{profileCompletion}%</Text>
        </View>
        <XPProgressBar progress={profileCompletion / 100} color="#059669" height={8} />
        <View style={styles.completionItems}>
          {[
            { label: 'Date of Birth', completed: !!userData?.dob },
            { label: 'Gender', completed: !!userData?.gender },
            { label: 'Location', completed: !!userData?.pincode },
            { label: 'First Referral', completed: referredFriendsCount > 0 }
          ].map((item, index) => (
            <View key={index} style={styles.completionItem}>
              <Text style={styles.completionItemLabel}>{item.label}</Text>
              <Text style={styles.completionItemStatus}>
                {item.completed ? '✅ Completed' : '⚙️ Pending'}
              </Text>
            </View>
          ))}
        </View>
        <TouchableOpacity style={styles.editProfileButton} onPress={onAccountSettings}>
          <Text style={styles.editProfileButtonText}>Edit Profile</Text>
          <ChevronRight size={16} color="#004B93" />
        </TouchableOpacity>
      </Animatable.View>
    </>
  );

  // ----------------------------------------------------------------------
  // 💻 Screen Structure
  // ----------------------------------------------------------------------

  return (
    <View style={styles.container}>
      {/* 🔹 HEADER */}
      <Animatable.View animation="fadeInDown" duration={800}>
        <LinearGradient
          colors={["#004B93", "#D6001C"]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.tabBar}
        >
          <TouchableOpacity onPress={onBack} style={styles.backButton}>
            <ArrowLeft color="white" size={26} />
          </TouchableOpacity>
          <View style={styles.tabTextContainer}>
            <Animatable.Text animation="fadeInLeft" style={styles.headerTitle}>
              {userData?.name || "Guest User"}
            </Animatable.Text>
            <Animatable.Text
              animation="fadeInLeft"
              delay={300}
              style={styles.headerSubtitle}
            >
              Level {currentLevel.level} | {currentLevel.title}
            </Animatable.Text>
          </View>
          <Animatable.View animation="zoomIn" delay={500} style={styles.avatarWrapper}>
            {userData?.photoURL ? (
              <Image source={{ uri: userData.photoURL }} style={styles.avatar} />
            ) : (
              <Text style={styles.avatarText}>{userInitial}</Text>
            )}
          </Animatable.View>
        </LinearGradient>
      </Animatable.View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* 🔹 Tabs */}
        <Animatable.View animation="fadeInUp" delay={300} style={styles.tabsContainer}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.tabs}>
            {[
              { key: "profile", label: "GAMIFIED PROFILE" },
              { key: "refer", label: "REFERRAL" },
              { key: "badges", label: "ACHIEVEMENTS" },
            ].map((tab, i) => (
              <Animatable.View key={tab.key} animation="bounceIn" delay={i * 150}>
                <TouchableOpacity
                  onPress={() => setActiveTab(tab.key as any)}
                  style={[styles.tabButton, activeTab === tab.key && styles.activeTab]}
                >
                  <Text
                    style={[
                      styles.tabText,
                      activeTab === tab.key && styles.activeTabText,
                    ]}
                  >
                    {tab.label}
                  </Text>
                </TouchableOpacity>
              </Animatable.View>
            ))}
          </ScrollView>
        </Animatable.View>

        {/* 🔹 Content */}
        <View style={styles.content}>
          {activeTab === "profile" && renderProfileTab()}
          {activeTab === "refer" && renderReferralTab()}
          {activeTab === "badges" && renderBadgesTab()}

          {/* Account Options (Always Visible) */}
          <Animatable.View animation="fadeInUp" delay={400} style={[styles.card, { marginTop: 20 }]}>
            <Text style={styles.cardTitle}>Account & Settings</Text>
            <TouchableOpacity style={styles.optionRow} onPress={onAccountSettings}>
              <Settings size={22} color="#004B93" />
              <Text style={styles.optionText}>Account Settings</Text>
              <ChevronRight size={20} color="#9ca3af" style={styles.optionChevron} />
            </TouchableOpacity>

            <TouchableOpacity style={styles.optionRow}>
              <HelpCircle size={22} color="#F59E0B" />
              <Text style={styles.optionText}>Help & Support</Text>
              <ChevronRight size={20} color="#9ca3af" style={styles.optionChevron} />
            </TouchableOpacity>

            <TouchableOpacity style={[styles.optionRow, { borderBottomWidth: 0 }]} onPress={handleLogout}>
              <LogOut size={22} color="#D6001C" />
              <Text style={[styles.optionText, { color: "#D6001C", fontWeight: '700' }]}>Logout</Text>
              <ChevronRight size={20} color="#D6001C" style={styles.optionChevron} />
            </TouchableOpacity>
          </Animatable.View>
        </View>
      </ScrollView>
    </View>
  );
}

// ----------------------------------------------------------------------
// 💅 STYLES (Unchanged)
// ----------------------------------------------------------------------

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#f3f4f6" },
  loader: { flex: 1, justifyContent: "center", alignItems: "center" },
  tabBar: {
    paddingTop: 50,
    paddingBottom: 20,
    paddingHorizontal: 20,
    flexDirection: "row",
    alignItems: "center",
    borderBottomLeftRadius: 25,
    borderBottomRightRadius: 25,
    elevation: 8,
    shadowColor: '#000',
    shadowOpacity: 0.3,
    shadowRadius: 10,
  },
  backButton: { marginRight: 15 },
  tabTextContainer: { flex: 1 },
  headerTitle: { color: "white", fontSize: 22, fontWeight: "800" },
  headerSubtitle: { color: "white", fontSize: 13, opacity: 0.9 },
  avatarWrapper: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: "white",
    justifyContent: "center",
    alignItems: "center",
    overflow: "hidden",
    borderWidth: 2,
    borderColor: '#F59E0B',
  },
  avatar: { width: "100%", height: "100%" },
  avatarText: { fontWeight: "bold", color: "#004B93", fontSize: 18 },
  scroll: { paddingBottom: 50 },
  tabsContainer: { marginVertical: 10, paddingLeft: 20 },
  tabs: { flexDirection: "row" },
  tabButton: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    marginRight: 10,
    borderRadius: 20,
    backgroundColor: "#e5e7eb",
  },
  activeTab: { backgroundColor: "white", borderWidth: 1, borderColor: "#004B93" },
  tabText: { fontSize: 14, color: "#4B5563", fontWeight: '600' },
  activeTabText: { fontWeight: "800", color: "#004B93" },
  content: { paddingHorizontal: 20, marginTop: 10 },
  card: {
    backgroundColor: "#fff",
    padding: 18,
    borderRadius: 18,
    marginBottom: 16,
    shadowColor: "#000",
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 4,
  },
  cardHeader: { flexDirection: "row", alignItems: "center", marginBottom: 12 },
  cardTitle: { fontSize: 18, fontWeight: "800", marginLeft: 8, color: '#1F2937' },
  cardSubtitle: { fontSize: 14, color: "#6b7280", marginTop: 4 },

  // --- Level Card Styles ---
  levelCardWrapper: { borderRadius: 20, overflow: 'hidden', marginBottom: 16, elevation: 8, shadowColor: '#000', shadowOpacity: 0.2, shadowRadius: 10 },
  levelCardGradient: { padding: 25 },
  levelHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  levelText: { color: 'white', fontSize: 16, fontWeight: '700', backgroundColor: 'rgba(255,255,255,0.2)', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  xpBadge: { color: 'white', fontSize: 16, fontWeight: '800' },
  levelTitle: { color: 'white', fontSize: 26, fontWeight: '900', marginBottom: 15 },
  progressContainer: { marginBottom: 15 },
  progressLabel: { color: 'white', fontSize: 14, fontWeight: '600', marginBottom: 4 },
  perksContainer: { backgroundColor: 'rgba(0,0,0,0.1)', borderRadius: 10, padding: 12 },
  perksTitle: { color: 'white', fontSize: 14, fontWeight: '700', marginBottom: 5 },
  perkText: { color: 'white', fontSize: 13, opacity: 0.9 },

  // --- Challenges Styles ---
  challengeList: { marginTop: 8 },
  challengeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#FEE2E2',
  },
  challengeCompleted: { backgroundColor: '#F0FFF0', borderRadius: 8, paddingHorizontal: 8, marginHorizontal: -8, borderBottomWidth: 0 },
  challengeIcon: { fontSize: 22, marginRight: 12 },
  challengeDetails: { flex: 1 },
  challengeTitleText: { fontWeight: '700', color: '#1F2937', fontSize: 15 },
  challengeDescription: { fontSize: 13, color: '#6B7280' },
  challengeProgressRow: { flexDirection: 'row', alignItems: 'center', marginTop: 4 },
  challengeProgressBarWrapper: { flex: 1, marginRight: 10 },
  challengeRewardText: { fontSize: 13, fontWeight: '700', color: '#10B981' },

  // --- Completion Card Styles ---
  completionBadge: { backgroundColor: '#D1FAE5', color: '#059669', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12, fontSize: 14, fontWeight: '700', marginLeft: 'auto' },
  completionItems: { marginTop: 15, flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  completionItem: { width: '48%', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: '#F3F4F6' },
  completionItemLabel: { fontSize: 13, color: '#4B5563' },
  completionItemStatus: { fontSize: 14, fontWeight: '600', color: '#1F2937', marginTop: 2 },
  editProfileButton: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', marginTop: 15, paddingVertical: 10, backgroundColor: '#E0F2F1', borderRadius: 10 },
  editProfileButtonText: { color: '#004B93', fontWeight: '700', marginRight: 5 },

  // --- Referral Styles ---
  referralCodeBox: { padding: 15, borderRadius: 12, marginVertical: 10, alignItems: 'center' },
  referralCodeText: { color: 'white', fontSize: 20, fontWeight: '800', letterSpacing: 1.5 },
  referralInfo: { fontSize: 14, color: '#4B5563', textAlign: 'center', marginBottom: 20 },
  referralStatsRow: { flexDirection: 'row', justifyContent: 'space-around', marginBottom: 20, borderTopWidth: 1, borderBottomWidth: 1, borderColor: '#F3F4F6', paddingVertical: 15 },
  referralStat: { alignItems: 'center' },
  referralStatValue: { fontSize: 22, fontWeight: '800', color: '#1F2937', marginTop: 4 },
  referralStatLabel: { fontSize: 12, color: '#6B7280' },
  buttonRow: { flexDirection: "row", justifyContent: "space-between", marginTop: 10 },
  buttonOutline: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 2,
    borderColor: "#004B93",
    padding: 12,
    borderRadius: 12,
    flex: 1,
    justifyContent: "center",
    marginRight: 10,
  },
  buttonFilled: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#D6001C",
    padding: 12,
    borderRadius: 12,
    flex: 1,
    justifyContent: "center",
  },
  buttonText: { color: "#004B93", marginLeft: 6, fontWeight: '700' },
  buttonTextFilled: { color: "white", marginLeft: 6, fontWeight: '700' },

  // --- Achievements/Badges Styles ---
  badgesGrid: { flexDirection: "row", flexWrap: "wrap", justifyContent: 'flex-start', marginTop: 12 },
  badge: {
    width: "30%",
    alignItems: "center",
    marginHorizontal: "1.5%",
    marginVertical: 8,
    padding: 12,
    borderRadius: 12,
    backgroundColor: "#f9fafb",
    borderWidth: 1,
    borderColor: '#E5E7EB',
    position: 'relative'
  },
  badgeText: { fontSize: 13, textAlign: "center", marginTop: 6, fontWeight: '600', color: '#1F2937' },
  badgeCheck: { position: 'absolute', top: 5, right: 5 },

  // --- Options Row Styles ---
  optionRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 15,
    borderBottomWidth: 1,
    borderBottomColor: "#e5e7eb",
  },
  optionText: { marginLeft: 15, fontSize: 16, color: "#111827", fontWeight: '600' },
  optionChevron: { marginLeft: "auto", opacity: 0.6 },
});