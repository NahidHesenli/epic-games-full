import { useState } from "react";
import type { FormEvent } from "react";
import { Link } from "react-router-dom";
import { Mail, ArrowLeft } from "lucide-react";
import AuthInput from "../../components/AuthInput/AuthInput";
import { isValidEmail } from "../../utils/authValidation";
import { forgotPasswordBackend } from "../../services/backendSession";
import { useLanguage } from "../../i18n/language";

function ForgotPassword() {
  const { t } = useLanguage();
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!isValidEmail(email)) {
      setError("Enter a valid email address.");

      return;
    }

    setError("");
    setSubmitting(true);
    try {
      await forgotPasswordBackend(email);
      setSubmitted(true);
    } catch (error) {
      setError(error instanceof Error ? error.message : "Unable to submit the request.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      {submitted ? (
        <div className="flex flex-col items-center gap-5 text-center">
          <Mail size={54} strokeWidth={1.5} className="text-epic-blue" />
          <h1 className="text-2xl font-bold">{t("Check your email")}</h1>
          <p className="text-sm leading-7 text-white/60">{t("If an eligible account exists, password reset instructions have been sent.")}</p>
        </div>
      ) : (
        <>
          <h1 className="mb-4 text-center text-2xl font-bold">{t("Reset your password")}</h1>
          <p className="mb-7 text-center text-sm leading-6 text-white/50">{t("Enter your email address to receive password reset instructions.")}</p>
          <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
            <AuthInput label={t("Email address")} type="email" value={email} onChange={setEmail} error={error} autoComplete="email" />
            <button type="submit" disabled={submitting} className="h-14 rounded-lg bg-epic-blue text-sm hover:bg-[#72d4ff]">
              {submitting ? t("SENDING...") : t("CONTINUE")}
            </button>
          </form>
        </>
      )}
      <Link to="/login" className="mt-7 flex items-center justify-center gap-2 hover:text-white">
        <ArrowLeft size={16} />
        {t("Back to Sign In")}
      </Link>
    </>
  );
}

export default ForgotPassword;
