import { Ionicons } from "@expo/vector-icons";
import React from "react";
import {
  KeyboardAvoidingView,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

type PasswordResetShellProps = {
  children: React.ReactNode;
  description: string;
  icon: React.ComponentProps<typeof Ionicons>["name"];
  onBack?: () => void;
  scrollViewRef?: React.RefObject<ScrollView | null>;
  title: string;
};

export default function PasswordResetShell({
  children,
  description,
  icon,
  onBack,
  scrollViewRef,
  title,
}: PasswordResetShellProps) {
  const insets = useSafeAreaInsets();

  return (
    <View style={styles.page}>
      <View
        style={[
          styles.header,
          { paddingTop: insets.top + 8 },
        ]}
      >
        {onBack ? (
          <Pressable
            accessibilityLabel="Retour"
            accessibilityRole="button"
            hitSlop={10}
            onPress={onBack}
            style={({ pressed }) => [
              styles.backButton,
              pressed && styles.pressed,
            ]}
          >
            <Ionicons
              name="arrow-back"
              size={22}
              color="#3F3B37"
            />
          </Pressable>
        ) : (
          <View style={styles.backSpacer} />
        )}
      </View>

      <KeyboardAvoidingView
        style={styles.keyboardAvoider}
        behavior="padding"
        keyboardVerticalOffset={0}
      >
        <ScrollView
          ref={scrollViewRef}
          style={styles.scroll}
          contentContainerStyle={[
            styles.content,
            {
              paddingBottom: Math.max(insets.bottom + 28, 40),
            },
          ]}
          contentInsetAdjustmentBehavior="automatic"
          automaticallyAdjustKeyboardInsets={process.env.EXPO_OS === "ios"}
          keyboardDismissMode={
            process.env.EXPO_OS === "ios" ? "interactive" : "none"
          }
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.iconCircle}>
            <Ionicons name={icon} size={28} color="#4E8C77" />
          </View>

          <Text style={styles.title}>{title}</Text>
          <Text style={styles.description}>{description}</Text>

          <View style={styles.card}>{children}</View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  page: {
    flex: 1,
    backgroundColor: "#FBF8F4",
  },
  keyboardAvoider: {
    flex: 1,
  },
  scroll: {
    flex: 1,
  },
  content: {
    flexGrow: 1,
    paddingHorizontal: 20,
    paddingTop: 4,
    justifyContent: "flex-start",
  },
  header: {
    paddingHorizontal: 20,
    paddingBottom: 4,
    justifyContent: "center",
    backgroundColor: "#FBF8F4",
    zIndex: 1,
  },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(63,59,55,0.06)",
  },
  backSpacer: {
    width: 44,
    height: 44,
  },
  pressed: {
    opacity: 0.72,
  },
  iconCircle: {
    width: 54,
    height: 54,
    borderRadius: 20,
    alignSelf: "center",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#EAF5F1",
    marginBottom: 12,
  },
  title: {
    color: "#3F3B37",
    fontSize: 27,
    lineHeight: 32,
    fontWeight: "900",
    textAlign: "center",
  },
  description: {
    color: "rgba(63,59,55,0.64)",
    fontSize: 15,
    lineHeight: 21,
    textAlign: "center",
    paddingHorizontal: 8,
    marginTop: 8,
  },
  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 22,
    padding: 18,
    marginTop: 18,
    borderWidth: 1,
    borderColor: "rgba(63,59,55,0.06)",
  },
});
