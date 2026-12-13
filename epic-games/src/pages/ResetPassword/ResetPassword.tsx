import { useState } from "react";
import type { FormEvent } from "react";
import { Link, useSearchParams } from "react-router-dom";
import AuthInput from "../../components/AuthInput/AuthInput";
import { resetPasswordBackend } from "../../services/backendSession";
import { isValidEmail, validatePassword } from "../../utils/authValidation";
import { useLanguage } from "../../i18n/language";

function ResetPassword() {
  const { t } = useLanguage();
  const [params] = useSearchParams();
  const [email, setEmail] = useState(params.get("email") ?? "");
  const [token, setToken] = useState(params.get("token") ?? "");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [complete, setComplete] = useState(false);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const passwordError = validatePassword(password);
    if (!isValidEmail(email)) return setError("Enter a valid email address.");
    if (!token.trim()) return setError("Enter the reset token from your email.");
    if (passwordError) return setError(passwordError);
    if (password !== confirmPassword) return setError("Passwords do not match.");
    setSubmitting(true);
    setError("");
    try {
      await resetPasswordBackend({
        email: email.trim(),
        token: token.trim(),
        newPassword: password,
        confirmPassword
      });
      setComplete(true);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to reset the password.");
    } finally {
      setSubmitting(false);
    }
  };

  if (complete)
    return (
      <div className="text-center">
        <h1 className="mb-4 text-2xl font-bold">{t("Password reset")}</h1>
        <p className="mb-7 text-sm text-white/60">{t("Your password was changed successfully.")}</p>
        <Link to="/login" className="text-sm text-white underline">
          {t("Continue to Sign In")}
        </Link>
      </div>
    );

  return (
    <>
      <h1 className="mb-7 text-center text-2xl font-bold">{t("Choose a new password")}</h1>
      <form onSubmit={submit} noValidate className="flex flex-col gap-5">
        <AuthInput label={t("Email address")} type="email" value={email} onChange={setEmail} autoComplete="email" />
        <AuthInput label={t("Reset token")} value={token} onChange={setToken} autoComplete="one-time-code" />
        <AuthInput label={t("New password")} type="password" value={password} onChange={setPassword} autoComplete="new-password" />
        <AuthInput label={t("Confirm new password")} type="password" value={confirmPassword} onChange={setConfirmPassword} autoComplete="new-password" />
        {error && (
          <p role="alert" className="text-xs leading-5 text-red-400">
            {t(error)}
          </p>
        )}
        <button disabled={submitting} className="h-14 rounded-lg bg-epic-blue text-sm font-bold text-black disabled:opacity-50">
          {submitting ? t("RESETTING...") : t("RESET PASSWORD")}
        </button>
      </form>
    </>
  );
}

export default ResetPassword;
