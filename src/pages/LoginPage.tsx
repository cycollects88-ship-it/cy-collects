import React, { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { ADMIN_HOME_PATH } from "../admin/adminRoutes";
import { markSignedInArrival } from "../components/auth/authArrival";
import {
  AUTH_INPUT_CLASS,
  AUTH_INPUT_INVALID_CLASS,
  AUTH_LINK_CLASS,
  AUTH_PRIMARY_BUTTON_CLASS,
} from "../components/auth/authStyles";
import InlineMessage from "../components/auth/InlineMessage";
import { ButtonMorph } from "../components/motion";
import type { ButtonMorphState } from "../components/motion";
import { useAuthContext } from "../contexts/AuthContext";
import { supabase } from "../utils/supabase-client";

/**
 * Optional navigation state passed into the login page (e.g. after register).
 */
interface LoginLocationState {
  from?: {
    pathname?: string;
  };
  message?: string;
}

/**
 * Narrows unknown React Router location state to LoginLocationState.
 */
function getLoginLocationState(state: unknown): LoginLocationState {
  if (typeof state !== "object" || state === null) {
    return {};
  }

  let pathname: string | undefined;
  if ("from" in state) {
    const fromValue = state.from;
    if (
      typeof fromValue === "object" &&
      fromValue !== null &&
      "pathname" in fromValue &&
      typeof fromValue.pathname === "string"
    ) {
      pathname = fromValue.pathname;
    }
  }

  let message: string | undefined;
  if ("message" in state && typeof state.message === "string") {
    message = state.message;
  }

  return {
    from: pathname !== undefined ? { pathname } : undefined,
    message,
  };
}

/**
 * Resolves post-login destination: admins go to the admin panel, others to the intended path.
 */
async function resolvePostLoginPath(fallbackPath: string): Promise<string> {
  const { data: authData, error: authError } = await supabase.auth.getUser();
  if (authError || !authData.user) {
    return fallbackPath;
  }

  const { data: rows, error: detailsError } = await supabase
    .from("user_details")
    .select("role")
    .eq("user_id", authData.user.id)
    .limit(1);

  if (detailsError || !rows || rows.length === 0) {
    return fallbackPath;
  }

  const role = rows[0].role;
  if (role === "admin") {
    return ADMIN_HOME_PATH;
  }

  return fallbackPath;
}

/** How long the success check is shown before the page continues (check draws in ~300ms). */
const SUCCESS_BEAT_MS = 420;

/**
 * Resolves after the given delay.
 *
 * @param ms - Delay in milliseconds.
 */
function wait(ms: number): Promise<void> {
  return new Promise<void>((resolve) => {
    setTimeout(resolve, ms);
  });
}

/**
 * Login Page Component.
 * Sign in uses a ButtonMorph (busy, then a check beat, then continue). Errors slide
 * in calmly and the button is ready for the next try immediately.
 */
const LoginPage: React.FC = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitState, setSubmitState] = useState<ButtonMorphState>("idle");
  const [error, setError] = useState<string | null>(null);
  const [showResendButton, setShowResendButton] = useState(false);
  const [resendLoading, setResendLoading] = useState(false);
  const [resendSuccess, setResendSuccess] = useState(false);
  // Tracks whether this page is still on screen (auth redirects can unmount it early).
  const mountedRef = useRef<boolean>(true);

  const { signIn, resendConfirmationEmail } = useAuthContext();
  const location = useLocation();
  const loginState = getLoginLocationState(location.state);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const from =
    typeof loginState.from?.pathname === "string" && loginState.from.pathname.length > 0
      ? loginState.from.pathname
      : "/";
  const successMessage = loginState.message;

  const handleResendConfirmation = async () => {
    setResendLoading(true);
    setResendSuccess(false);

    try {
      const { error } = await resendConfirmationEmail(email);

      if (error) {
        setError(`Failed to resend confirmation email: ${error.message}`);
      } else {
        setResendSuccess(true);
        setError(null);
        setShowResendButton(false);
      }
    } catch (err) {
      console.error("Resend error:", err);
      setError("Failed to resend confirmation email. Please try again.");
    } finally {
      setResendLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    // A submit button that is mid-action must not start a second sign in.
    if (submitState !== "idle") {
      return;
    }
    setSubmitState("busy");
    setError(null);

    try {
      const { error } = await signIn(email, password);

      if (error) {
        // Handle specific error cases
        if (error.message.toLowerCase().includes("email not confirmed")) {
          setError("Please verify your email address before signing in. Check your inbox for the confirmation link.");
          setShowResendButton(true);
        } else if (error.message.toLowerCase().includes("invalid login credentials")) {
          setError("Invalid email or password. Please try again.");
          setShowResendButton(false);
        } else {
          setError("Could not sign in. Try again.");
          setShowResendButton(false);
        }
        // Back to idle at once so the next try is one tap.
        setSubmitState("idle");
      } else {
        // Login successful: admins go to the ops panel; customers keep their prior destination
        const destination = await resolvePostLoginPath(from);
        setSubmitState("success");
        // Lets the header avatar pop once after the reload.
        markSignedInArrival();
        // Check beat. If an auth redirect already unmounted this page, nobody can see
        // the beat, so continue immediately instead of delaying the destination.
        if (mountedRef.current) {
          await wait(SUCCESS_BEAT_MS);
        }
        // Full reload so auth + user_details hydrate cleanly from storage
        globalThis.location.href = destination;
      }
    } catch (err) {
      console.error("Login error:", err);
      setError("Could not sign in. Try again.");
      setSubmitState("idle");
    }
  };

  // Calm tint on both fields while an error is showing.
  const inputClass = `${AUTH_INPUT_CLASS} ${error !== null ? AUTH_INPUT_INVALID_CLASS : ""}`;

  return (
    <div className="min-h-[100dvh] flex items-center justify-center bg-gray-50 py-8 px-4 sm:px-6 sm:py-12 lg:px-8">
      <div className="max-w-md w-full space-y-6 sm:space-y-8">
        <div>
          <h2 className="mt-2 text-center text-3xl font-extrabold text-gray-900 sm:mt-6">
            Sign in to your account
          </h2>
          <p className="mt-2 text-center text-sm text-gray-600">
            Or{" "}
            <Link to="/register" className={`${AUTH_LINK_CLASS} -my-3 inline-block py-3`}>
              create a new account
            </Link>
          </p>
        </div>

        <form className="mt-6 space-y-5 sm:mt-8" onSubmit={(e) => { void handleSubmit(e); }}>
          {successMessage && (
            <div className="bg-cy-brand/10 border border-cy-brand/30 text-cy-deep px-4 py-3 rounded-lg flex items-start space-x-3">
              <svg className="w-5 h-5 mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
              </svg>
              <div className="flex-1">
                <p className="font-semibold">Check your email!</p>
                <p className="text-sm mt-1">{successMessage}</p>
              </div>
            </div>
          )}

          {resendSuccess && (
            <div className="bg-cy-brand/10 border border-cy-brand/30 text-cy-deep px-4 py-3 rounded-lg flex items-start space-x-3">
              <svg className="w-5 h-5 mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <div className="flex-1">
                <p className="font-semibold">Confirmation email sent!</p>
                <p className="text-sm mt-1">Please check your inbox and click the confirmation link to activate your account.</p>
              </div>
            </div>
          )}

          <InlineMessage message={error} tone="error">
            {showResendButton && (
              <button
                type="button"
                onClick={() => { void handleResendConfirmation(); }}
                disabled={resendLoading}
                className="cy-press mt-2 inline-flex min-h-touch items-center text-sm font-medium text-cy-deep underline hover:text-cy-brand disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {resendLoading ? "Sending..." : "Resend confirmation email"}
              </button>
            )}
          </InlineMessage>

          <div className="space-y-3">
            <div>
              <label htmlFor="email" className="sr-only">
                Email address
              </label>
              <input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                required
                aria-invalid={error !== null}
                className={inputClass}
                placeholder="Email address"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <div>
              <label htmlFor="password" className="sr-only">
                Password
              </label>
              <input
                id="password"
                name="password"
                type="password"
                autoComplete="current-password"
                required
                aria-invalid={error !== null}
                className={inputClass}
                placeholder="Password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
          </div>

          <div className="flex items-center justify-between">
            <Link
              to="/reset-password"
              className={`${AUTH_LINK_CLASS} -my-3 inline-block py-3 text-sm`}
            >
              Forgot your password?
            </Link>
          </div>

          <div>
            <ButtonMorph
              type="submit"
              state={submitState}
              idleLabel="Sign in"
              busyLabel="Signing in"
              successLabel="Welcome back"
              onClick={() => undefined}
              onSettled={() => setSubmitState("idle")}
              className={AUTH_PRIMARY_BUTTON_CLASS}
            />
          </div>
        </form>
      </div>
    </div>
  );
};

export default LoginPage;
