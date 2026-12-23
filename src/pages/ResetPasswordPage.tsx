import React, { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  AUTH_INPUT_CLASS,
  AUTH_LINK_CLASS,
  AUTH_PRIMARY_BUTTON_CLASS,
} from "../components/auth/authStyles";
import InlineMessage from "../components/auth/InlineMessage";
import PasswordStrengthMeter from "../components/auth/PasswordStrengthMeter";
import {
  getAuthCallbackLocation,
  hasAuthCallbackError,
  isPasswordRecoveryUrl,
  releaseAuthCallbackSnapshotIfLeftResetPage,
} from "../components/auth/recoveryLink";
import { ButtonMorph, CheckDraw, FadeUp, Skeleton } from "../components/motion";
import type { ButtonMorphState } from "../components/motion";
import { useAuthContext } from "../contexts/AuthContext";
import { supabase } from "../utils/supabase-client";

/**
 * Which screen the page is showing.
 * - checking: a reset link was opened and we are confirming it (form skeleton)
 * - request: ask for a reset email
 * - recovery: the link is valid, set a new password
 * - done: the new password was saved
 */
type ResetMode = "checking" | "request" | "recovery" | "done";

/** Minimum password length (matches Register and Profile). */
const MIN_PASSWORD_LENGTH = 6;

/** Copy shown when a recovery link cannot be used. */
const EXPIRED_LINK_MESSAGE =
  "This reset link has expired or was already used. Request a new one below.";

/**
 * True when the current URL is a recovery callback or an auth error from that callback.
 *
 * @returns Whether the page should start in the checking state.
 */
function shouldCheckRecoveryLink(): boolean {
  const location = getAuthCallbackLocation();
  return isPasswordRecoveryUrl(location) || hasAuthCallbackError(location);
}

/**
 * Reset Password Page Component.
 *
 * Two jobs on one route:
 * 1. Request: type your email, get a reset link.
 * 2. Recovery: arriving from that email link, a short form skeleton shows while the
 *    link is checked, then the new password form with a calm strength meter, then a
 *    success state that draws a check and focuses "Continue".
 *
 * The recovery email signs the user in. This route is intentionally not wrapped in
 * the guest-only ProtectedRoute, otherwise that session would bounce them home
 * before they could choose a new password.
 */
