import React, { useEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import {
  AUTH_INPUT_CLASS,
  AUTH_LINK_CLASS,
  AUTH_PRIMARY_BUTTON_CLASS,
} from "../components/auth/authStyles";
import FieldCheck from "../components/auth/FieldCheck";
import InlineMessage from "../components/auth/InlineMessage";
import { ButtonMorph, CheckDraw, EASE_OUT, FadeUp, Stagger, useMotionPreference } from "../components/motion";
import type { ButtonMorphState } from "../components/motion";
import { useAuthContext } from "../contexts/AuthContext";
import { normalizeMalaysiaPhone } from "../ops/phone";
import { attachGuestOrdersByPhone, describeGuestAttachError } from "../ops/guestAttach";
import { supabase } from "../utils/supabase-client";

/** Pause between the button check and the success card, so the check is seen. */
const SUCCESS_CARD_DELAY_MS = 450;

/** Stagger between the success card's next actions (the emotion doc asks for 60ms). */
const NEXT_ACTION_STAGGER_MS = 60;

/** Loose email shape check used only for the "looks right" tick, never to block submit. */
const EMAIL_SHAPE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** Next-action button classes (44px, press response). */
const NEXT_ACTION_CLASS =
  "cy-press flex min-h-touch w-full items-center justify-center rounded-lg border border-cy-brand px-4 py-2.5 text-base font-semibold text-cy-deep hover:bg-cy-brand/10";

/**
 * Registration page. Phone is required so guest to account attach can match by phone only.
 * Fields answer back with a small check as they become valid; submit is a ButtonMorph;
 * success swaps the form for a card that draws a check and fades in two next actions.
 */
const RegisterPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const { reduced } = useMotionPreference();
  const fromTracking = searchParams.get("from") === "tracking";
  const trackingCode = searchParams.get("code");

  const [formData, setFormData] = useState({
    email: "",
    password: "",
    confirmPassword: "",
    firstName: "",
    lastName: "",
    phone: "",
  });
  const [submitState, setSubmitState] = useState<ButtonMorphState>("idle");
  const [error, setError] = useState<string | null>(null);
  /** Message for the success card; null while the form is showing. */
  const [successNote, setSuccessNote] = useState<string | null>(null);
  const successTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const successHeadingRef = useRef<HTMLHeadingElement>(null);

  const { signUp } = useAuthContext();

  const softSignupNote = useMemo(() => {
    if (!fromTracking) {
      return null;
    }
    if (trackingCode !== null && trackingCode.trim().length > 0) {
      return [
        "After you verify and sign in, past orders for this phone (including ",
        trackingCode.trim().toUpperCase(),
        ") will show on your account.",
      ].join("");
    }
    return "After you verify and sign in, past orders for this phone will show on your account.";
  }, [fromTracking, trackingCode]);

  // Clear the pending success timer if the page unmounts first.
  useEffect(() => {
    return () => {
      if (successTimerRef.current !== null) {
        clearTimeout(successTimerRef.current);
      }
    };
  }, []);

  // Move focus to the success heading when the card appears (screen readers, keyboards).
  useEffect(() => {
    if (successNote !== null) {
      successHeadingRef.current?.focus();
    }
  }, [successNote]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>): void => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const emailLooksValid = EMAIL_SHAPE.test(formData.email.trim());
  const phoneLooksValid = normalizeMalaysiaPhone(formData.phone) !== null;

  const handleSubmit = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault();
    // A submit that is mid-action must not start a second sign up.
    if (submitState !== "idle") {
      return;
    }
    setSubmitState("busy");
    setError(null);

    if (formData.password !== formData.confirmPassword) {
      setError("Passwords do not match");
      setSubmitState("idle");
      return;
    }

    if (formData.password.length < 6) {
      setError("Password must be at least 6 characters");
      setSubmitState("idle");
      return;
    }

    const phoneNormalized = normalizeMalaysiaPhone(formData.phone);
    if (phoneNormalized === null) {
      setError(describeGuestAttachError("invalid_phone"));
      setSubmitState("idle");
      return;
    }

    try {
      const { error: signUpError } = await signUp(formData.email, formData.password, {
        first_name: formData.firstName,
        last_name: formData.lastName,
        phone_number: phoneNormalized,
      });

      if (signUpError) {
        setError(signUpError.message);
        setSubmitState("idle");
        return;
      }

      // If email confirm is off and a session exists, attach immediately (phone only).
      const { data: sessionData } = await supabase.auth.getSession();
      const sessionUser = sessionData.session?.user;
      if (sessionUser !== undefined && sessionUser !== null) {
        const attachResult = await attachGuestOrdersByPhone(supabase, phoneNormalized);
        if (!attachResult.ok && attachResult.error === "phone_owned") {
          setError(describeGuestAttachError("phone_owned"));
          setSubmitState("idle");
          return;
        }
      }

      const note = fromTracking
        ? "Verify your email if asked, then sign in. Past orders for this phone will show on your account."
        : "Please check your email to verify your account, then sign in.";

      // Button check first, then the success card.
      setSubmitState("success");
      successTimerRef.current = setTimeout(() => {
        successTimerRef.current = null;
        setSuccessNote(note);
      }, SUCCESS_CARD_DELAY_MS);
    } catch (err) {
      console.error("Registration failed:", err);
      setError("Could not create account. Try again.");
      setSubmitState("idle");
    }
  };

  return (
    <div className="min-h-[100dvh] flex items-center justify-center bg-gray-50 py-8 px-4 sm:px-6 sm:py-12 lg:px-8">
      <div className="max-w-md w-full space-y-6 sm:space-y-8">
        <div>
          <h2 className="mt-2 text-center text-3xl font-extrabold text-gray-900 sm:mt-6">
            {successNote === null ? "Create your account" : "Account created"}
          </h2>
          {successNote === null ? (
            <p className="mt-2 text-center text-sm text-gray-600">
              Or{" "}
              <Link to="/login" className={`${AUTH_LINK_CLASS} -my-3 inline-block py-3`}>
                sign in to your existing account
              </Link>
            </p>
          ) : null}
          {successNote === null && softSignupNote !== null ? (
            <p className="mt-3 rounded-md border border-[#D8D4E8] bg-[#F7F6FB] px-3 py-2 text-left text-sm text-[#5f5a86]">
              {softSignupNote}
            </p>
          ) : null}
        </div>

        <AnimatePresence mode="wait" initial={false}>
          {successNote !== null ? (
            <motion.div
              key="register-success"
              initial={reduced ? { opacity: 0 } : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: reduced ? 0 : 0.2, ease: EASE_OUT }}
              className="rounded-xl border border-cy-brand/30 bg-white p-6 text-center shadow-sm"
            >
              <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-cy-brand/10 text-cy-brand">
                <CheckDraw size={32} strokeWidth={3} play />
              </span>
              <h3
                ref={successHeadingRef}
                tabIndex={-1}
                className="mt-4 text-lg font-semibold text-gray-900 focus:outline-none"
              >
                You&apos;re in
              </h3>
              <p role="status" className="mt-2 text-sm text-gray-600">
                {successNote}
              </p>
              <Stagger staggerMs={NEXT_ACTION_STAGGER_MS} delayMs={200} className="mt-6 space-y-3">
                <FadeUp>
                  <Link to="/cart" className={NEXT_ACTION_CLASS}>
                    Go to cart
                  </Link>
                </FadeUp>
                <FadeUp>
                  <Link to="/want-to-buy" className={NEXT_ACTION_CLASS}>
                    Request a Card
                  </Link>
                </FadeUp>
                <FadeUp>
                  <Link
                    to="/login"
                    state={{ message: successNote }}
                    className={`${AUTH_LINK_CLASS} inline-flex min-h-touch items-center text-sm`}
                  >
                    Go to sign in
                  </Link>
                </FadeUp>
              </Stagger>
            </motion.div>
          ) : (
            <motion.form
              key="register-form"
              exit={{ opacity: 0 }}
              transition={{ duration: reduced ? 0 : 0.15, ease: EASE_OUT }}
              className="mt-6 space-y-5 sm:mt-8"
              onSubmit={(e) => { void handleSubmit(e); }}
            >
              <InlineMessage message={error} tone="error" />

              <div className="space-y-4">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="firstName" className="block text-sm font-medium text-gray-700">
                      First Name
                    </label>
                    <input
                      id="firstName"
                      name="firstName"
                      type="text"
                      autoComplete="given-name"
                      required
                      className={`${AUTH_INPUT_CLASS} mt-1`}
                      placeholder="First name"
                      value={formData.firstName}
                      onChange={handleChange}
                    />
                  </div>
                  <div>
                    <label htmlFor="lastName" className="block text-sm font-medium text-gray-700">
                      Last Name
                    </label>
                    <input
                      id="lastName"
                      name="lastName"
                      type="text"
                      autoComplete="family-name"
                      required
                      className={`${AUTH_INPUT_CLASS} mt-1`}
                      placeholder="Last name"
                      value={formData.lastName}
                      onChange={handleChange}
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="phone" className="block text-sm font-medium text-gray-700">
                    Malaysian phone
                  </label>
                  <div className="relative mt-1">
                    <input
                      id="phone"
                      name="phone"
                      type="tel"
                      autoComplete="tel"
                      required
                      className={`${AUTH_INPUT_CLASS} pr-10`}
                      placeholder="012-3456789"
                      value={formData.phone}
                      onChange={handleChange}
                    />
                    <FieldCheck show={phoneLooksValid} />
                  </div>
                  <p className="mt-1 text-xs text-gray-500">
                    Use the same number as your order so we can link your history.
                  </p>
                </div>

                <div>
                  <label htmlFor="email" className="block text-sm font-medium text-gray-700">
                    Email Address
                  </label>
                  <div className="relative mt-1">
                    <input
                      id="email"
                      name="email"
                      type="email"
                      autoComplete="email"
                      required
                      className={`${AUTH_INPUT_CLASS} pr-10`}
                      placeholder="Email address"
                      value={formData.email}
                      onChange={handleChange}
                    />
                    <FieldCheck show={emailLooksValid} />
                  </div>
                </div>

                <div>
                  <label htmlFor="password" className="block text-sm font-medium text-gray-700">
                    Password
                  </label>
                  <input
                    id="password"
                    name="password"
                    type="password"
                    autoComplete="new-password"
                    required
                    className={`${AUTH_INPUT_CLASS} mt-1`}
                    placeholder="Password (min 6 characters)"
                    value={formData.password}
                    onChange={handleChange}
                  />
                </div>

                <div>
                  <label htmlFor="confirmPassword" className="block text-sm font-medium text-gray-700">
                    Confirm Password
                  </label>
                  <input
                    id="confirmPassword"
                    name="confirmPassword"
                    type="password"
                    autoComplete="new-password"
                    required
                    className={`${AUTH_INPUT_CLASS} mt-1`}
                    placeholder="Confirm password"
                    value={formData.confirmPassword}
                    onChange={handleChange}
                  />
                </div>
              </div>

              <div>
                <ButtonMorph
                  type="submit"
                  state={submitState}
                  idleLabel="Create account"
                  busyLabel="Creating account"
                  successLabel="Account created"
                  onClick={() => undefined}
                  className={AUTH_PRIMARY_BUTTON_CLASS}
                />
              </div>
            </motion.form>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};

export default RegisterPage;
