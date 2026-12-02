import type { ApiError } from "../api/clientApi";

export type PasswordResetErrorStage =
  | "forgot"
  | "verify"
  | "reset";

export function normalizeEmail(value: string) {
  return value.trim().toLowerCase();
}

export function isValidEmail(value: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizeEmail(value));
}

export function getPasswordResetErrorMessage(
  error: unknown,
  stage: PasswordResetErrorStage,
) {
  const apiError = error as ApiError;

  if (apiError?.code === "API_TIMEOUT") {
    return "Le serveur met trop de temps à répondre. Veuillez réessayer.";
  }

  if (apiError?.status === 429) {
    return "Trop de tentatives. Veuillez patienter avant de réessayer.";
  }

  if (stage === "forgot" && apiError?.status === 400) {
    return "Veuillez saisir une adresse e-mail valide.";
  }

  if (stage === "verify") {
    if (apiError?.status === 400) {
      return "Le code doit contenir exactement 6 chiffres.";
    }

    if (apiError?.status === 401) {
      return "Ce code est incorrect ou a expiré. Demandez un nouveau code.";
    }
  }

  if (stage === "reset") {
    if (apiError?.status === 400) {
      return "Le nouveau mot de passe doit contenir au moins 6 caractères.";
    }

    if (apiError?.status === 401) {
      return "Votre session de réinitialisation a expiré. Demandez un nouveau code.";
    }
  }

  if (!apiError?.status) {
    return "Impossible de contacter le serveur. Vérifiez votre connexion puis réessayez.";
  }

  return "Une erreur est survenue. Veuillez réessayer.";
}
