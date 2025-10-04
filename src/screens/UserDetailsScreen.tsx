import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from "react-native";
import LinearGradient from "react-native-linear-gradient";
import firestore from "@react-native-firebase/firestore";
import auth from "@react-native-firebase/auth";

export function UserDetailsScreen({ onSubmit }: any) {
  const [dob, setDob] = useState("");
  const [gender, setGender] = useState("");
  const [pincode, setPincode] = useState("");
  const [city, setCity] = useState("");
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [loadingCity, setLoadingCity] = useState(false);
  const [fetchingSuggestions, setFetchingSuggestions] = useState(false);

  // Fetch city name automatically from pincode
  useEffect(() => {
    if (pincode.length === 6) fetchCityFromPincode(pincode);
  }, [pincode]);

  const fetchCityFromPincode = async (code: string) => {
    try {
      setLoadingCity(true);
      const res = await fetch(`https://api.postalpincode.in/pincode/${code}`);
      const data = await res.json();
      if (data && data[0].Status === "Success") {
        const post = data[0].PostOffice?.[0];
        const detectedCity = post?.District || post?.Region;
        if (detectedCity) setCity(detectedCity);
      } else {
        Alert.alert("Invalid Pincode", "No city found for this pincode.");
      }
    } catch (e) {
      console.error("City lookup failed:", e);
    } finally {
      setLoadingCity(false);
    }
  };

  // Fetch dynamic city suggestions as user types
  useEffect(() => {
    const delayDebounce = setTimeout(() => {
      if (city.length >= 2) fetchCitySuggestions(city);
      else setSuggestions([]);
    }, 400);
    return () => clearTimeout(delayDebounce);
  }, [city]);

  const fetchCitySuggestions = async (query: string) => {
    try {
      setFetchingSuggestions(true);
      const res = await fetch(
        `https://geocode.maps.co/search?city=${encodeURIComponent(
          query
        )}&country=India`
      );
      const data = await res.json();
      if (Array.isArray(data)) {
        const uniqueCities = [
          ...new Set(
            data
              .map((d) => d.display_name.split(",")[0])
              .filter((n) => n && n.length < 40)
          ),
        ];
        setSuggestions(uniqueCities.slice(0, 8));
      }
    } catch (e) {
      console.error("City suggestions failed:", e);
    } finally {
      setFetchingSuggestions(false);
    }
  };

  const handleSubmit = async () => {
    if (!dob || !gender || !pincode || !city) {
      Alert.alert("Please fill in all fields");
      return;
    }
    if (pincode.length !== 6) {
      Alert.alert("Invalid Pincode", "Enter a valid 6-digit pincode");
      return;
    }
    const user = auth().currentUser;
    if (!user) {
      Alert.alert("User not signed in");
      return;
    }

    try {
      await firestore().collection("users").doc(user.uid).set(
        {
          dob,
          gender,
          pincode,
          city,
          updatedAt: firestore.FieldValue.serverTimestamp(),
        },
        { merge: true }
      );
      Alert.alert("Profile Saved", "Your details have been updated!");
      onSubmit({ dob, gender, pincode, city });
    } catch (e) {
      console.error("Firestore save error:", e);
      Alert.alert("Error", "Unable to save details. Please try again.");
    }
  };

  return (
    <LinearGradient
      colors={["#3b82f6", "#9333ea", "#ef4444"]}
      className="flex-1"
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        className="flex-1"
      >
        <ScrollView contentContainerStyle={{ padding: 24 }}>
          {/* Header */}
          <View className="mt-16 mb-8">
            <Text className="text-white text-3xl font-bold text-center">
              Welcome! 🎉
            </Text>
            <Text className="text-white/80 text-lg text-center">
              Let's get to know you better
            </Text>
          </View>

          {/* Form Card */}
          <View className="bg-white/20 backdrop-blur-sm rounded-2xl p-6 mb-6">
            <Text className="text-xl font-bold text-white mb-6">Your Details</Text>

            {/* DOB */}
            <View className="mb-4">
              <Text className="text-white font-medium mb-2">Date of Birth</Text>
              <TextInput
                placeholder="YYYY-MM-DD"
                placeholderTextColor="rgba(255,255,255,0.5)"
                value={dob}
                onChangeText={setDob}
                className="w-full p-4 rounded-xl bg-white/20 text-white border border-white/30"
              />
            </View>

            {/* Gender */}
            <View className="mb-4">
              <Text className="text-white font-medium mb-2">Gender</Text>
              <View className="flex-row justify-between">
                {["male", "female", "other"].map((g) => (
                  <TouchableOpacity
                    key={g}
                    onPress={() => setGender(g)}
                    className={`flex-1 mx-1 p-4 rounded-xl border-2 ${
                      gender === g
                        ? "bg-white/30 border-white"
                        : "bg-white/10 border-white/30"
                    }`}
                  >
                    <Text className="text-white text-center font-medium capitalize">
                      {g === "male"
                        ? "👨 Male"
                        : g === "female"
                        ? "👩 Female"
                        : "🌈 Other"}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* City */}
            <View className="mb-4">
              <Text className="text-white font-medium mb-2">
                City{" "}
                {loadingCity
                  ? "(detecting...)"
                  : fetchingSuggestions
                  ? "(loading...)"
                  : ""}
              </Text>
              <TextInput
                placeholder="Type your city"
                placeholderTextColor="rgba(255,255,255,0.5)"
                value={city}
                onChangeText={setCity}
                className="w-full p-4 rounded-xl bg-white/20 text-white border border-white/30"
              />
              {suggestions.length > 0 && (
                <FlatList
                  data={suggestions}
                  keyExtractor={(item) => item}
                  style={{
                    backgroundColor: "rgba(255,255,255,0.15)",
                    borderRadius: 10,
                    marginTop: 6,
                    maxHeight: 150,
                  }}
                  renderItem={({ item }) => (
                    <TouchableOpacity
                      onPress={() => {
                        setCity(item);
                        setSuggestions([]);
                      }}
                      style={{
                        paddingVertical: 10,
                        paddingHorizontal: 12,
                        borderBottomWidth: 0.5,
                        borderColor: "rgba(255,255,255,0.2)",
                      }}
                    >
                      <Text style={{ color: "white", fontSize: 16 }}>{item}</Text>
                    </TouchableOpacity>
                  )}
                />
              )}
            </View>

            {/* Pincode */}
            <View className="mb-4">
              <Text className="text-white font-medium mb-2">Pincode</Text>
              <TextInput
                placeholder="Enter your 6-digit pincode"
                placeholderTextColor="rgba(255,255,255,0.5)"
                value={pincode}
                onChangeText={(val) => setPincode(val.replace(/\D/g, "").slice(0, 6))}
                keyboardType="numeric"
                maxLength={6}
                className="w-full p-4 rounded-xl bg-white/20 text-white border border-white/30"
              />
            </View>
          </View>

          {/* Info */}
          <View className="bg-white/10 rounded-2xl p-4 mb-6">
            <Text className="text-white font-bold mb-2">
              🔐 Why we need this info
            </Text>
            <Text className="text-white/80 text-sm">
              • Personalize your rewards experience{"\n"}
              • Show offers near your location{"\n"}
              • Ensure age-appropriate content{"\n"}
              • Improve the app experience
            </Text>
          </View>

          {/* Submit */}
          <TouchableOpacity
            onPress={handleSubmit}
            className="w-full bg-white py-4 rounded-2xl mb-4"
            activeOpacity={0.8}
          >
            <Text className="text-purple-600 font-bold text-lg text-center">
              Continue to Rewards! 🚀
            </Text>
          </TouchableOpacity>

          <Text className="text-white/60 text-xs text-center mb-8">
            Your information is secure and will never be shared with third parties.
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </LinearGradient>
  );
}
