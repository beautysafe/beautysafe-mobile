import { StyleSheet } from "react-native";

export const passwordResetStyles = StyleSheet.create({
  label: {
    color: "rgba(63,59,55,0.76)",
    fontSize: 15,
    fontWeight: "800",
    marginBottom: 8,
  },
  input: {
    height: 54,
    borderRadius: 14,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: "rgba(63,59,55,0.12)",
    backgroundColor: "#FBF8F4",
    color: "#3F3B37",
    fontSize: 15,
  },
  passwordWrap: {
    height: 54,
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "rgba(63,59,55,0.12)",
    backgroundColor: "#FBF8F4",
  },
  passwordInput: {
    flex: 1,
    height: "100%",
    paddingHorizontal: 14,
    color: "#3F3B37",
    fontSize: 15,
  },
  eyeButton: {
    width: 52,
    height: "100%",
    alignItems: "center",
    justifyContent: "center",
  },
  fieldGap: {
    height: 18,
  },
  helper: {
    color: "rgba(63,59,55,0.55)",
    fontSize: 12,
    lineHeight: 18,
    marginTop: 8,
  },
  errorBox: {
    borderRadius: 12,
    backgroundColor: "#FCECEA",
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginTop: 16,
  },
  errorText: {
    color: "#B42318",
    fontSize: 13,
    lineHeight: 18,
    fontWeight: "700",
  },
  successBox: {
    borderRadius: 14,
    backgroundColor: "#EAF5F1",
    paddingHorizontal: 16,
    paddingVertical: 18,
    alignItems: "center",
  },
  successText: {
    color: "#356F5C",
    fontSize: 15,
    lineHeight: 22,
    textAlign: "center",
    fontWeight: "800",
    marginTop: 10,
  },
  primaryButton: {
    minHeight: 56,
    borderRadius: 18,
    backgroundColor: "#3F3B37",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 18,
    marginTop: 22,
  },
  primaryButtonDisabled: {
    backgroundColor: "#E4E2DF",
  },
  primaryButtonPressed: {
    opacity: 0.82,
  },
  primaryButtonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "900",
  },
  loadingRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  textButton: {
    alignSelf: "center",
    paddingHorizontal: 10,
    paddingVertical: 10,
    marginTop: 12,
  },
  textButtonText: {
    color: "#4E8C77",
    fontSize: 14,
    fontWeight: "800",
    textAlign: "center",
  },
  textButtonDisabled: {
    color: "rgba(63,59,55,0.38)",
  },
});
