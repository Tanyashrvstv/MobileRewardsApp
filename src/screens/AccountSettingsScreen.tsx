import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  Alert,
  ScrollView,
} from "react-native";
import { ArrowLeft, Save } from "lucide-react-native";
import LinearGradient from "react-native-linear-gradient";
import DateTimePicker from "@react-native-community/datetimepicker";
import { Picker } from "@react-native-picker/picker";
import firestore from "@react-native-firebase/firestore";
import auth from "@react-native-firebase/auth";

import { UserData } from "../App";

interface Props {
  onBack: () => void;
}

export function AccountSettingsScreen({ onBack }: Props) {
  const [formData, setFormData] = useState<UserData>({
    dob: "",
    gender: "",
    pincode: "",
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showDatePicker, setShowDatePicker] = useState(false);

  // 🔹 Fetch existing data
  useEffect(() => {
    const fetchData = async () => {
      const user = auth().currentUser;
      if (!user) return;
      try {
        const doc = await firestore().collection("users").doc(user.uid).get();
        if (doc.exists) {
          setFormData(doc.data() as UserData);
        }
      } catch (err) {
        console.error("Error fetching user:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  // 🔹 Save updates to Firestore
  const handleSave = async () => {
    if (!formData.dob || !formData.gender || !formData.pincode) {
      Alert.alert("Missing Info", "Please fill all fields");
      return;
    }
    setSaving(true);
    try {
      const user = auth().currentUser;
      if (!user) return;
      await firestore().collection("users").doc(user.uid).update({
        dob: formData.dob,
        gender: formData.gender,
        pincode: formData.pincode,
        updatedAt: firestore.FieldValue.serverTimestamp(),
      });
      Alert.alert("✅ Saved", "Your details have been updated!");
      onBack();
    } catch (err) {
      console.error("Save error:", err);
      Alert.alert("Error", "Failed to update details");
    } finally {
      setSaving(false);
    }
  };

  const onDateChange = (event: any, selectedDate?: Date) => {
    setShowDatePicker(false);
    if (selectedDate) {
      const day = String(selectedDate.getDate()).padStart(2, "0");
      const month = String(selectedDate.getMonth() + 1).padStart(2, "0");
      const year = selectedDate.getFullYear();
      setFormData((prev) => ({ ...prev, dob: `${day}-${month}-${year}` }));
    }
  };

  if (loading) {
    return (
      <View style={styles.loader}>
        <ActivityIndicator size="large" color="#004B93" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* 🔹 Gradient Header */}
      <LinearGradient
        colors={["#004B93", "#D6001C"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.header}
      >
        <TouchableOpacity onPress={onBack}>
          <ArrowLeft color="white" size={24} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Account Settings</Text>
        <View style={{ width: 24 }} />
      </LinearGradient>

      {/* 🔹 Form */}
      <ScrollView contentContainerStyle={styles.form}>
        <Text style={styles.label}>Date of Birth</Text>
        <TouchableOpacity
          style={styles.input}
          onPress={() => setShowDatePicker(true)}
        >
          <Text>{formData.dob || "Select DOB"}</Text>
        </TouchableOpacity>
        {showDatePicker && (
          <DateTimePicker
            value={new Date()}
            mode="date"
            display="calendar"
            onChange={onDateChange}
            maximumDate={new Date()}
          />
        )}

        <Text style={styles.label}>Gender</Text>
        <View style={styles.pickerWrapper}>
          <Picker
            selectedValue={formData.gender}
            onValueChange={(value) =>
              setFormData((prev) => ({ ...prev, gender: value }))
            }
          >
            <Picker.Item label="Select Gender" value="" />
            <Picker.Item label="Male" value="Male" />
            <Picker.Item label="Female" value="Female" />
            <Picker.Item label="Other" value="Other" />
          </Picker>
        </View>

        <Text style={styles.label}>Pincode</Text>
        <TextInput
          style={styles.input}
          value={formData.pincode}
          keyboardType="numeric"
          maxLength={6}
          placeholder="Enter your pincode"
          onChangeText={(value) =>
            setFormData((prev) => ({ ...prev, pincode: value }))
          }
        />

        <TouchableOpacity
          style={styles.saveButton}
          onPress={handleSave}
          disabled={saving}
        >
          <LinearGradient
            colors={["#004B93", "#D6001C"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.saveGradient}
          >
            {saving ? (
              <ActivityIndicator color="white" />
            ) : (
              <>
                <Save color="white" size={18} />
                <Text style={styles.saveText}>Save Changes</Text>
              </>
            )}
          </LinearGradient>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#f9fafb" },
  loader: { flex: 1, justifyContent: "center", alignItems: "center" },
  header: {
    paddingTop: 40,
    paddingBottom: 16,
    paddingHorizontal: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
    elevation: 6,
  },
  headerTitle: { color: "white", fontSize: 18, fontWeight: "bold" },
  form: { padding: 16 },
  label: { marginTop: 12, fontWeight: "600", color: "#374151" },
  input: {
    borderWidth: 1,
    borderColor: "#ccc",
    borderRadius: 8,
    padding: 12,
    marginTop: 6,
    backgroundColor: "white",
  },
  pickerWrapper: {
    borderWidth: 1,
    borderColor: "#ccc",
    borderRadius: 8,
    marginTop: 6,
    backgroundColor: "white",
  },
  saveButton: { marginTop: 20 },
  saveGradient: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    padding: 14,
    borderRadius: 8,
  },
  saveText: {
    color: "white",
    fontWeight: "600",
    marginLeft: 6,
  },
});
