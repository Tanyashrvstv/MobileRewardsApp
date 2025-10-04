import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  Alert,
} from "react-native";
import LinearGradient from "react-native-linear-gradient";
import auth from "@react-native-firebase/auth";
import firestore from "@react-native-firebase/firestore";
import { GoogleSignin } from "@react-native-google-signin/google-signin";
import { Gift, Star, Sparkles } from "lucide-react-native";
import * as Animatable from "react-native-animatable";
import Icon from "react-native-vector-icons/FontAwesome";

interface SplashScreenProps {
  onSignIn: () => void;
}

export function SplashScreen({ onSignIn }: SplashScreenProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [isSignUp, setIsSignUp] = useState(false);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  // 🔹 OTP State
  const [confirmation, setConfirmation] = useState<any>(null);
  const [otp, setOtp] = useState("");

  const handleEmailAuth = async () => {
    if (!email || !password) {
      alert("Please enter email and password");
      return;
    }

    if (isSignUp) {
      if (!name || !phone) {
        alert("Please enter name and phone number");
        return;
      }
      if (password !== confirmPassword) {
        alert("Passwords do not match");
        return;
      }
    }

    setIsLoading(true);
    try {
      let userCredential;
      if (isSignUp) {
        // 🔹 Sign Up
        userCredential = await auth().createUserWithEmailAndPassword(
          email.trim(),
          password
        );

        await userCredential.user.updateProfile({ displayName: name });

        await firestore().collection("users").doc(userCredential.user.uid).set({
          uid: userCredential.user.uid,
          name,
          phone,
          email: email.trim(),
          createdAt: firestore.FieldValue.serverTimestamp(),
        });

        await userCredential.user.sendEmailVerification();
        Alert.alert(
          "Account created!",
          "Please verify your email before signing in."
        );
        setIsSignUp(false);
        return;
      } else {
        // 🔹 Sign In
        userCredential = await auth().signInWithEmailAndPassword(
          email.trim(),
          password
        );

        if (!userCredential.user.emailVerified) {
          Alert.alert("Verify Email", "Please verify your email before signing in.");
          await auth().signOut();
          return;
        }
      }

      onSignIn();
    } catch (e: any) {
      console.error("Auth error:", e);
      alert(e.message || "Something went wrong");
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    try {
      await GoogleSignin.hasPlayServices();
      const { idToken } = await GoogleSignin.signIn();
      const googleCredential = auth.GoogleAuthProvider.credential(idToken);
      const userCredential = await auth().signInWithCredential(
        googleCredential
      );

      if (userCredential.additionalUserInfo?.isNewUser) {
        await firestore()
          .collection("users")
          .doc(userCredential.user.uid)
          .set({
            uid: userCredential.user.uid,
            name: userCredential.user.displayName,
            email: userCredential.user.email,
            createdAt: firestore.FieldValue.serverTimestamp(),
          });
      }

      onSignIn();
    } catch (e: any) {
      console.error("Google sign-in error:", e.message);
      alert(e.message);
    }
  };

  const handleAppleSignIn = () => {
    alert("Apple Sign-In not yet implemented");
  };

  return (
    <LinearGradient
      colors={["#3b82f6", "#de3e4e", "#fdecec"]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={{ flex: 1 }}
    >
      <View style={styles.container}>
        {/* Logo */}
        <Animatable.View
          animation="bounceIn"
          duration={1500}
          style={styles.logoContainer}
        >
          <LinearGradient
            colors={["#3b82f6", "#de3e4e"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.logoGradient}
          >
            <Gift size={40} color="white" />
          </LinearGradient>

          {/* Animated Sparkles & Stars */}
          <Animatable.View
            animation="swing"
            iterationCount="infinite"
            duration={4000}
            style={styles.sparkleAnim}
          >
            <Sparkles size={24} color="#60a5fa" />
          </Animatable.View>

          <Animatable.View
            animation="pulse"
            iterationCount="infinite"
            duration={2000}
            style={styles.starAnim}
          >
            <Star size={20} color="#fca5a5" />
          </Animatable.View>
        </Animatable.View>

        {/* Title */}
        <Animatable.Text animation="fadeInDown" style={styles.title}>
          RewardHub
        </Animatable.Text>

        <Animatable.Text
          animation="fadeInUp"
          delay={600}
          style={styles.subtitle}
        >
          Earn rewards, unlock amazing prizes!
        </Animatable.Text>

        {/* Auth Card */}
        <Animatable.View animation="fadeInUp" delay={800} style={styles.card}>
          <Text style={styles.cardTitle}>
            {isSignUp ? "Create Account" : "Welcome Back"}
          </Text>

          {isSignUp && (
            <>
              <TextInput
                placeholder="Full Name"
                value={name}
                onChangeText={setName}
                style={styles.input}
                placeholderTextColor="#6b7280"
              />
              <TextInput
                placeholder="Phone Number"
                value={phone}
                onChangeText={setPhone}
                style={styles.input}
                keyboardType="phone-pad"
                maxLength={10}
                placeholderTextColor="#6b7280"
              />

              {/* 🔹 Send OTP Button */}
              {phone.length === 10 && !confirmation && (
                <TouchableOpacity
                  style={styles.otpButton}
                  onPress={async () => {
                    try {
                      const confirmationResult = await auth().signInWithPhoneNumber(
                        `+91${phone}`
                      );
                      setConfirmation(confirmationResult);
                      alert("OTP sent to your phone");
                    } catch (err) {
                      console.error("OTP error", err);
                      alert("Failed to send OTP");
                    }
                  }}
                >
                  <Text style={styles.otpButtonText}>Send OTP</Text>
                </TouchableOpacity>
              )}

              {/* 🔹 OTP Input + Verify Button */}
              {confirmation && (
                <>
                  <TextInput
                    placeholder="Enter OTP"
                    style={styles.input}
                    keyboardType="numeric"
                    maxLength={6}
                    value={otp}
                    onChangeText={setOtp}
                    placeholderTextColor="#6b7280"
                  />
                  <TouchableOpacity
                    style={styles.otpButton}
                    onPress={async () => {
                      try {
                        await confirmation.confirm(otp);
                        alert("Phone verified ✅");
                        setConfirmation(null);
                        setOtp("");
                      } catch (err) {
                        console.error("OTP verify error", err);
                        alert("Invalid OTP");
                      }
                    }}
                  >
                    <Text style={styles.otpButtonText}>Verify OTP</Text>
                  </TouchableOpacity>
                </>
              )}
            </>
          )}

          {/* Email */}
          <TextInput
            placeholder="Email"
            value={email}
            onChangeText={setEmail}
            style={styles.input}
            keyboardType="email-address"
            autoCapitalize="none"
            placeholderTextColor="#6b7280"
          />

          {/* Password */}
          <TextInput
            placeholder="Password"
            value={password}
            onChangeText={setPassword}
            style={styles.input}
            secureTextEntry={!showPassword}
            placeholderTextColor="#6b7280"
          />

          {/* 🔹 Checkbox only in Sign In mode */}
          {!isSignUp && (
            <TouchableOpacity
              style={styles.checkboxRow}
              onPress={() => setShowPassword(!showPassword)}
            >
              <View
                style={[styles.checkbox, showPassword && styles.checkboxChecked]}
              />
              <Text style={styles.checkboxLabel}>
                {showPassword ? "Hide Password" : "Show Password"}
              </Text>
            </TouchableOpacity>
          )}

          {/* Confirm Password for Sign Up */}
          {isSignUp && (
            <TextInput
              placeholder="Confirm Password"
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              style={styles.input}
              secureTextEntry
              placeholderTextColor="#6b7280"
            />
          )}

          {/* Submit Button */}
          <TouchableOpacity
            style={styles.button}
            onPress={handleEmailAuth}
            disabled={isLoading}
          >
            <LinearGradient
              colors={["#3b82f6", "#de3e4e", "#fdecec"]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.gradientButton}
            >
              {isLoading ? (
                <ActivityIndicator color="white" />
              ) : (
                <Text style={styles.buttonText}>
                  {isSignUp ? "Sign Up" : "Sign In"}
                </Text>
              )}
            </LinearGradient>
          </TouchableOpacity>

          {/* Switch Sign In / Sign Up */}
          <TouchableOpacity onPress={() => setIsSignUp(!isSignUp)}>
            <Text style={styles.switchText}>
              {isSignUp
                ? "Already have an account? Sign In"
                : "New here? Sign Up"}
            </Text>
          </TouchableOpacity>

          {/* Social Login Row */}
          <View style={styles.socialRow}>
            <TouchableOpacity
              style={[styles.socialFab, { backgroundColor: "#ef4444" }]}
              onPress={handleGoogleSignIn}
            >
              <Icon name="google" size={20} color="white" />
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.socialFab, { backgroundColor: "#000" }]}
              onPress={handleAppleSignIn}
            >
              <Icon name="apple" size={22} color="white" />
            </TouchableOpacity>
          </View>
        </Animatable.View>
      </View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: "center", alignItems: "center", padding: 20 },
  logoContainer: { position: "relative", marginBottom: 20 },
  logoGradient: {
    width: 90,
    height: 90,
    borderRadius: 45,
    justifyContent: "center",
    alignItems: "center",
  },
  sparkleAnim: { position: "absolute", top: -10, right: -10 },
  starAnim: { position: "absolute", bottom: -5, left: -15 },
  title: { fontSize: 32, fontWeight: "bold", textAlign: "center", color: "#fff" },
  subtitle: { fontSize: 16, textAlign: "center", color: "#e5e7eb", marginBottom: 20 },
  card: {
    width: "100%",
    backgroundColor: "rgba(255,255,255,0.95)",
    borderRadius: 16,
    padding: 20,
    shadowColor: "#000",
    shadowOpacity: 0.2,
    shadowRadius: 8,
    marginBottom: 20,
  },
  cardTitle: { fontSize: 20, fontWeight: "bold", textAlign: "center", marginBottom: 16 },
  input: {
    width: "100%",
    borderWidth: 1,
    borderColor: "#e5e7eb",
    borderRadius: 8,
    padding: 12,
    marginBottom: 12,
    backgroundColor: "#f9fafb",
    color: "#111827",
  },
  button: { marginBottom: 12, borderRadius: 8, overflow: "hidden" },
  gradientButton: { padding: 14, alignItems: "center", borderRadius: 8 },
  buttonText: { color: "white", fontWeight: "bold" },
  switchText: { textAlign: "center", color: "#2563eb", marginBottom: 12 },
  socialRow: { flexDirection: "row", justifyContent: "center", gap: 16 },
  socialFab: {
    width: 50,
    height: 50,
    borderRadius: 25,
    justifyContent: "center",
    alignItems: "center",
    elevation: 4,
  },
  checkboxRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
  },
  checkbox: {
    width: 18,
    height: 18,
    borderWidth: 1,
    borderColor: "#6b7280",
    marginRight: 8,
    borderRadius: 4,
    backgroundColor: "white",
  },
  checkboxChecked: {
    backgroundColor: "#3b82f6",
    borderColor: "#3b82f6",
  },
  checkboxLabel: { fontSize: 14, color: "#374151" },
  otpButton: {
    backgroundColor: "#3b82f6",
    padding: 10,
    borderRadius: 8,
    marginBottom: 12,
    alignItems: "center",
  },
  otpButtonText: { color: "#fff", fontWeight: "bold" },
});
