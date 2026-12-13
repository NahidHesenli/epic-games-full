import { useState } from "react";
import type { FormEvent } from "react";
import { Link, Navigate, useNavigate, useLocation } from "react-router-dom";
import AuthInput from "../../components/AuthInput/AuthInput";
import { useAppDispatch, useAppSelector } from "../../app/hooks";
import { startBackendSession } from "../../app/store";
import { isValidEmail } from "../../utils/authValidation";
import { useLanguage } from "../../i18n/language";

function Login() {
  const { t } = useLanguage();
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const location = useLocation();

  const isAuthenticated = useAppSelector((state) => state.auth.isAuthenticated);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const statusMessage = typeof location.state?.message === "string" ? location.state.message : "";

  const from = location.state?.from;
  const requestedPath = typeof from?.pathname === "string" ? `${from.pathname}${typeof from.search === "string" ? from.search : ""}${typeof from.hash === "string" ? from.hash : ""}` : undefined;

  const redirectTo = typeof requestedPath === "string" && requestedPath.startsWith("/") && !requestedPath.startsWith("//") && !requestedPath.includes("\\") ? requestedPath : "/";

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (submitting) return;

    setError("");

    if (!isValidEmail(email)) {
      setError("Enter a valid email address.");

      return;
    }

    if (!password) {
      setError("Enter your password.");

      return;
    }

    setSubmitting(true);

    try {
      await dispatch(startBackendSession(email.trim(), password, rememberMe));

      navigate(redirectTo, {
        replace: true
      });
    } catch (error) {
      setError(error instanceof Error ? error.message : "Unable to sign in.");
    } finally {
      setSubmitting(false);
    }
  };

  if (isAuthenticated) {
    return <Navigate to={redirectTo} replace />;
  }

  return (
    <>
      <h1 className="mb-8 text-center text-2xl font-bold">{t("Sign in to your account")}</h1>
      {statusMessage && (
        <p role="status" className="mb-5 text-center text-xs leading-5 text-green-400">
          {t(statusMessage)}
        </p>
      )}
      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
        <AuthInput label={t("Email address")} type="email" value={email} onChange={setEmail} autoComplete="email" />
        <AuthInput label={t("Password")} type="password" value={password} onChange={setPassword} autoComplete="current-password" />
        {error && (
          <p role="alert" className="text-xs leading-5 text-red-400">
            {t(error)}
          </p>
        )}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <label className="flex items-center gap-2 text-xs text-white/60">
            <input type="checkbox" checked={rememberMe} onChange={(event) => setRememberMe(event.target.checked)} className="h-4 w-4 accent-epic-blue" />
            {t("Remember me")}
          </label>
          <Link to="/forgot-password" className="text-xs text-white/60 underline hover:text-white">
            {t("Forgot password?")}
          </Link>
        </div>
        <button type="submit" disabled={submitting} className="mt-3 h-14 rounded-lg bg-epic-blue text-sm font-bold text-black transition-colors hover:bg-[#72d4ff] disabled:cursor-not-allowed disabled:opacity-60">
          {submitting ? t("SIGNING IN...") : t("SIGN IN")}
        </button>
      </form>
      <p className="mt-8 text-center text-sm text-white/50">
        {t("Don't have an account?")}{" "}
        <Link to="/register" className="font-medium text-white underline">
          {t("Sign up")}
        </Link>
      </p>
    </>
  );
}

export default Login;
