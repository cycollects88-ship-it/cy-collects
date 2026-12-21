import React, { useState, useEffect, useCallback } from "react";
import { Link } from "react-router-dom";
import { useAuthContext } from "../contexts/AuthContext";
import { useUserDetailsContext } from "../contexts/UserDetailsContext";
import { supabase } from "../utils/supabase-client";
import { motion } from "framer-motion";
import {
  attachGuestOrdersByPhone,
  describeGuestAttachError,
  listLinkedCustomerOrders,
  type LinkedCustomerOrder,
} from "../ops/guestAttach";
import { normalizeMalaysiaPhone, formatPhoneForDisplay } from "../ops/phone";
import { ORDER_STATUS_CUSTOMER_LABELS } from "../ops/types";
import {
  AUTH_INPUT_CLASS,
  AUTH_INPUT_READONLY_CLASS,
  AUTH_PRIMARY_BUTTON_CLASS,
} from "../components/auth/authStyles";
import InlineMessage from "../components/auth/InlineMessage";
import {
  ArrivalHighlight,
  ButtonMorph,
  CountTick,
  FadeUp,
  SkeletonRow,
  Stagger,
} from "../components/motion";
import type { ButtonMorphState } from "../components/motion";

/** Inputs are 16px below md (no iOS zoom) and 44px tall; md+ drops to the compact size. */
const PROFILE_INPUT_CLASS = `${AUTH_INPUT_CLASS} md:text-sm`;

/** The Save buttons are right-aligned from sm up and full width on phones. */
const PROFILE_BUTTON_CLASS = `${AUTH_PRIMARY_BUTTON_CLASS} sm:w-auto sm:px-6`;

/** Only the first few linked orders animate in; the rest simply appear. */
const MAX_ANIMATED_ORDERS = 5;

/**
 * Profile Page component
 * Allows users to view and edit their profile information
 */
