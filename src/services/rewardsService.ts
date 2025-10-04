import firestore, { Timestamp } from '@react-native-firebase/firestore';
import { useEffect, useState } from 'react';

export function listenToUserRewardPoints(
  userId: string,
  onUpdate: (total: number) => void
) {
  return firestore()
    .collection("transactions")
    .where("userId", "==", String(userId))
    .onSnapshot(
      snapshot => {
        let totalPoints = 0;
        snapshot.forEach(doc => {
          const data = doc.data() as any;
          const points = Number(data?.rewardPoints ?? 0);

          if (data.type === "earn") {
            totalPoints += points;
          } else if (data.type === "redeem") {
            totalPoints -= points;
          }
        });
        onUpdate(totalPoints);
      },
      error => {
        console.error("listenToUserRewardPoints error:", error);
        onUpdate(0);
      }
    );
}

export interface Reward {
  id: string;
  title: string;
  description: string;
  pointsRequired: number;
  imageUrl?: string;
  expiryDate: FirebaseFirestoreTypes.Timestamp;
  category?: string;
  isActive: boolean;
}

export const useAvailableRewards = () => {
  const [rewards, setRewards] = useState<Reward[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = firestore()
      .collection("rewardsCatalog")
      .orderBy('expiryDate', 'asc')
      .onSnapshot(
        snapshot => {
          const rewardsData = snapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data(),
          }));
          setRewards(rewardsData as Reward[]);
          setLoading(false);
        },
        error => {
          console.error('Error fetching rewards:', error);
          setLoading(false);
        }
      );

    return () => unsubscribe();
  }, []);

  return { rewards, loading };
};

export async function fetchRewardPoints(scannedCode: string): Promise<number> {
  console.log("[fetchRewardPoints] called with scannedCode:", scannedCode);

  try {
    // ✅ Extract prefix (first 9 chars = Brand+Flavor+Size)
    const prefix = scannedCode.substring(0, 9);
    console.log("[fetchRewardPoints] Decoded prefix for Firestore lookup:", prefix);

    const qrRef = firestore().collection("qr_codes").doc(prefix);
    console.log("[fetchRewardPoints] Firestore ref path:", qrRef.path);

    const qrDoc = await qrRef.get();
    console.log("[fetchRewardPoints] Document exists:", qrDoc.exists);

    if (!qrDoc.exists) {
      console.warn("[fetchRewardPoints] No matching QR Code in Firestore for prefix:", prefix);
      return 0;
    }

    const data = qrDoc.data();
    console.log("[fetchRewardPoints] Raw document data:", data);

    if (!data) {
      console.error("[fetchRewardPoints] Document exists but no fields found.");
      return 0;
    }

    const rewardPoints = data.rewardPoints ?? 0;
    console.log("[fetchRewardPoints] Extracted rewardPoints:", rewardPoints);

    return rewardPoints;
  } catch (error) {
    console.error("[fetchRewardPoints] Error fetching reward points:", error);
    return 0;
  }
}

export async function saveTransaction({
  city,
  pincode,
  productId,
  qrId,
  userId,
  rewardPoints,
}: {
  city?: string;
  pincode?: number;
  productId?: string;
  qrId?: string;
  userId?: string;
  rewardPoints?: number;
}) {
  try {
    console.log("[saveTransaction] Input:", {
      city,
      pincode,
      productId,
      qrId,
      userId,
      rewardPoints,
    });

    if (
      city === undefined ||
      pincode === undefined ||
      productId === undefined ||
      qrId === undefined ||
      userId === undefined ||
      rewardPoints === undefined
    ) {
      throw new Error("One or more fields are undefined");
    }

    await firestore().collection("transactions").add({
      userId,
      productId,
      qrId,
      rewardPoints,
      redeemedAt: firestore.FieldValue.serverTimestamp(),
      type: "earn",   // ✅ new field
    });
    console.log("Transaction saved ✅");
  } catch (error) {
    console.error("Error saving transaction:", error);
  }
}

export async function updateUserPoints(userId: string, rewardPoints: number) {
  try {
    const userRef = firestore().collection("users").doc(userId);

    await userRef.set(
      {
        totalPoints: firestore.FieldValue.increment(rewardPoints),
        lastScanAt: new Date().toISOString(),
      },
      { merge: true }
    );

    console.log("User points updated ✅");
  } catch (error) {
    console.error("Error updating user points:", error);
  }
}

export async function fetchUserData(userId: string) {
  try {
    const doc = await firestore().collection("users").doc(userId).get();
    if (!doc.exists) throw new Error("User not found");
    return doc.data();
  } catch (error) {
    console.error("Error fetching user data:", error);
    return null;
  }
}

