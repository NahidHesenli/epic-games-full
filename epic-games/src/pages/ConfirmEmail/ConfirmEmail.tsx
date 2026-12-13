import { useState } from "react";
import type { FormEvent } from "react";
import { Link, useSearchParams } from "react-router-dom";
import AuthInput from "../../components/AuthInput/AuthInput";
import { confirmEmailBackend, resendConfirmationBackend } from "../../services/backendSession";
import { isValidEmail } from "../../utils/authValidation";
import { useLanguage } from "../../i18n/language";

function ConfirmEmail() {
  const { t } = useLanguage();
  const [params] = useSearchParams();
  const [email, setEmail] = useState(params.get("email") ?? "");
  const [token, setToken] = useState(params.get("token") ?? "");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [complete, setComplete] = useState(false);
  const [resending, setResending] = useState(false);
  const [notice, setNotice] = useState("");

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!isValidEmail(email)) return setError("Enter a valid email address.");
    if (!token.trim()) return setError("Enter the confirmation token from your email.");
    setSubmitting(true);
    setError("");
    try {
      await confirmEmailBackend(email, token.trim());
      setComplete(true);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to confirm the email.");
    } finally {
      setSubmitting(false);
    }
  };

  const resend = async () => {
    setNotice("");
    if (!isValidEmail(email)) return setError("Enter a valid email address.");
    setError("");
    setResending(true);
    try {
      await resendConfirmationBackend(email);
      setNotice("If the account is eligible, a new confirmation email will be sent.");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to resend confirmation.");
    } finally {
      setResending(false);
    }
  };

  if (complete)
    return (
      <div className="text-center">
        <h1 className="mb-4 text-2xl font-bold">{t("Email confirmed")}</h1>
        <p className="mb-7 text-sm text-white/60">{t("Your account is ready to use.")}</p>
        <Link to="/login" className="text-sm text-white underline">
          {t("Continue to Sign In")}
        </Link>
      </div>
    );

  return (
    <>
      <h1 className="mb-7 text-center text-2xl font-bold">{t("Confirm your email")}</h1>
      <form onSubmit={submit} noValidate className="flex flex-col gap-5">
        <AuthInput label={t("Email address")} type="email" value={email} onChange={setEmail} autoComplete="email" />
        <AuthInput label={t("Confirmation token")} value={token} onChange={setToken} autoComplete="one-time-code" />
        {error && (
          <p role="alert" className="text-xs leading-5 text-red-400">
            {t(error)}
          </p>
        )}
        <button disabled={submitting || resending} className="h-14 rounded-lg bg-epic-blue text-sm font-bold text-black disabled:opacity-50">
          {submitting ? t("CONFIRMING...") : t("CONFIRM EMAIL")}
        </button>
        <button type="button" onClick={() => void resend()} disabled={submitting || resending} className="text-sm underline">
          {resending ? t("Sending…") : t("Resend confirmation email")}
        </button>
        {notice && <p role="status" className="text-sm text-green-400">{t(notice)}</p>}
      </form>
    </>
  );
}

export default ConfirmEmail;
