import { useState } from "react";
import type { FormEvent } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { CheckCircle2, Circle } from "lucide-react";
import AuthInput from "../../components/AuthInput/AuthInput";
import { useAppSelector } from "../../app/hooks";
import { registerBackend } from "../../services/backendSession";
import { isValidEmail, validatePassword, validateDisplayName } from "../../utils/authValidation";
import { useLanguage } from "../../i18n/language";

function Register() {
  const { t } = useLanguage();
  const navigate = useNavigate();

  const isAuthenticated = useAppSelector((state) => state.auth.isAuthenticated);

  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [accepted, setAccepted] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  const rules = [
    {
      label: "At least 8 characters",
      valid: password.length >= 8
    },
    {
      label: "One uppercase letter",
      valid: /[A-Z]/.test(password)
    },
    {
      label: "One lowercase letter",
      valid: /[a-z]/.test(password)
    },
    {
      label: "One number",
      valid: /[0-9]/.test(password)
    }
  ];

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const nextErrors: Record<string, string> = {};

    const nameError = validateDisplayName(displayName);

    const passwordError = validatePassword(password);

    if (nameError) {
      nextErrors.displayName = nameError;
    }

    if (!isValidEmail(email)) {
      nextErrors.email = "Enter a valid email address.";
    }

    if (passwordError) {
      nextErrors.password = passwordError;
    }

    if (password !== confirmPassword) {
      nextErrors.confirmPassword = "Passwords do not match.";
    }

    if (!accepted) {
      nextErrors.accepted = "Accept the account terms.";
    }

    setErrors(nextErrors);

    if (Object.keys(nextErrors).length > 0) {
      return;
    }

    if (submitting) return;
    setSubmitting(true);
    try {
      await registerBackend({
        displayName: displayName.trim(),
        email: email.trim(),
        password,
        confirmPassword
      });
      navigate("/login", {
        replace: true,
        state: { message: "Account created. Check your email to confirm it, then sign in." }
      });
    } catch (error) {
      setErrors({ form: error instanceof Error ? error.message : "Unable to create the account." });
    } finally {
      setSubmitting(false);
    }
  };

  if (isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  return (
    <>
      <h1 className="mb-7 text-center text-2xl font-bold">{t("Create your account")}</h1>
      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
        <AuthInput label={t("Display name")} value={displayName} onChange={setDisplayName} error={errors.displayName} autoComplete="nickname" />
        <AuthInput label={t("Email address")} type="email" value={email} onChange={setEmail} error={errors.email} autoComplete="email" />
        <AuthInput label={t("Password")} type="password" value={password} onChange={setPassword} error={errors.password} autoComplete="new-password" />
        <div className="flex flex-col gap-2">
          {rules.map((rule) => (
            <div
              key={t(rule.label)}
              className={`flex items-center
                                gap-2 text-xs ${rule.valid ? "text-green-400" : "text-white/40"}`}>
              {rule.valid ? <CheckCircle2 size={14} /> : <Circle size={14} />}
              {t(rule.label)}
            </div>
          ))}
        </div>
        <AuthInput label={t("Confirm password")} type="password" value={confirmPassword} onChange={setConfirmPassword} error={errors.confirmPassword} autoComplete="new-password" />
        <label className="flex cursor-pointer items-start gap-3 text-xs leading-6 text-white/60">
          <input type="checkbox" checked={accepted} onChange={(event) => setAccepted(event.target.checked)} className="mt-1 h-4 w-4 shrink-0 accent-epic-blue" />{t("I agree to the account terms and privacy policy.")}
        </label>
        {errors.accepted && <p className="text-xs text-red-400">{t(errors.accepted)}</p>}
        {errors.form && (
          <p role="alert" className="text-xs text-red-400">
            {t(errors.form)}
          </p>
        )}
        <button type="submit" disabled={submitting} className="h-14 rounded-lg bg-epic-blue text-sm hover:bg-[#72d4ff]">
          {submitting ? t("CREATING ACCOUNT...") : t("CREATE ACCOUNT")}
        </button>
      </form>
      <p className="mt-7 text-center text-sm text-white/50">
        {t("Already have an account?")}{" "}
        <Link to="/login" className="text-white underline">
          {t("Sign in")}
        </Link>
      </p>
    </>
  );
}

export default Register;
