/**
 * Seller settings — overdue_threshold_days (AGENT-07).
 * Admin-gated via ProtectedRoute + AdminLayout.
 * Default 30 days ("1 month"); day granularity; clock from drop.
 */

import React, { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuthContext } from "../../contexts/AuthContext";
import {
  DEFAULT_OVERDUE_THRESHOLD_DAYS,
  fetchSellerSettings,
  updateOverdueThresholdDays,
  validateOverdueThresholdDaysInput,
  type SellerSettingsSnapshot,
} from "../../ops";
import { supabase } from "../../utils/supabase-client";

/**
 * Admin settings page for ops overdue threshold.
 */
const SellerSettingsPage: React.FC = () => {
  const { user } = useAuthContext();
  const [settings, setSettings] = useState<SellerSettingsSnapshot | null>(
    null
  );
  const [daysInput, setDaysInput] = useState<string>(
    String(DEFAULT_OVERDUE_THRESHOLD_DAYS)
  );
  const [loading, setLoading] = useState<boolean>(true);
  const [saving, setSaving] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const loadSettings = useCallback(async () => {
    setLoading(true);
    setErrorMessage(null);
    try {
      const snapshot = await fetchSellerSettings(supabase);
      setSettings(snapshot);
      setDaysInput(String(snapshot.overdueThresholdDays));
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Failed to load settings.";
      setErrorMessage(message);
      setSettings(null);
      setDaysInput(String(DEFAULT_OVERDUE_THRESHOLD_DAYS));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadSettings();
  }, [loadSettings]);

  const handleSave = async (
    event: React.FormEvent<HTMLFormElement>
  ): Promise<void> => {
    event.preventDefault();
    setSuccessMessage(null);

    const validationError = validateOverdueThresholdDaysInput(daysInput);
    if (validationError !== null) {
      setErrorMessage(validationError);
      return;
    }

    const parsed = Number(daysInput.trim());
    setSaving(true);
    setErrorMessage(null);

    try {
      const updated = await updateOverdueThresholdDays(supabase, {
        overdueThresholdDays: parsed,
        updatedBy: user !== null ? user.id : null,
      });
      setSettings(updated);
      setDaysInput(String(updated.overdueThresholdDays));
      setSuccessMessage("Overdue threshold saved.");
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Failed to save settings.";
      setErrorMessage(message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 max-w-xl">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Settings</h1>
        <p className="text-sm text-gray-600 mt-1">
          Overdue notifications for unfulfilled orders. Clock starts when an
          order becomes Ready during Prepare drop — not from create.
        </p>
      </div>

      {errorMessage !== null && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {errorMessage}
          <p className="mt-1 text-red-700">
            If tables are missing, apply{" "}
            <code className="text-xs">
              supabase/migrations/20261203000000_order_tracking_ops.sql
            </code>{" "}
            in the Supabase SQL Editor.
          </p>
        </div>
      )}

      {successMessage !== null && (
        <div className="rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800">
          {successMessage}
        </div>
      )}

      {loading ? (
        <div className="flex justify-center py-16">
          <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-[#7D78A3]" />
        </div>
      ) : (
        <form
          onSubmit={(event) => {
            void handleSave(event);
          }}
          className="bg-white border border-gray-200 rounded-lg shadow-sm p-6 space-y-5"
        >
          <div>
            <label
              htmlFor="overdue_threshold_days"
              className="block text-sm font-medium text-gray-800"
            >
              Overdue threshold (days)
            </label>
            <p className="text-xs text-gray-500 mt-1">
              Default 30 days (about 1 month). Day-level granularity. Dashboard
              notifies when an order is still not collected after this many
              whole days since drop Ready.
            </p>
            <div className="mt-3 flex items-center gap-3">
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
                  setSuccessMessage(null);
                }}
                className="w-28 rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#7D78A3] focus:border-[#7D78A3]"
                aria-describedby="overdue-help"
              />
              <span className="text-sm text-gray-600">days</span>
            </div>
            <p id="overdue-help" className="text-xs text-gray-500 mt-2">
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
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center justify-center px-4 py-2 rounded-lg bg-[#7D78A3] text-white text-sm font-medium hover:bg-[#5f5a86] transition-colors disabled:opacity-60"
            >
              {saving ? "Saving…" : "Save"}
            </button>
            <Link
              to="/admin/orders"
              className="inline-flex items-center px-4 py-2 rounded-lg border border-gray-300 text-gray-800 text-sm font-medium hover:bg-gray-50"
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
