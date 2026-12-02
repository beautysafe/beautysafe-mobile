import React from "react";

type PasswordResetSession = {
  email: string;
  resendAvailableAt: number;
  resetToken: string | null;
  resetTokenExpiresAt: string | null;
};

type PasswordResetContextValue = PasswordResetSession & {
  beginReset: (email: string) => void;
  markCodeSent: () => void;
  saveVerification: (resetToken: string, resetTokenExpiresAt: string) => void;
  clearVerification: () => void;
  clearResetSession: () => void;
};

const PasswordResetContext =
  React.createContext<PasswordResetContextValue | null>(null);

const EMPTY_SESSION: PasswordResetSession = {
  email: "",
  resendAvailableAt: 0,
  resetToken: null,
  resetTokenExpiresAt: null,
};

const RESEND_COOLDOWN_MS = 60_000;

export function PasswordResetProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [session, setSession] =
    React.useState<PasswordResetSession>(EMPTY_SESSION);

  const beginReset = React.useCallback((email: string) => {
    setSession({
      email,
      resendAvailableAt: Date.now() + RESEND_COOLDOWN_MS,
      resetToken: null,
      resetTokenExpiresAt: null,
    });
  }, []);

  const markCodeSent = React.useCallback(() => {
    setSession((current) => ({
      ...current,
      resendAvailableAt: Date.now() + RESEND_COOLDOWN_MS,
      resetToken: null,
      resetTokenExpiresAt: null,
    }));
  }, []);

  const saveVerification = React.useCallback(
    (resetToken: string, resetTokenExpiresAt: string) => {
      setSession((current) => ({
        ...current,
        resetToken,
        resetTokenExpiresAt,
      }));
    },
    [],
  );

  const clearVerification = React.useCallback(() => {
    setSession((current) => ({
      ...current,
      resetToken: null,
      resetTokenExpiresAt: null,
    }));
  }, []);

  const clearResetSession = React.useCallback(() => {
    setSession(EMPTY_SESSION);
  }, []);

  const value = React.useMemo<PasswordResetContextValue>(
    () => ({
      ...session,
      beginReset,
      markCodeSent,
      saveVerification,
      clearVerification,
      clearResetSession,
    }),
    [
      beginReset,
      clearResetSession,
      clearVerification,
      markCodeSent,
      saveVerification,
      session,
    ],
  );

  return (
    <PasswordResetContext.Provider value={value}>
      {children}
    </PasswordResetContext.Provider>
  );
}

export function usePasswordReset() {
  const context = React.use(PasswordResetContext);

  if (!context) {
    throw new Error(
      "usePasswordReset must be used inside PasswordResetProvider",
    );
  }

  return context;
}
