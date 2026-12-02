import { Ionicons } from "@expo/vector-icons";
import React from "react";
import {
  ActivityIndicator,
  Keyboard,
  Pressable,
  Text,
  TextInput,
  View,
} from "react-native";
import { useRouter } from "expo-router";

import { resetPassword } from "../../../api/authApi";
import { usePasswordReset } from "../../../components/password-reset-provider";
import PasswordResetShell from "../../../components/password-reset-shell";
import { passwordResetStyles as styles } from "../../../styles/password-reset";
import { getPasswordResetErrorMessage } from "../../../utils/password-reset";

const SUCCESS_MESSAGE =
  "Votre mot de passe a été réinitialisé avec succès.";

export default function ResetPasswordScreen() {
  const router = useRouter();
  const {
    email,
    resetToken,
    resetTokenExpiresAt,
    clearResetSession,
    clearVerification,
  } = usePasswordReset();
  const submissionPendingRef = React.useRef(false);
  const confirmationInputRef = React.useRef<TextInput>(null);
  const redirectTimerRef = React.useRef<ReturnType<
    typeof setTimeout
  > | null>(null);
  const [password, setPassword] = React.useState("");
  const [confirmation, setConfirmation] = React.useState("");
  const [showPassword, setShowPassword] = React.useState(false);
  const [showConfirmation, setShowConfirmation] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [isSuccess, setIsSuccess] = React.useState(false);

  React.useEffect(() => {
    if (!resetToken && !isSuccess) {
      router.replace(
        email
          ? "/(tabs)/(auth)/verify-reset-code"
          : "/(tabs)/(auth)/forgot-password",
      );
    }
  }, [email, isSuccess, resetToken, router]);

  React.useEffect(() => {
    return () => {
      if (redirectTimerRef.current) {
        clearTimeout(redirectTimerRef.current);
      }
    };
  }, []);

  if (!resetToken && !isSuccess) {
    return null;
  }

  const goBack = () => {
    clearVerification();
    router.replace("/(tabs)/(auth)/verify-reset-code");
  };

  const restart = () => {
    clearResetSession();
    router.replace("/(tabs)/(auth)/forgot-password");
  };

  const submit = async () => {
    if (submissionPendingRef.current) {
      return;
    }

    if (!resetToken) {
      setError(
        "Votre session de réinitialisation a expiré. Demandez un nouveau code.",
      );
      return;
    }

    if (password.length < 6) {
      setError("Le mot de passe doit contenir au moins 6 caractères.");
      return;
    }

    if (password !== confirmation) {
      setError("Les mots de passe ne correspondent pas.");
      return;
    }

    if (
      resetTokenExpiresAt &&
      Number.isFinite(Date.parse(resetTokenExpiresAt)) &&
      Date.parse(resetTokenExpiresAt) <= Date.now()
    ) {
      setError(
        "Votre session de réinitialisation a expiré. Demandez un nouveau code.",
      );
      return;
    }

    submissionPendingRef.current = true;
    setIsSubmitting(true);
    setError(null);
    Keyboard.dismiss();

    try {
      const response = await resetPassword(resetToken, password);

      if (!response?.success) {
        throw new Error("Invalid password reset response");
      }

      setPassword("");
      setConfirmation("");
      clearResetSession();
      setIsSuccess(true);

      redirectTimerRef.current = setTimeout(() => {
        router.replace("/(tabs)/(auth)/login");
      }, 1_800);
    } catch (requestError) {
      setError(getPasswordResetErrorMessage(requestError, "reset"));
    } finally {
      submissionPendingRef.current = false;
      setIsSubmitting(false);
    }
  };

  return (
    <PasswordResetShell
      title={isSuccess ? "Mot de passe réinitialisé" : "Nouveau mot de passe"}
      description={
        isSuccess
          ? "Vous allez être redirigé vers la connexion."
          : "Choisissez un nouveau mot de passe pour votre compte."
      }
      icon={isSuccess ? "checkmark-circle-outline" : "shield-checkmark-outline"}
      onBack={isSuccess ? undefined : goBack}
    >
      {isSuccess ? (
        <View style={styles.successBox}>
          <Ionicons
            name="checkmark-circle"
            size={34}
            color="#4E8C77"
          />
          <Text selectable style={styles.successText}>
            {SUCCESS_MESSAGE}
          </Text>
        </View>
      ) : (
        <>
          <Text style={styles.label}>Nouveau mot de passe</Text>
          <View style={styles.passwordWrap}>
            <TextInput
              value={password}
              onChangeText={(value) => {
                setPassword(value);
                setError(null);
              }}
              style={styles.passwordInput}
              placeholder="Minimum 6 caractères"
              placeholderTextColor="#A29C96"
              secureTextEntry={!showPassword}
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="new-password"
              textContentType="newPassword"
              returnKeyType="next"
              blurOnSubmit={false}
              onSubmitEditing={() => confirmationInputRef.current?.focus()}
            />
            <Pressable
              accessibilityLabel={
                showPassword
                  ? "Masquer le mot de passe"
                  : "Afficher le mot de passe"
              }
              accessibilityRole="button"
              onPress={() => setShowPassword((current) => !current)}
              style={styles.eyeButton}
              hitSlop={8}
            >
              <Ionicons
                name={showPassword ? "eye-off-outline" : "eye-outline"}
                size={23}
                color="#6E6964"
              />
            </Pressable>
          </View>

          <Text style={styles.helper}>
            Utilisez au moins 6 caractères.
          </Text>

          <View style={styles.fieldGap} />
          <Text style={styles.label}>Confirmer le mot de passe</Text>
          <View style={styles.passwordWrap}>
            <TextInput
              ref={confirmationInputRef}
              value={confirmation}
              onChangeText={(value) => {
                setConfirmation(value);
                setError(null);
              }}
              style={styles.passwordInput}
              placeholder="Confirmez votre mot de passe"
              placeholderTextColor="#A29C96"
              secureTextEntry={!showConfirmation}
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="new-password"
              textContentType="newPassword"
              returnKeyType="done"
              onSubmitEditing={() => void submit()}
            />
            <Pressable
              accessibilityLabel={
                showConfirmation
                  ? "Masquer la confirmation"
                  : "Afficher la confirmation"
              }
              accessibilityRole="button"
              onPress={() => setShowConfirmation((current) => !current)}
              style={styles.eyeButton}
              hitSlop={8}
            >
              <Ionicons
                name={showConfirmation ? "eye-off-outline" : "eye-outline"}
                size={23}
                color="#6E6964"
              />
            </Pressable>
          </View>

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
            disabled={isSubmitting}
            style={({ pressed }) => [
              styles.primaryButton,
              isSubmitting && styles.primaryButtonDisabled,
              pressed && !isSubmitting && styles.primaryButtonPressed,
            ]}
          >
            {isSubmitting ? (
              <View style={styles.loadingRow}>
                <ActivityIndicator color="#FFFFFF" />
                <Text style={styles.primaryButtonText}>
                  Réinitialisation...
                </Text>
              </View>
            ) : (
              <Text style={styles.primaryButtonText}>
                Réinitialiser le mot de passe
              </Text>
            )}
          </Pressable>

          {error?.includes("expiré") ? (
            <Pressable
              accessibilityRole="button"
              onPress={restart}
              style={styles.textButton}
            >
              <Text style={styles.textButtonText}>Demander un nouveau code</Text>
            </Pressable>
          ) : null}
        </>
      )}
    </PasswordResetShell>
  );
}
