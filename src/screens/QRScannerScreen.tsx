import React, { useState } from "react";
import { View, Text, StyleSheet, Pressable } from "react-native";
import { Camera, CameraType } from "react-native-camera-kit";
import { ArrowLeft } from "lucide-react-native";
import Toast from "react-native-toast-message";
import auth from "@react-native-firebase/auth";

// ✅ Import your services from rewardsService.ts
import {
  fetchRewardPoints,
  saveTransaction,
  updateUserPoints,
  fetchUserData,
} from "../services/rewardsService";

export function QRScannerScreen({ onScanComplete, onBack }: any) {
  const [scanned, setScanned] = useState(false);
  const userId = auth().currentUser?.uid; // ✅ real Firebase UID

  const handleQR = async (event: any) => {
    if (scanned) return;
    const scannedCode = event?.nativeEvent?.codeStringValue;
    if (!scannedCode) return;

    setScanned(true);

    try {
      // Step 1: Fetch reward points from qr_codes
      const rewardPoints = await fetchRewardPoints(scannedCode);

      // Step 2: Fetch user profile (city, pincode, etc.)
      const userData = await fetchUserData(userId!);
      if (!userData) throw new Error("User profile missing");

      // Step 3: Save transaction
      await saveTransaction({
        city: "Bangalore",
        pincode: userData.pincode,
        productId: "PROD003", // TODO: map dynamically if needed
        qrId: scannedCode,
        userId: userId!,
        rewardPoints,
      });

      // Step 4: Update total user points
      await updateUserPoints(userId!, rewardPoints);

      Toast.show({
        type: "success",
        text1: `+${rewardPoints} points earned!`,
        text2: `Code: ${scannedCode}`,
      });

      onScanComplete(scannedCode);
    } catch (err) {
      Toast.show({
        type: "error",
        text1: "Error processing QR",
        text2: String(err),
      });
      setScanned(false); // allow retry if error
    }
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Pressable onPress={onBack} style={styles.backButton}>
          <ArrowLeft color="white" size={22} />
        </Pressable>
        <Text style={styles.headerText}>QR Scanner</Text>
        <View style={{ width: 24 }} />
      </View>

      {/* Camera (QR + Barcodes) */}
      <Camera
        style={{ flex: 1 }}
        cameraType={CameraType.Back}
        scanBarcode={true} // ✅ required for QR scanning in camera-kit
        onReadCode={handleQR}
        showFrame={true}
        frameColor="white"
        laserColor="red"
      />

      {/* Rescan button */}
      {scanned && (
        <Pressable onPress={() => setScanned(false)} style={styles.rescanButton}>
          <Text style={styles.rescanText}>Scan Again</Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "black" },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 12,
    backgroundColor: "rgba(0,0,0,0.6)",
    zIndex: 10,
  },
  backButton: { padding: 6 },
  headerText: { color: "white", fontSize: 18, fontWeight: "bold" },
  rescanButton: {
    backgroundColor: "white",
    padding: 12,
    borderRadius: 8,
    alignItems: "center",
    margin: 16,
  },
  rescanText: {
    fontSize: 16,
    fontWeight: "bold",
    color: "black",
  },
});