const ResetPasswordPage: React.FC = () => {
  const [mode, setMode] = useState<ResetMode>(() => (shouldCheckRecoveryLink() ? "checking" : "request"));
  const [email, setEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [submitState, setSubmitState] = useState<ButtonMorphState>("idle");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const continueLinkRef = useRef<HTMLAnchorElement>(null);

  const { resetPassword, updatePassword, session, loading: authLoading } = useAuthContext();

  // Drop the first-load URL snapshot only after the user leaves this route.
  useEffect(() => {
    return () => {
      releaseAuthCallbackSnapshotIfLeftResetPage();
    };
  }, []);

  // Confirm a recovery link: wait for auth to finish reading the URL, then decide.
  useEffect(() => {
    let cancelled = false;

    // Supabase announces a valid recovery link with this event.
    const { data } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY" && !cancelled) {
        setError(null);
        setMode("recovery");
      }
    });

    return () => {
      cancelled = true;
      data.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (authLoading) {
      return;
    }
    if (mode === "done" || mode === "recovery") {
      return;
    }

    const location = getAuthCallbackLocation();

    if (hasAuthCallbackError(location)) {
      setError(EXPIRED_LINK_MESSAGE);
      setMode("request");
      return;
    }

    if (!isPasswordRecoveryUrl(location)) {
      if (mode === "checking") {
        setMode("request");
      }
      return;
    }

    if (session !== null) {
      setError(null);
      setMode("recovery");
      return;
    }

    setError(EXPIRED_LINK_MESSAGE);
    setMode("request");
  }, [authLoading, mode, session]);

  // Success: put focus on the Continue button so the next step is one tap or Enter.
  useEffect(() => {
    if (mode === "done") {
      continueLinkRef.current?.focus();
    }
  }, [mode]);

  /** Sends the reset email. */
  const handleRequest = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault();
    if (submitState !== "idle") {
      return;
    }
    setSubmitState("busy");
    setError(null);
    setMessage(null);

    try {
      const { error: resetError } = await resetPassword(email);

      if (resetError) {
        setError(resetError.message);
        setSubmitState("idle");
      } else {
        setMessage("Password reset email sent! Please check your inbox and follow the instructions.");
        setSubmitState("success");
      }
    } catch (err) {
      console.error("Password reset error:", err);
      setError("An unexpected error occurred");
      setSubmitState("idle");
    }
  };

  /** Saves the new password for a recovery session. */
  const handleSetPassword = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault();
    if (submitState !== "idle") {
      return;
    }
    setError(null);

    if (newPassword.length < MIN_PASSWORD_LENGTH) {
      setError(`Password must be at least ${MIN_PASSWORD_LENGTH} characters`);
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("Passwords do not match");
      return;
    }

    setSubmitState("busy");
    try {
      const { error: updateError } = await updatePassword(newPassword);
      if (updateError) {
        setError(updateError.message || "Failed to update password");
        setSubmitState("idle");
      } else {
        setSubmitState("success");
        setMode("done");
      }
    } catch (err) {
      console.error("Password update error:", err);
      setError("An unexpected error occurred");
      setSubmitState("idle");
    }
  };

  /** Heading and helper line per mode. */
  const heading =
    mode === "request" ? "Reset your password" : mode === "done" ? "Password updated" : "Choose a new password";

  return (
    <div className="min-h-[100dvh] flex items-center justify-center bg-gray-50 py-8 px-4 sm:px-6 sm:py-12 lg:px-8">
      <div className="max-w-md w-full space-y-6 sm:space-y-8">
        <div>
          <h2 className="mt-2 text-center text-3xl font-extrabold text-gray-900 sm:mt-6">{heading}</h2>
          {mode === "request" ? (
            <p className="mt-2 text-center text-sm text-gray-600">
              Enter your email address and we&apos;ll send you a link to reset your password.
            </p>
          ) : null}
        </div>

        {mode === "checking" ? (
          // Short skeleton shaped like the new password form while the link is checked.
          <div aria-busy="true" aria-label="Checking your reset link" className="mt-6 space-y-5 sm:mt-8">
            <Skeleton className="h-11 w-full rounded-lg" />
            <Skeleton className="h-2 w-full rounded-full" />
            <Skeleton className="h-11 w-full rounded-lg" />
            <Skeleton className="h-11 w-full rounded-lg" />
          </div>
        ) : null}

        {mode === "request" ? (
          <form className="mt-6 space-y-5 sm:mt-8" onSubmit={(e) => { void handleRequest(e); }}>
            <InlineMessage message={error} tone="error" />

            {message !== null ? (
              <div
                role="status"
                className="bg-cy-brand/10 border border-cy-brand/30 text-cy-deep px-4 py-3 rounded-lg flex items-start space-x-3"
              >
                <svg className="w-5 h-5 mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                </svg>
                <div className="flex-1">
                  <p className="font-semibold">Check your email!</p>
                  <p className="text-sm mt-1">{message}</p>
                </div>
              </div>
            ) : null}

            <div>
              <label htmlFor="email" className="block text-sm font-medium text-gray-700">
                Email Address
              </label>
              <input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                required
                className={`${AUTH_INPUT_CLASS} mt-1`}
                placeholder="Enter your email address"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            <div>
              <ButtonMorph
                type="submit"
                state={submitState}
                idleLabel="Send reset email"
                busyLabel="Sending"
                successLabel="Sent"
                onClick={() => undefined}
                onSettled={() => setSubmitState("idle")}
                className={AUTH_PRIMARY_BUTTON_CLASS}
              />
            </div>

            <div className="text-center">
              <Link to="/login" className={`${AUTH_LINK_CLASS} inline-flex min-h-touch items-center`}>
                Back to sign in
              </Link>
            </div>
          </form>
        ) : null}

        {mode === "recovery" ? (
          <FadeUp>
            <form className="mt-6 space-y-5 sm:mt-8" onSubmit={(e) => { void handleSetPassword(e); }}>
              <InlineMessage message={error} tone="error" />

              <div>
                <label htmlFor="newPassword" className="block text-sm font-medium text-gray-700">
                  New password
                </label>
                <input
                  id="newPassword"
                  name="newPassword"
                  type="password"
                  autoComplete="new-password"
                  required
                  className={`${AUTH_INPUT_CLASS} mt-1`}
                  placeholder={`At least ${MIN_PASSWORD_LENGTH} characters`}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                />
                <PasswordStrengthMeter password={newPassword} />
              </div>

              <div>
                <label htmlFor="confirmNewPassword" className="block text-sm font-medium text-gray-700">
                  Confirm new password
                </label>
                <input
                  id="confirmNewPassword"
                  name="confirmNewPassword"
                  type="password"
                  autoComplete="new-password"
                  required
                  className={`${AUTH_INPUT_CLASS} mt-1`}
                  placeholder="Type it once more"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                />
              </div>

              <div>
                <ButtonMorph
                  type="submit"
                  state={submitState}
                  idleLabel="Update password"
                  busyLabel="Updating"
                  successLabel="Updated"
                  onClick={() => undefined}
                  className={AUTH_PRIMARY_BUTTON_CLASS}
                />
              </div>
            </form>
          </FadeUp>
        ) : null}

        {mode === "done" ? (
          <FadeUp>
            <div className="rounded-xl border border-cy-brand/30 bg-white p-6 text-center shadow-sm">
              <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-cy-brand/10 text-cy-brand">
                <CheckDraw size={32} strokeWidth={3} play />
              </span>
              <p role="status" className="mt-4 text-base font-medium text-gray-900">
                Password updated
              </p>
              {/* Recovery already signed the user in, so Continue goes back to the shop. */}
              <Link
                ref={continueLinkRef}
                to="/"
                className="cy-press mt-6 flex min-h-touch w-full items-center justify-center rounded-lg bg-cy-brand px-4 py-2.5 text-base font-semibold text-white ring-4 ring-cy-brand/30 hover:bg-cy-deep focus:outline-none focus-visible:ring-cy-brand/60"
              >
                Continue
              </Link>
            </div>
          </FadeUp>
        ) : null}
      </div>
    </div>
  );
};

export default ResetPasswordPage;
