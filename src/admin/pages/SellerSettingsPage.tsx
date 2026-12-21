/**
 * Seller settings - overdue_threshold_days (AGENT-07, restyled by AGENT-UX-07).
 * Admin-gated via ProtectedRoute + AdminLayout.
 * Default 30 days ("1 month"); day granularity; clock from drop.
 *
 * On phones the page title lives in the AdminLayout top bar, so the H1 here
 * only shows from `lg` up.
 */

import React, { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { useAuthContext } from "../../contexts/AuthContext";
import {
  DEFAULT_OVERDUE_THRESHOLD_DAYS,
  fetchSellerSettings,
  updateOverdueThresholdDays,
  validateOverdueThresholdDaysInput,
  type SellerSettingsSnapshot,
} from "../../ops";
import { supabase } from "../../utils/supabase-client";
import {
  ArrivalHighlight,
  ButtonMorph,
  EASE_OUT,
  Skeleton,
  useMotionPreference,
  type ButtonMorphState,
} from "../../components/motion";

/** Which action produced the visible error, so Retry knows what to repeat. */
type SettingsErrorKind = "load" | "save" | "validation";

interface SettingsError {
  kind: SettingsErrorKind;
  message: string;
}

const LOAD_ERROR_MESSAGE = "Couldn't load your settings - try again.";
const SAVE_ERROR_MESSAGE = "Couldn't save the change - try again.";

/** 16px on phones (no iOS zoom), 44px tall, focus ring fades in. */
const INPUT_CLASS =
  "w-28 min-h-touch rounded-lg border border-gray-300 bg-white px-3 py-2 text-base text-gray-900 transition-[box-shadow,border-color] duration-150 focus:border-[#7D78A3] focus:outline-none focus:ring-2 focus:ring-[#7D78A3]/40 motion-reduce:transition-none md:min-h-0 md:text-sm";

/**
 * Admin settings page for ops overdue threshold.
 */
const SellerSettingsPage: React.FC = () => {
  const { user } = useAuthContext();
  const { reduced } = useMotionPreference();
  const [settings, setSettings] = useState<SellerSettingsSnapshot | null>(
    null
  );
  const [daysInput, setDaysInput] = useState<string>(
    String(DEFAULT_OVERDUE_THRESHOLD_DAYS)
  );
  const [loading, setLoading] = useState<boolean>(true);
  const [saveState, setSaveState] = useState<ButtonMorphState>("idle");
  const [settingsError, setSettingsError] = useState<SettingsError | null>(
    null
  );
  /** Bumped after each successful save so the field wash fires exactly then. */
  const [savedCount, setSavedCount] = useState<number>(0);

  const loadSettings = useCallback(async () => {
    setLoading(true);
    setSettingsError(null);
    try {
      const snapshot = await fetchSellerSettings(supabase);
      setSettings(snapshot);
      setDaysInput(String(snapshot.overdueThresholdDays));
    } catch (err) {
      // Raw error stays in the console; the seller sees plain words.
      console.error("Seller settings load failed:", err);
      setSettingsError({ kind: "load", message: LOAD_ERROR_MESSAGE });
      setSettings(null);
      setDaysInput(String(DEFAULT_OVERDUE_THRESHOLD_DAYS));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadSettings();
  }, [loadSettings]);

  /** Validates, then writes the threshold. Safe to call again as Retry. */
  const save = async (): Promise<void> => {
    if (saveState !== "idle") {
      return;
    }

    const validationError = validateOverdueThresholdDaysInput(daysInput);
    if (validationError !== null) {
      setSettingsError({ kind: "validation", message: validationError });
      return;
    }

    const parsed = Number(daysInput.trim());
    setSaveState("busy");
    setSettingsError(null);

    try {
      const updated = await updateOverdueThresholdDays(supabase, {
        overdueThresholdDays: parsed,
        updatedBy: user !== null ? user.id : null,
      });
      setSettings(updated);
      setDaysInput(String(updated.overdueThresholdDays));
      setSavedCount((count) => count + 1);
      setSaveState("success");
    } catch (err) {
      console.error("Seller settings save failed:", err);
      setSettingsError({ kind: "save", message: SAVE_ERROR_MESSAGE });
      setSaveState("idle");
    }
  };

  /** Repeats whichever action failed. */
  const retry = () => {
    if (settingsError === null) {
      return;
    }
    if (settingsError.kind === "load") {
      void loadSettings();
      return;
    }
    void save();
  };

  const showRetry =
    settingsError !== null && settingsError.kind !== "validation";

  return (
    <div className="max-w-xl space-y-6">
      <div>
        <h1 className="hidden text-2xl font-bold text-gray-900 lg:block">
          Settings
        </h1>
        <p className="hidden text-sm text-gray-600 lg:mt-1 lg:block">
          Get reminded when ready orders stay uncollected too long.
        </p>
      </div>

      <AnimatePresence initial={false}>
        {settingsError !== null && (
          <motion.div
            key="settings-error"
            role="alert"
            initial={reduced ? { opacity: 0 } : { opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduced ? { opacity: 0 } : { opacity: 0, y: -8 }}
            transition={{ duration: reduced ? 0 : 0.2, ease: EASE_OUT }}
            className="flex flex-col gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 sm:flex-row sm:items-center sm:justify-between"
          >
            <span>{settingsError.message}</span>
            {showRetry ? (
              <button
                type="button"
                onClick={retry}
                className="cy-press inline-flex min-h-touch items-center justify-center rounded-lg border border-red-300 bg-white px-4 text-sm font-medium text-red-800 hover:bg-red-100"
              >
                Retry
              </button>
            ) : null}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Screen readers hear the save even though the button carries the visual. */}
      <p className="sr-only" role="status" aria-live="polite">
        {saveState === "success" ? "Overdue threshold saved." : ""}
      </p>

      {loading ? (
        <div
          aria-busy="true"
          className="space-y-4 rounded-lg border border-gray-200 bg-white p-4 shadow-sm sm:p-6"
        >
          <Skeleton className="h-4 w-48 rounded" />
          <Skeleton className="h-3 w-full rounded" />
          <Skeleton className="h-11 w-28 rounded-lg" />
          <Skeleton className="h-11 w-32 rounded-lg" />
        </div>
      ) : (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            void save();
          }}
          className="space-y-5 rounded-lg border border-gray-200 bg-white p-4 shadow-sm sm:p-6"
        >
          <div>
            <label
              htmlFor="overdue_threshold_days"
              className="block text-sm font-medium text-gray-800"
            >
              Overdue threshold (days)
            </label>
            <p className="mt-1 text-xs text-gray-500">
              Default is 30 days. Count starts when the order is ready for pickup.
            </p>
            <div className="mt-3 flex items-center gap-3">
              <ArrivalHighlight changeKey={savedCount} className="rounded-lg">
                <input
                  id="overdue_threshold_days"
                  name="overdue_threshold_days"
                  type="number"
                  min={1}
                  step={1}
                  inputMode="numeric"
                  value={daysInput}
                  onChange={(event) => {
                    setDaysInput(event.target.value);
                    if (settingsError !== null && settingsError.kind === "validation") {
                      setSettingsError(null);
                    }
                  }}
                  className={INPUT_CLASS}
                  aria-describedby="overdue-help"
                />
              </ArrivalHighlight>
              <span className="text-sm text-gray-600">days</span>
            </div>
            <p id="overdue-help" className="mt-2 text-xs text-gray-500">
              Current saved value:{" "}
              {settings !== null
                ? settings.overdueThresholdDays
                : DEFAULT_OVERDUE_THRESHOLD_DAYS}{" "}
              days
              {settings !== null && settings.id.length === 0
                ? " (using default until first save)"
                : ""}
              .
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <ButtonMorph
              type="submit"
              state={saveState}
              idleLabel="Save"
              busyLabel="Saving"
              successLabel="Saved"
              onClick={() => undefined}
              onSettled={() => setSaveState("idle")}
              className="rounded-lg bg-[#7D78A3] px-5 text-sm font-medium text-white hover:bg-[#5f5a86]"
            />
            <Link
              to="/admin/orders"
              className="cy-press inline-flex min-h-touch items-center rounded-lg border border-gray-300 px-4 text-sm font-medium text-gray-800 hover:bg-gray-50"
            >
              Back to orders
            </Link>
          </div>
        </form>
      )}
    </div>
  );
};

export default SellerSettingsPage;
