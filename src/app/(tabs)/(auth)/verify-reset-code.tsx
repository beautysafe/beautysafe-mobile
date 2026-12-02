import React from "react";
import {
  ActivityIndicator,
  Keyboard,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useRouter } from "expo-router";

import {
  requestPasswordReset,
  verifyPasswordResetCode,
} from "../../../api/authApi";
import { usePasswordReset } from "../../../components/password-reset-provider";
import PasswordResetShell from "../../../components/password-reset-shell";
import { passwordResetStyles as sharedStyles } from "../../../styles/password-reset";
import { getPasswordResetErrorMessage } from "../../../utils/password-reset";

const CODE_LENGTH = 6;

export default function VerifyResetCodeScreen() {
  const router = useRouter();
  const {
    email,
    resendAvailableAt,
    clearVerification,
    markCodeSent,
    saveVerification,
  } = usePasswordReset();
  const inputRef = React.useRef<TextInput>(null);
  const requestPendingRef = React.useRef(false);
  const [code, setCode] = React.useState("");
  const [countdown, setCountdown] = React.useState(() =>
    Math.max(0, Math.ceil((resendAvailableAt - Date.now()) / 1000)),
  );
  const [error, setError] = React.useState<string | null>(null);
  const [notice, setNotice] = React.useState<string | null>(null);
  const [isVerifying, setIsVerifying] = React.useState(false);
  const [isResending, setIsResending] = React.useState(false);
  const [isFocused, setIsFocused] = React.useState(false);

  React.useEffect(() => {
    if (!email) {
      router.replace("/(tabs)/(auth)/forgot-password");
    }
  }, [email, router]);

  React.useEffect(() => {
    const updateCountdown = () => {
      setCountdown(
        Math.max(0, Math.ceil((resendAvailableAt - Date.now()) / 1000)),
      );
    };

    updateCountdown();
    const interval = setInterval(updateCountdown, 1_000);
    return () => clearInterval(interval);
  }, [resendAvailableAt]);

  if (!email) {
    return null;
  }

  const changeEmail = () => {
    clearVerification();
    router.replace("/(tabs)/(auth)/forgot-password");
  };

  const submit = async () => {
    if (requestPendingRef.current) {
      return;
    }

    if (!/^\d{6}$/.test(code)) {
      setError("Saisissez les 6 chiffres du code reçu par e-mail.");
      return;
    }

    requestPendingRef.current = true;
    setIsVerifying(true);
    setError(null);
    setNotice(null);
    Keyboard.dismiss();

    try {
      const response = await verifyPasswordResetCode(email, code);

      if (!response?.resetToken || !response?.resetTokenExpiresAt) {
        throw new Error("Invalid password reset verification response");
      }

      saveVerification(response.resetToken, response.resetTokenExpiresAt);
      setCode("");
      router.push("/(tabs)/(auth)/reset-password");
    } catch (requestError) {
      setError(getPasswordResetErrorMessage(requestError, "verify"));
      requestAnimationFrame(() => inputRef.current?.focus());
    } finally {
      requestPendingRef.current = false;
      setIsVerifying(false);
    }
  };

  const resend = async () => {
    if (requestPendingRef.current || countdown > 0) {
      return;
    }

    requestPendingRef.current = true;
    setIsResending(true);
    setError(null);
    setNotice(null);

    try {
      await requestPasswordReset(email);
      markCodeSent();
      setCode("");
      setNotice("Un nouveau code de vérification a été envoyé.");
      requestAnimationFrame(() => inputRef.current?.focus());
    } catch (requestError) {
      setError(getPasswordResetErrorMessage(requestError, "forgot"));
    } finally {
      requestPendingRef.current = false;
      setIsResending(false);
    }
  };

  const isBusy = isVerifying || isResending;
  const canVerify = code.length === CODE_LENGTH && !isBusy;
  const countdownMinutes = Math.floor(countdown / 60);
  const countdownSeconds = countdown % 60;
  const resendLabel =
    countdown > 0
      ? `Renvoyer le code dans ${String(countdownMinutes).padStart(
          2,
          "0",
        )}:${String(countdownSeconds).padStart(2, "0")}`
      : "Renvoyer le code";

  return (
    <PasswordResetShell
      title="Code de vérification"
      description="Saisissez le code à 6 chiffres reçu par e-mail."
      icon="keypad-outline"
      onBack={changeEmail}
    >
      <Text style={localStyles.emailIntro}>Code envoyé à</Text>
      <Text selectable style={localStyles.email}>
        {email}
      </Text>

      <View style={localStyles.otpInputWrap}>
        <View pointerEvents="none" style={localStyles.otpRow}>
          {Array.from({ length: CODE_LENGTH }).map((_, index) => {
            const digit = code[index] ?? "";
            const isActive =
              isFocused &&
              (index === code.length ||
                (code.length === CODE_LENGTH && index === CODE_LENGTH - 1));

            return (
              <View
                key={index}
                style={[
                  localStyles.otpBox,
                  isActive && localStyles.otpBoxActive,
                  digit && localStyles.otpBoxFilled,
                ]}
              >
                <Text style={localStyles.otpDigit}>{digit}</Text>
              </View>
            );
          })}
        </View>

        <TextInput
          ref={inputRef}
          accessibilityLabel="Code de vérification à 6 chiffres"
          value={code}
          onChangeText={(value) => {
            setCode(value.replace(/\D/g, "").slice(0, CODE_LENGTH));
            setError(null);
            setNotice(null);
          }}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          onSubmitEditing={() => void submit()}
          style={localStyles.otpTextInput}
          keyboardType="number-pad"
          returnKeyType="done"
          maxLength={CODE_LENGTH}
          autoComplete="sms-otp"
          textContentType="oneTimeCode"
          importantForAutofill="yes"
          caretHidden
          autoFocus
        />
      </View>

      {error ? (
        <View style={sharedStyles.errorBox}>
          <Text selectable style={sharedStyles.errorText}>
            {error}
          </Text>
        </View>
      ) : null}

      {notice ? (
        <View style={localStyles.noticeBox}>
          <Text selectable style={localStyles.noticeText}>
            {notice}
          </Text>
        </View>
      ) : null}

      <Pressable
        accessibilityRole="button"
        onPress={() => void submit()}
        disabled={!canVerify}
        style={({ pressed }) => [
          sharedStyles.primaryButton,
          !canVerify && sharedStyles.primaryButtonDisabled,
          pressed && canVerify && sharedStyles.primaryButtonPressed,
        ]}
      >
        {isVerifying ? (
          <View style={sharedStyles.loadingRow}>
            <ActivityIndicator color="#FFFFFF" />
            <Text style={sharedStyles.primaryButtonText}>Vérification...</Text>
          </View>
        ) : (
          <Text style={sharedStyles.primaryButtonText}>Vérifier le code</Text>
        )}
      </Pressable>

      <Pressable
        accessibilityRole="button"
        onPress={() => void resend()}
        disabled={countdown > 0 || isBusy}
        style={sharedStyles.textButton}
      >
        <Text
          style={[
            sharedStyles.textButtonText,
            (countdown > 0 || isBusy) && sharedStyles.textButtonDisabled,
            localStyles.countdownText,
          ]}
        >
          {isResending ? "Envoi..." : resendLabel}
        </Text>
      </Pressable>

      <Pressable
        accessibilityRole="button"
        onPress={changeEmail}
        disabled={isBusy}
        style={localStyles.changeEmailButton}
      >
        <Text style={localStyles.changeEmailText}>
          Modifier l’adresse e-mail
        </Text>
      </Pressable>
    </PasswordResetShell>
  );
}

