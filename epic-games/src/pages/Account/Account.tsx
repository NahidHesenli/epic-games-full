import { useState } from "react";
import type { FormEvent } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { CheckCircle2, LibraryBig, Receipt, Shield, Trash2, UserRound } from "lucide-react";
import AuthInput from "../../components/AuthInput/AuthInput";
import { useAppDispatch, useAppSelector } from "../../app/hooks";
import { clearBackendSession } from "../../services/backendSession";
import { updateProfile } from "../../features/auth/authSlice";
import { useChangePasswordMutation, useGetSessionsQuery, useLogoutAllMutation, useRevokeSessionMutation, useUpdateProfileMutation } from "../../services/backendApi";
import { validateDisplayName, validatePassword } from "../../utils/authValidation";
import { getApiError } from "../../utils/apiError";
import { useLanguage } from "../../i18n/language";

function Account() {
  const { t } = useLanguage();
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const user = useAppSelector((state) => state.auth.user);
  const [displayName, setDisplayName] = useState(user?.displayName ?? "");
  const [profileError, setProfileError] = useState("");
  const [saved, setSaved] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [sessionActionError, setSessionActionError] = useState("");
  const [updateRemote, { isLoading: saving }] = useUpdateProfileMutation();
  const [changePassword, { isLoading: changing }] = useChangePasswordMutation();
  const { data: sessions = [], isLoading: sessionsLoading, error: sessionsError } = useGetSessionsQuery();
  const [revokeSession, { isLoading: revoking }] = useRevokeSessionMutation();
  const [logoutAll, { isLoading: loggingOutAll }] = useLogoutAllMutation();

  if (!user) return <Navigate to="/login" replace />;

  const saveProfile = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const validationError = validateDisplayName(displayName);
    if (validationError) return setProfileError(validationError);
    try {
      await updateRemote({ displayName: displayName.trim() }).unwrap();
      dispatch(updateProfile({ displayName: displayName.trim() }));
      setProfileError("");
      setSaved(true);
    } catch (error) {
      setProfileError(getApiError(error, "Unable to save your profile."));
    }
  };

  const updatePassword = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const validationError = validatePassword(newPassword);
    if (!currentPassword) return setPasswordError("Enter your current password.");
    if (validationError) return setPasswordError(validationError);
    if (newPassword !== confirmPassword) return setPasswordError("Passwords do not match.");
    try {
      await changePassword({ currentPassword, newPassword, confirmPassword }).unwrap();
      clearBackendSession();
      navigate("/login", { replace: true, state: { message: "Password changed. Sign in again." } });
    } catch (error) {
      setPasswordError(getApiError(error, "Unable to change the password."));
    }
  };

  const revoke = async (id: string, isCurrent: boolean) => {
    setSessionActionError("");
    try {
      await revokeSession(id).unwrap();
      if (isCurrent) {
        clearBackendSession();
        navigate("/login", { replace: true });
      }
    } catch (error) {
      setSessionActionError(getApiError(error, "Unable to revoke the session."));
    }
  };

  const revokeAll = async () => {
    setSessionActionError("");
    try {
      await logoutAll().unwrap();
      clearBackendSession();
      navigate("/login", { replace: true });
    } catch (error) {
      setSessionActionError(getApiError(error, "Unable to log out all devices."));
    }
  };

  return (
    <div className="pb-20">
      <h1 className="mb-10 text-3xl font-bold tracking-tight sm:text-4xl">{t("Account Settings")}</h1>
      <div className="grid items-start gap-8 lg:grid-cols-[240px_minmax(0,1fr)]">
        <aside className="flex flex-col gap-2 rounded-xl bg-[#202024] p-3">
          <div className="flex items-center gap-3 rounded-lg bg-white/10 px-4 py-4 text-sm">
            <UserRound size={19} />
            {t("Account")}
          </div>
          <Link to="/orders" className="flex items-center gap-3 rounded-lg px-4 py-4 text-sm text-white/60 hover:bg-white/5">
            <Receipt size={19} />
            {t("Transactions")}
          </Link>
          <Link to="/library" className="flex items-center gap-3 rounded-lg px-4 py-4 text-sm text-white/60 hover:bg-white/5">
            <LibraryBig size={19} />
            {t("Library")}
          </Link>
        </aside>
        <div className="flex flex-col gap-8">
          <section className="rounded-xl bg-[#202024] p-6 sm:p-9">
            <h2 className="mb-7 text-2xl font-semibold">{t("Account Information")}</h2>
            <div className="mb-9 flex items-center gap-5">
              <div className="flex h-20 w-20 items-center justify-center rounded-full bg-[#45454b] text-2xl font-bold">{user.displayName.slice(0, 2).toUpperCase()}</div>
              <div className="min-w-0">
                <p className="truncate text-xl font-semibold">{user.displayName}</p>
                <p className="mt-1 truncate text-sm text-white/50">{user.email}</p>
              </div>
            </div>
            <form onSubmit={saveProfile} className="flex max-w-[540px] flex-col gap-6">
              <AuthInput
                label={t("Display name")}
                value={displayName}
                error={profileError}
                onChange={(value) => {
                  setDisplayName(value);
                  setSaved(false);
                  setProfileError("");
                }}
              />
              <AuthInput label={t("Email address")} value={user.email} onChange={() => {}} type="email" disabled />
              {saved && (
                <div role="status" className="flex items-center gap-2 text-sm text-green-400">
                  <CheckCircle2 size={18} />
                  {t("Changes saved successfully.")}
                </div>
              )}
              <button disabled={saving || displayName.trim() === user.displayName} className="h-13 rounded-lg bg-epic-blue px-6 text-sm font-bold text-black disabled:opacity-40">
                {saving ? t("SAVING...") : t("SAVE CHANGES")}
              </button>
            </form>
          </section>
          <section className="rounded-xl bg-[#202024] p-6 sm:p-9">
            <h2 className="mb-7 flex items-center gap-3 text-2xl font-semibold">
              <Shield size={24} />
              {t("Change Password")}
            </h2>
            <form onSubmit={updatePassword} className="flex max-w-[540px] flex-col gap-5">
              <AuthInput label={t("Current password")} type="password" value={currentPassword} onChange={setCurrentPassword} autoComplete="current-password" />
              <AuthInput label={t("New password")} type="password" value={newPassword} onChange={setNewPassword} autoComplete="new-password" />
              <AuthInput label={t("Confirm new password")} type="password" value={confirmPassword} onChange={setConfirmPassword} autoComplete="new-password" />
              {passwordError && (
                <p role="alert" className="text-xs text-red-400">
                  {t(passwordError)}
                </p>
              )}
              <button disabled={changing} className="h-13 rounded-lg bg-white px-6 text-sm font-bold text-black disabled:opacity-40">
                {changing ? t("CHANGING...") : t("CHANGE PASSWORD")}
              </button>
            </form>
          </section>
          <section className="rounded-xl bg-[#202024] p-6 sm:p-9">
            <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-2xl font-semibold">{t("Active Sessions")}</h2>
                <p className="mt-2 text-sm text-white/50">{t("Devices currently signed in to your account.")}</p>
              </div>
              <button onClick={() => void revokeAll()} disabled={loggingOutAll} className="rounded-lg border border-red-400/50 px-4 py-3 text-xs text-red-300 disabled:opacity-40">
                {t("LOG OUT ALL DEVICES")}
              </button>
            </div>
            {sessionsLoading && <p className="text-sm text-white/50">{t("Loading sessions...")}</p>}
            {sessionsError && <p className="text-sm text-red-400">{t("Unable to load active sessions.")}</p>}
            {sessionActionError && (
              <p role="alert" className="mb-3 text-sm text-red-400">
                {t(sessionActionError)}
              </p>
            )}
            {!sessionsLoading && !sessionsError && sessions.length === 0 && <p className="text-sm text-white/50">{t("No active sessions found.")}</p>}
            <div className="flex flex-col gap-3">
              {sessions.map((item) => (
                <div key={item.id} className="flex flex-wrap items-center justify-between gap-4 rounded-lg bg-black/20 p-4">
                  <div>
                    <p className="text-sm font-medium">{item.isCurrent ? t("This device") : t("Signed-in device")}</p>
                    <p className="mt-1 text-xs text-white/45">
                      {t("Created") + " "}{new Date(item.createdAt).toLocaleString()}{" " + t("· Expires") + " "}{new Date(item.expiresAt).toLocaleString()}
                    </p>
                  </div>
                  <button aria-label={t("Revoke session")} onClick={() => void revoke(item.id, item.isCurrent)} disabled={revoking} className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs text-white/60 hover:bg-white/10">
                    <Trash2 size={15} />
                    {t("Revoke")}
                  </button>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}

export default Account;
