// src/screens/InstagramFeedScreen.tsx
import React from "react";
import { View, StyleSheet } from "react-native";
import { WebView } from "react-native-webview";

export function InstagramFeedScreen() {
  return (
    <View style={styles.container}>
      <WebView
        source={{ uri: "https://www.instagram.com/pepsico/" }}
        style={{ flex: 1 }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
});
