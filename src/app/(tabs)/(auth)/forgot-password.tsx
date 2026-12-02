import React from "react";
import {
  ActivityIndicator,
  Keyboard,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import { useRouter } from "expo-router";

import { requestPasswordReset } from "../../../api/authApi";
import { usePasswordReset } from "../../../components/password-reset-provider";
import PasswordResetShell from "../../../components/password-reset-shell";
import { passwordResetStyles as styles } from "../../../styles/password-reset";
import {
  getPasswordResetErrorMessage,
  isValidEmail,
  normalizeEmail,
} from "../../../utils/password-reset";

export default function ForgotPasswordScreen() {
  const router = useRouter();
  const {
    email: previousEmail,
    beginReset,
    clearResetSession,
    clearVerification,
  } = usePasswordReset();
  const [email, setEmail] = React.useState(previousEmail);
  const [error, setError] = React.useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const submissionPendingRef = React.useRef(false);
  const scrollViewRef = React.useRef<ScrollView>(null);

  React.useEffect(() => {
    clearVerification();
  }, [clearVerification]);

  React.useEffect(() => {
    const keyboardSubscription = Keyboard.addListener("keyboardDidShow", () => {
      scrollViewRef.current?.scrollToEnd({ animated: true });
    });

    return () => keyboardSubscription.remove();
  }, []);

  const goBack = () => {
    clearResetSession();

    if (router.canGoBack()) {
      router.back();
      return;
    }

    router.replace("/(tabs)/(auth)/login");
  };

  const submit = async () => {
    if (submissionPendingRef.current) {
      return;
    }

    const normalizedEmail = normalizeEmail(email);

    if (!isValidEmail(normalizedEmail)) {
      setError("Veuillez saisir une adresse e-mail valide.");
      return;
    }

    submissionPendingRef.current = true;
    setIsSubmitting(true);
    setError(null);
    Keyboard.dismiss();

    try {
      await requestPasswordReset(normalizedEmail);
      beginReset(normalizedEmail);
      router.push("/(tabs)/(auth)/verify-reset-code");
    } catch (requestError) {
      setError(getPasswordResetErrorMessage(requestError, "forgot"));
    } finally {
      submissionPendingRef.current = false;
      setIsSubmitting(false);
    }
  };

  const canSubmit = email.trim().length > 0 && !isSubmitting;

  return (
    <PasswordResetShell
      title="Mot de passe oublié ?"
      description="Saisissez votre adresse e-mail pour recevoir un code de vérification."
      icon="lock-closed-outline"
      onBack={goBack}
      scrollViewRef={scrollViewRef}
    >
      <Text style={styles.label}>Adresse e-mail</Text>
      <TextInput
        value={email}
        onChangeText={(value) => {
          setEmail(value);
          setError(null);
        }}
        style={styles.input}
        placeholder="example@mail.com"
        placeholderTextColor="#A29C96"
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="email"
        textContentType="emailAddress"
        keyboardType="email-address"
        returnKeyType="send"
        onSubmitEditing={() => void submit()}
      />

      {error ? (
        <View style={styles.errorBox}>
          <Text selectable style={styles.errorText}>
            {error}
          </Text>
        </View>
      ) : null}

      <Pressable
        accessibilityRole="button"
        onPress={() => void submit()}
        disabled={!canSubmit}
        style={({ pressed }) => [
          styles.primaryButton,
          !canSubmit && styles.primaryButtonDisabled,
          pressed && canSubmit && styles.primaryButtonPressed,
        ]}
      >
        {isSubmitting ? (
          <View style={styles.loadingRow}>
            <ActivityIndicator color="#FFFFFF" />
            <Text style={styles.primaryButtonText}>Envoi...</Text>
          </View>
        ) : (
          <Text style={styles.primaryButtonText}>Envoyer le code</Text>
        )}
      </Pressable>
    </PasswordResetShell>
  );
}
