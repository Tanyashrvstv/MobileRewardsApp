import React from "react";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { MotiView } from "moti";
import { Home, Instagram, Crown, User, Lock } from "lucide-react-native";

interface BottomNavigationProps {
  currentScreen: "rewards" | "feed" | "luxeItems" | "profile";
  onNavigate: (screen: "rewards" | "feed" | "luxeItems" | "profile") => void;
  isLuxeUnlocked: boolean;
}

export function BottomNavigation({
  currentScreen,
  onNavigate,
  isLuxeUnlocked,
}: BottomNavigationProps) {
  const navItems = [
    { id: "rewards" as const, label: "Home", icon: Home, enabled: true },
    { id: "feed" as const, label: "Feed", icon: Instagram, enabled: true },
    {
      id: "luxeItems" as const,
      label: "Luxe",
      icon: isLuxeUnlocked ? Crown : Lock,
      enabled: isLuxeUnlocked,
    },
    { id: "profile" as const, label: "Profile", icon: User, enabled: true },
  ];

  return (
    <MotiView
      from={{ translateY: 100 }}
      animate={{ translateY: 0 }}
      transition={{ type: "timing", duration: 500 }}
      style={styles.container}
    >
      <View style={styles.row}>
        {navItems.map((item) => {
          const IconComponent = item.icon;
          const isActive = currentScreen === item.id;
          const isDisabled = !item.enabled;

          return (
            <TouchableOpacity
              key={item.id}
              style={[
                styles.button,
                isActive && styles.activeButton,
                isDisabled && styles.disabledButton,
              ]}
              disabled={isDisabled}
              onPress={() => item.enabled && onNavigate(item.id)}
            >
              <View style={styles.iconWrapper}>
                <IconComponent
                  size={22}
                  color={
                    isActive
                      ? "#2563eb"
                      : isDisabled
                      ? "#d1d5db"
                      : "#4b5563"
                  }
                />
                {item.id === "luxeItems" && isLuxeUnlocked && (
                  <MotiView
                    from={{ scale: 1 }}
                    animate={{ scale: [1, 1.2, 1] }}
                    transition={{ duration: 2000, loop: true }}
                    style={styles.badge}
                  >
                    <Text style={styles.badgeText}>✨</Text>
                  </MotiView>
                )}
              </View>
              <Text
                style={[
                  styles.label,
                  isActive && styles.activeLabel,
                  isDisabled && styles.disabledLabel,
                ]}
              >
                {item.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </MotiView>
  );
}

const styles = StyleSheet.create({
  container: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: "#fff",
    borderTopWidth: 1,
    borderColor: "#e5e7eb",
    shadowColor: "#000",
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 6,
    paddingVertical: 10,
  },
  row: {
    flexDirection: "row",
    justifyContent: "space-around",
    alignItems: "center",
  },
  button: {
    alignItems: "center",
    padding: 6,
  },
  activeButton: {
    backgroundColor: "#eff6ff",
    borderRadius: 8,
  },
  disabledButton: {
    opacity: 0.5,
  },
  iconWrapper: {
    position: "relative",
  },
  badge: {
    position: "absolute",
    top: -6,
    right: -10,
    backgroundColor: "#facc15",
    borderRadius: 8,
    paddingHorizontal: 4,
    paddingVertical: 1,
  },
  badgeText: {
    fontSize: 10,
    color: "#fff",
    fontWeight: "bold",
  },
  label: {
    fontSize: 12,
    marginTop: 2,
    color: "#4b5563",
  },
  activeLabel: {
    color: "#2563eb",
    fontWeight: "600",
  },
  disabledLabel: {
    color: "#d1d5db",
  },
});