const ProfilePage: React.FC = () => {
  const { user, updatePassword } = useAuthContext();
  const { userDetails } = useUserDetailsContext();

  const [email, setEmail] = useState<string>("");
  const [displayName, setDisplayName] = useState<string>("");
  const [phoneNumber, setPhoneNumber] = useState<string>("");
  const [currentPassword, setCurrentPassword] = useState<string>("");
  const [newPassword, setNewPassword] = useState<string>("");
  const [confirmPassword, setConfirmPassword] = useState<string>("");
  /** Message under the profile Save button. */
  const [profileMessage, setProfileMessage] = useState<{ text: string; tone: "success" | "error" } | null>(null);
  /** Message under the password Save button. */
  const [passwordMessage, setPasswordMessage] = useState<{ text: string; tone: "success" | "error" } | null>(null);
  const [profileState, setProfileState] = useState<ButtonMorphState>("idle");
  const [passwordState, setPasswordState] = useState<ButtonMorphState>("idle");
  /** Counters that bump when a field was actually saved, to wash it once. */
  const [savedDisplayNameCount, setSavedDisplayNameCount] = useState<number>(0);
  const [savedPhoneCount, setSavedPhoneCount] = useState<number>(0);
  const [linkedOrders, setLinkedOrders] = useState<LinkedCustomerOrder[]>([]);
  const [linkedOrdersLoading, setLinkedOrdersLoading] = useState<boolean>(false);

  /**
   * Loads ops orders attached to this account via phone link.
   */
  const refreshLinkedOrders = useCallback(async (): Promise<void> => {
    setLinkedOrdersLoading(true);
    try {
      const orders = await listLinkedCustomerOrders(supabase);
      setLinkedOrders(orders);
    } catch (err) {
      console.error("Failed to load linked orders:", err);
      setLinkedOrders([]);
    } finally {
      setLinkedOrdersLoading(false);
    }
  }, []);

  useEffect(() => {
    if (user?.email) {
      setEmail(user.email);
    }
    if (user?.user_metadata?.display_name) {
      setDisplayName(user.user_metadata.display_name);
    }
    if (user?.user_metadata?.phone_number) {
      const stored = user.user_metadata.phone_number;
      if (typeof stored === "string") {
        setPhoneNumber(formatPhoneForDisplay(stored));
      }
    }
  }, [user]);

  useEffect(() => {
    if (user === null) {
      setLinkedOrders([]);
      return;
    }
    void refreshLinkedOrders();
  }, [user, refreshLinkedOrders]);

  /**
   * Handle profile update (display name and phone number)
   */
  const handleProfileUpdate = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault();
    // Ignore a second submit while a save is running or settling.
    if (profileState !== "idle") {
      return;
    }
    setProfileMessage(null);
    setProfileState("busy");

    try {
      const metadataUpdates: { display_name?: string; phone_number?: string } = {};

      if (displayName !== user?.user_metadata?.display_name) {
        metadataUpdates.display_name = displayName;
      }

      const trimmedPhone = phoneNumber.trim();
      let normalizedPhone: string | null = null;
      if (trimmedPhone.length > 0) {
        normalizedPhone = normalizeMalaysiaPhone(trimmedPhone);
        if (normalizedPhone === null) {
          setProfileMessage({ text: describeGuestAttachError("invalid_phone"), tone: "error" });
          setProfileState("idle");
          return;
        }
        if (normalizedPhone !== user?.user_metadata?.phone_number) {
          metadataUpdates.phone_number = normalizedPhone;
        }
      }

      if (Object.keys(metadataUpdates).length > 0) {
        const { error } = await supabase.auth.updateUser({
          data: metadataUpdates,
        });
        if (error) {
          console.error("Error updating profile:", error);
          setProfileMessage({ text: "Could not update profile. Try again.", tone: "error" });
          setProfileState("idle");
          return;
        }
      }

      if (normalizedPhone !== null) {
        const attachResult = await attachGuestOrdersByPhone(supabase, normalizedPhone);
        if (!attachResult.ok) {
          setProfileMessage({ text: describeGuestAttachError(attachResult.error), tone: "error" });
          setProfileState("idle");
          return;
        }
        await refreshLinkedOrders();
        setProfileMessage({
          text:
            attachResult.ordersRelinked > 0
              ? "Profile updated. Past orders for this phone are on your account."
              : "Profile updated successfully.",
          tone: "success",
        });
      } else {
        setProfileMessage({ text: "Profile updated successfully!", tone: "success" });
      }

      // Wash only the fields that were really saved.
      if (metadataUpdates.display_name !== undefined) {
        setSavedDisplayNameCount((previous) => previous + 1);
      }
      if (metadataUpdates.phone_number !== undefined) {
        setSavedPhoneCount((previous) => previous + 1);
      }
      setProfileState("success");
    } catch (error) {
      setProfileMessage({ text: "An error occurred while updating profile", tone: "error" });
      console.error("Profile update exception:", error);
      setProfileState("idle");
    }
  };

  /**
   * Handle password change
   */
  const handlePasswordChange = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault();
    if (passwordState !== "idle") {
      return;
    }
    setPasswordMessage(null);

    // Validate passwords
    if (!newPassword || !confirmPassword) {
      setPasswordMessage({ text: "Please fill in all password fields", tone: "error" });
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordMessage({ text: "New passwords do not match", tone: "error" });
      return;
    }

    if (newPassword.length < 6) {
      setPasswordMessage({ text: "Password must be at least 6 characters", tone: "error" });
      return;
    }

    try {
      setPasswordState("busy");
      const { error } = await updatePassword(newPassword);

      if (error) {
        setPasswordMessage({ text: "Could not update password. Try again.", tone: "error" });
        setPasswordState("idle");
      } else {
        setPasswordMessage({ text: "Password updated successfully!", tone: "success" });
        setCurrentPassword("");
        setNewPassword("");
        setConfirmPassword("");
        setPasswordState("success");
      }
    } catch (error) {
      setPasswordMessage({ text: "An error occurred while updating password", tone: "error" });
      console.error(error);
      setPasswordState("idle");
    }
  };

  const animatedOrders = linkedOrders.slice(0, MAX_ANIMATED_ORDERS);
  const plainOrders = linkedOrders.slice(MAX_ANIMATED_ORDERS);

  /** One linked-order card (shared by the animated and plain lists). */
  const renderOrderCard = (order: LinkedCustomerOrder): React.ReactElement => (
    <div className="flex flex-col gap-2 rounded-lg border border-gray-200 bg-white p-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0">
        <p className="font-mono text-sm font-semibold text-gray-900">{order.code}</p>
        <p className="text-sm text-gray-600">
          {[
            ORDER_STATUS_CUSTOMER_LABELS[order.status],
            order.monthlyBatchCode,
            order.storeName,
          ].join(" · ")}
        </p>
      </div>
      <Link
        to={order.trackingUrlPath}
        className="cy-press inline-flex min-h-touch items-center justify-center rounded-lg border border-cy-brand/40 px-4 text-sm font-medium text-cy-deep hover:bg-cy-brand/10"
      >
        Track
      </Link>
    </div>
  );

  return (
    <div className="min-h-screen bg-gray-50 py-6 px-4 sm:py-12 sm:px-6 lg:px-8">
      <div className="max-w-3xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
        >
          {/* Page Header */}
          <div className="mb-6 sm:mb-8">
            <h1 className="text-3xl font-bold text-gray-900">My Profile</h1>
            <p className="mt-2 text-gray-600">Manage your account settings and preferences</p>
          </div>

          {/* Profile Information Card */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden mb-6">
            <div className="px-4 py-4 sm:px-6 border-b border-gray-200 bg-gray-50">
              <h2 className="text-lg font-semibold text-gray-900">Profile Information</h2>
            </div>
            <form
              onSubmit={(e) => {
                void handleProfileUpdate(e);
              }}
              className="p-4 sm:p-6 space-y-6"
            >
              {/* Display Name (Editable) */}
              <div>
                <label htmlFor="displayName" className="block text-sm font-medium text-gray-700 mb-2">
                  Display Name
                </label>
                <ArrivalHighlight changeKey={savedDisplayNameCount} className="rounded-lg">
                  <input
                    type="text"
                    id="displayName"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="Enter your display name"
                    autoComplete="nickname"
                    className={PROFILE_INPUT_CLASS}
                  />
                </ArrivalHighlight>
              </div>

              {/* Email (Read-only) */}
              <div>
                <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-2">
                  Email Address
                </label>
                <input
                  type="email"
                  id="email"
                  value={email}
                  disabled
                  className={AUTH_INPUT_READONLY_CLASS}
                />
                <p className="mt-1 text-sm text-gray-500">
                  Email address cannot be changed. Contact support if you need to update it.
                </p>
              </div>

              {/* Phone Number (Editable): guest to account match key */}
              <div>
                <label htmlFor="phoneNumber" className="block text-sm font-medium text-gray-700 mb-2">
                  Malaysian phone
                </label>
                <ArrivalHighlight changeKey={savedPhoneCount} className="rounded-lg">
                  <input
                    type="tel"
                    id="phoneNumber"
                    value={phoneNumber}
                    onChange={(e) => setPhoneNumber(e.target.value)}
                    placeholder="012-3456789"
                    autoComplete="tel"
                    className={PROFILE_INPUT_CLASS}
                  />
                </ArrivalHighlight>
                <p className="mt-1 text-sm text-gray-500">
                  Use the same number as your orders so we can link them here.
                </p>
              </div>

              {/* Role (Read-only) */}
              <div>
                <label htmlFor="role" className="block text-sm font-medium text-gray-700 mb-2">
                  Account Role
                </label>
                <input
                  type="text"
                  id="role"
                  value={userDetails?.role || "customer"}
                  disabled
                  className={`${AUTH_INPUT_READONLY_CLASS} capitalize`}
                />
              </div>

              {/* Account Created Date */}
              <div>
                <label htmlFor="created" className="block text-sm font-medium text-gray-700 mb-2">
                  Member Since
                </label>
                <input
                  type="text"
                  id="created"
                  value={user?.created_at ? new Date(user.created_at).toLocaleDateString("en-US", {
                    year: "numeric",
                    month: "long",
                    day: "numeric"
                  }) : "N/A"}
                  disabled
                  className={AUTH_INPUT_READONLY_CLASS}
                />
              </div>

              <InlineMessage
                message={profileMessage?.text ?? null}
                tone={profileMessage?.tone ?? "info"}
              />

              {/* Update Profile Button */}
              <div className="flex justify-end">
                <ButtonMorph
                  type="submit"
                  state={profileState}
                  idleLabel="Update Profile"
                  busyLabel="Updating"
                  successLabel="Saved"
                  onClick={() => undefined}
                  onSettled={() => setProfileState("idle")}
                  className={PROFILE_BUTTON_CLASS}
                />
              </div>
            </form>
          </div>

          {/* Change Password Card */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
            <div className="px-4 py-4 sm:px-6 border-b border-gray-200 bg-gray-50">
              <h2 className="text-lg font-semibold text-gray-900">Change Password</h2>
            </div>
            <div className="p-4 sm:p-6">
              <form
                onSubmit={(e) => {
                  void handlePasswordChange(e);
                }}
                className="space-y-6"
              >
                {/* Current Password */}
                <div>
                  <label htmlFor="currentPassword" className="block text-sm font-medium text-gray-700 mb-2">
                    Current Password
                  </label>
                  <input
                    type="password"
                    id="currentPassword"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    autoComplete="current-password"
                    className={PROFILE_INPUT_CLASS}
                    placeholder="Enter your current password"
                  />
                  <p className="mt-1 text-sm text-gray-500">
                    Note: For security, we don't verify your current password when changing it.
                  </p>
                </div>

                {/* New Password */}
                <div>
                  <label htmlFor="newPassword" className="block text-sm font-medium text-gray-700 mb-2">
                    New Password
                  </label>
                  <input
                    type="password"
                    id="newPassword"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    autoComplete="new-password"
                    className={PROFILE_INPUT_CLASS}
                    placeholder="Enter your new password"
                  />
                </div>

                {/* Confirm New Password */}
                <div>
                  <label htmlFor="confirmPassword" className="block text-sm font-medium text-gray-700 mb-2">
                    Confirm New Password
                  </label>
                  <input
                    type="password"
                    id="confirmPassword"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    autoComplete="new-password"
                    className={PROFILE_INPUT_CLASS}
                    placeholder="Confirm your new password"
                  />
                </div>

                <InlineMessage
                  message={passwordMessage?.text ?? null}
                  tone={passwordMessage?.tone ?? "info"}
                />

                {/* Submit Button */}
                <div className="flex justify-end">
                  <ButtonMorph
                    type="submit"
                    state={passwordState}
                    idleLabel="Update Password"
                    busyLabel="Updating"
                    successLabel="Saved"
                    onClick={() => undefined}
                    onSettled={() => setPasswordState("idle")}
                    className={PROFILE_BUTTON_CLASS}
                  />
                </div>
              </form>
            </div>
          </div>

          {/* Linked ops orders (guest to account by phone) */}
          <div className="mt-6 bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
            <div className="px-4 py-4 sm:px-6 border-b border-gray-200 bg-gray-50">
              <div className="flex items-baseline justify-between gap-3">
                <h2 className="text-lg font-semibold text-gray-900">Saved pickup orders</h2>
                {linkedOrders.length > 0 ? (
                  <CountTick
                    value={linkedOrders.length}
                    format={(count) => (count === 1 ? "1 order" : `${count} orders`)}
                    className="text-sm font-medium text-cy-deep"
                  />
                ) : null}
              </div>
              <p className="mt-1 text-sm text-gray-500">
                Orders linked to your account phone. Tracking still works without signing in.
              </p>
            </div>
            <div className="p-4 sm:p-6">
              {linkedOrdersLoading && linkedOrders.length === 0 ? (
                // Content-shaped skeletons instead of a lone spinner.
                <div aria-busy="true">
                  <SkeletonRow />
                  <SkeletonRow />
                </div>
              ) : linkedOrders.length === 0 ? (
                <div className="rounded-lg border border-dashed border-gray-300 px-4 py-8 text-center">
                  <p className="font-medium text-gray-800">No linked orders yet</p>
                  <p className="mt-1 text-sm text-gray-500">
                    Add the phone from your orders above, then tap Update Profile.
                  </p>
                </div>
              ) : (
                <div>
                  <p className="mb-3 text-sm text-cy-muted">We found these for you</p>
                  {/* The first few arrive with a short stagger; the rest just appear. */}
                  <Stagger staggerMs={60} className="space-y-3">
                    {animatedOrders.map((order) => (
                      <FadeUp key={order.orderId}>{renderOrderCard(order)}</FadeUp>
                    ))}
                  </Stagger>
                  {plainOrders.length > 0 ? (
                    <div className="mt-3 space-y-3">
                      {plainOrders.map((order) => (
                        <div key={order.orderId}>{renderOrderCard(order)}</div>
                      ))}
                    </div>
                  ) : null}
                </div>
              )}
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
};

export default ProfilePage;
