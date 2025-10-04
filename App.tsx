// App.tsx
import React, { useState, useEffect } from "react";
import { View, StyleSheet, ActivityIndicator } from "react-native";
import { GoogleSignin } from "@react-native-google-signin/google-signin";
import LinearGradient from "react-native-linear-gradient";
import auth from "@react-native-firebase/auth";
import firestore from "@react-native-firebase/firestore";
import Toast from "react-native-toast-message";

import { SplashScreen } from "./src/screens/SplashScreen";
import { UserDetailsScreen } from "./src/screens/UserDetailsScreen";
import { RewardsScreen } from "./src/screens/RewardsScreen";
import { QRScannerScreen } from "./src/screens/QRScannerScreen";
import { UserProfileScreen } from "./src/screens/UserProfileScreen";
import { InstagramFeedScreen } from "./src/screens/InstagramFeedScreen";
import { AccountSettingsScreen } from "./src/screens/AccountSettingsScreen"; // ✅ import

export default function App() {
  const [currentScreen, setCurrentScreen] = useState("loading"); // start with loading
  const [userData, setUserData] = useState<any>(null);

  useEffect(() => {
    GoogleSignin.configure({
      webClientId:
        "117653052133-itdaqlej9spdpgbtjb4lqpiuihkjeftd.apps.googleusercontent.com",
    });

    // 🔹 Listen for Firebase auth state changes
    const subscriber = auth().onAuthStateChanged(async (usr) => {
      if (usr && usr.emailVerified) {
        try {
          const doc = await firestore().collection("users").doc(usr.uid).get();
          if (!doc.exists) {
            setCurrentScreen("userDetails");
          } else {
            setUserData(doc.data());
            setCurrentScreen("rewards");
          }
        } catch (err) {
          console.error("Firestore check error:", err);
          setCurrentScreen("splash");
        }
      } else {
        setCurrentScreen("splash");
      }
    });

    return subscriber;
  }, []);

  // 🔹 Explicit re-check after sign in
  const handleSignIn = async () => {
    const user = auth().currentUser;
    if (user && user.emailVerified) {
      try {
        // Check if this is first sign-in
        const isFirstSignIn =
          user.metadata.creationTime === user.metadata.lastSignInTime;

        if (isFirstSignIn) {
          setCurrentScreen("userDetails");
          return;
        }

        // Otherwise, verify Firestore document
        const doc = await firestore()
          .collection("users")
          .doc(user.uid)
          .get({ source: "server" });

        if (!doc.exists) {
          setCurrentScreen("userDetails");
        } else {
          setUserData(doc.data());
          setCurrentScreen("rewards");
        }
      } catch (err) {
        console.error("Post sign-in Firestore check error:", err);
      }
    } else {
      setCurrentScreen("splash");
    }
  };


  let ScreenComponent;
  switch (currentScreen) {
    case "loading":
      ScreenComponent = (
        <View style={styles.center}>
          <ActivityIndicator size="large" color="#fff" />
        </View>
      );
      break;
    case "splash":
      ScreenComponent = <SplashScreen onSignIn={handleSignIn} />;
      break;
    case "userDetails":
      ScreenComponent = (
        <UserDetailsScreen
          onSubmit={(data) => {
            setUserData(data);
            setCurrentScreen("rewards");
          }}
        />
      );
      break;
    case "rewards":
      ScreenComponent = (
        <RewardsScreen
          rewardPoints={0}
          userData={userData}
          streakData={{ currentStreak: 0, multiplier: 1 }}
          onScanQR={() => setCurrentScreen("scanner")}
          onProfile={() => setCurrentScreen("profile")}
          currentBottomScreen="rewards"
          isLuxeUnlocked={true}
          onNavigateBottom={(screen) => {
            switch (screen) {
              case "feed":
                setCurrentScreen("instagram");
                break;
              case "profile":
                setCurrentScreen("profile");
                break;
              case "luxeItems":
                setCurrentScreen("luxeItems");
                break;
              case "rewards":
                setCurrentScreen("rewards");
                break;
              default:
                setCurrentScreen("rewards");
            }
          }}
        />
      );
      break;
    case "profile":
      ScreenComponent = (
        <UserProfileScreen
          userData={userData}
          onBack={() => setCurrentScreen("rewards")}
          // 🔹 Navigate to AccountSettingsScreen
          onAccountSettings={() => setCurrentScreen("accountSettings")}
        />
      );
      break;
    case "accountSettings": // ✅ new case
      ScreenComponent = (
        <AccountSettingsScreen
          onBack={() => setCurrentScreen("profile")}
        />
      );
      break;
    case "scanner":
      ScreenComponent = (
        <QRScannerScreen
          streakMultiplier={1}
          onScanComplete={() => setCurrentScreen("rewards")}
          onBack={() => setCurrentScreen("rewards")}
        />
      );
      break;
    case "instagram":
      ScreenComponent = (
        <InstagramFeedScreen onBack={() => setCurrentScreen("profile")} />
      );
      break;
    default:
      ScreenComponent = <SplashScreen onSignIn={handleSignIn} />;
  }

  return (
    <>
      <LinearGradient
        colors={["#4c669f", "#3b5998", "#192f6a"]}
        style={styles.gradient}
      >
        <View style={styles.container}>{ScreenComponent}</View>
      </LinearGradient>
      <Toast />
    </>
  );
}

const styles = StyleSheet.create({
  gradient: { flex: 1 },
  container: { flex: 1, justifyContent: "center" },
  center: { flex: 1, justifyContent: "center", alignItems: "center" },
});