const localStyles = StyleSheet.create({
  emailIntro: {
    color: "rgba(63,59,55,0.56)",
    fontSize: 13,
    textAlign: "center",
  },
  email: {
    color: "#3F3B37",
    fontSize: 15,
    lineHeight: 21,
    fontWeight: "800",
    textAlign: "center",
    marginTop: 3,
  },
  otpInputWrap: {
    height: 56,
    marginTop: 24,
    position: "relative",
  },
  otpRow: {
    flex: 1,
    flexDirection: "row",
    justifyContent: "center",
    gap: 6,
  },
  otpBox: {
    flex: 1,
    maxWidth: 48,
    height: 54,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "rgba(63,59,55,0.14)",
    backgroundColor: "#FBF8F4",
    alignItems: "center",
    justifyContent: "center",
  },
  otpBoxActive: {
    borderColor: "#4E8C77",
    borderWidth: 2,
  },
  otpBoxFilled: {
    backgroundColor: "#F2F8F5",
  },
  otpDigit: {
    color: "#2F2C29",
    fontSize: 21,
    fontWeight: "900",
    fontVariant: ["tabular-nums"],
  },
  otpTextInput: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    color: "transparent",
    backgroundColor: "transparent",
    opacity: 0.02,
  },
  noticeBox: {
    borderRadius: 12,
    backgroundColor: "#EAF5F1",
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginTop: 16,
  },
  noticeText: {
    color: "#356F5C",
    fontSize: 13,
    lineHeight: 18,
    fontWeight: "700",
    textAlign: "center",
  },
  countdownText: {
    fontVariant: ["tabular-nums"],
  },
  changeEmailButton: {
    alignSelf: "center",
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  changeEmailText: {
    color: "rgba(63,59,55,0.66)",
    fontSize: 13,
    fontWeight: "700",
  },
});
