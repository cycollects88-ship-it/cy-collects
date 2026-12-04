import React, { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { supabase } from "../../utils/supabase-client";
import { useAuthContext } from "../../contexts/AuthContext";
import {
  SEED_STORE_CODE,
  createManualOrder,
  normalizeMalaysiaPhone,
  readLastUsedStoreId,
  toYearMonth,
  uploadPackingPhoto,
  writeLastUsedStoreId,
  type OpsStoreRow,
} from "../../ops";

interface CreateFormState {
  customerName: string;
  customerPhone: string;
  storeId: string;
  yearMonth: string;
  notes: string;
}

/**
 * Manual order create — no line items; packing photo optional (≠ packed).
 */
const OrderCreatePage: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuthContext();
  const [stores, setStores] = useState<OpsStoreRow[]>([]);
  const [loadingStores, setLoadingStores] = useState<boolean>(true);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [phoneHint, setPhoneHint] = useState<string | null>(null);

  const [form, setForm] = useState<CreateFormState>({
    customerName: "",
    customerPhone: "",
    storeId: "",
    yearMonth: toYearMonth(new Date()),
    notes: "",
  });

  const loadStores = useCallback(async () => {
    setLoadingStores(true);
    const { data, error } = await supabase
      .from("stores")
      .select("*")
      .eq("active", true)
      .order("name", { ascending: true });

    if (error) {
      setErrorMessage(error.message);
      setStores([]);
      setLoadingStores(false);
      return;
    }

    const rows = data ?? [];
    setStores(rows);

    const lastUsed = readLastUsedStoreId();
    const lastMatch = lastUsed
      ? rows.find((store) => store.id === lastUsed)
      : undefined;
    const seedMatch = rows.find((store) => store.store_code === SEED_STORE_CODE);
    const defaultStore = lastMatch ?? seedMatch ?? rows[0];

    if (defaultStore) {
      setForm((prev) => ({
        ...prev,
        storeId: prev.storeId.length > 0 ? prev.storeId : defaultStore.id,
      }));
    }
    setLoadingStores(false);
  }, []);

  useEffect(() => {
    void loadStores();
  }, [loadStores]);

  useEffect(() => {
    return () => {
      if (photoPreview !== null) {
        URL.revokeObjectURL(photoPreview);
      }
    };
  }, [photoPreview]);

  /**
   * Lookup-only phone reuse on blur — does not create orphan customer rows.
   */
  const onPhoneBlurLookupOnly = async () => {
    const normalized = normalizeMalaysiaPhone(form.customerPhone);
    if (!normalized) {
      setPhoneHint(null);
      return;
    }
    const { data, error } = await supabase
      .from("ops_customers")
      .select("id, name, phone, auth_user_id")
      .eq("phone", normalized)
      .maybeSingle();
    if (error || !data) {
      setPhoneHint("New customer — will be saved on create (guest OK).");
      return;
    }
    if (form.customerName.trim().length === 0) {
      setForm((prev) => ({ ...prev, customerName: data.name }));
    }
    const linkedNote =
      data.auth_user_id !== null ? " · account linked by phone" : " · guest";
    setPhoneHint(
      ["Reusing saved customer: ", data.name, linkedNote, "."].join("")
    );
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setErrorMessage(null);

    if (!user) {
      setErrorMessage("You must be signed in as admin to create orders.");
      return;
    }
    if (form.storeId.trim().length === 0) {
      setErrorMessage("Pickup store is required.");
      return;
    }

    setSubmitting(true);
    try {
      let packingPhotoRef: string | null = null;
      if (photoFile !== null) {
        packingPhotoRef = await uploadPackingPhoto(supabase, photoFile);
        if (packingPhotoRef === null) {
          setErrorMessage(
            "Failed to upload packing photo. Order was not created. Check the media storage bucket."
          );
          setSubmitting(false);
          return;
        }
      }

      const result = await createManualOrder(supabase, {
        customerName: form.customerName,
        customerPhone: form.customerPhone,
        storeId: form.storeId,
        yearMonth: form.yearMonth,
        notes: form.notes,
        packingPhotoRef,
        createdBy: user.id,
      });

      writeLastUsedStoreId(form.storeId);
      navigate(`/admin/orders/${result.order.id}`, {
        state: { justCreated: true },
      });
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Failed to create order.";
      setErrorMessage(message);
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <Link
          to="/admin/orders"
          className="text-sm text-[#7D78A3] hover:underline"
        >
          ← Back to orders
        </Link>
        <h1 className="text-2xl font-bold text-gray-900 mt-2">New order</h1>
        <p className="text-sm text-gray-600 mt-1">
          Manual create only — no line items. Packing photo is proof of contents,
          not status Packed.
        </p>
      </div>

      {errorMessage !== null && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {errorMessage}
        </div>
      )}

      <form
        onSubmit={(event) => {
          void handleSubmit(event);
        }}
        className="bg-white border border-gray-200 rounded-lg shadow-sm p-6 space-y-5"
      >
        <div>
          <label
            htmlFor="customerName"
            className="block text-sm font-medium text-gray-700 mb-1"
          >
            Customer name
          </label>
          <input
            id="customerName"
            type="text"
            required
            value={form.customerName}
            onChange={(event) =>
              setForm((prev) => ({ ...prev, customerName: event.target.value }))
            }
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#7D78A3]"
          />
        </div>

        <div>
          <label
            htmlFor="customerPhone"
            className="block text-sm font-medium text-gray-700 mb-1"
          >
            Customer phone (MY)
          </label>
          <input
            id="customerPhone"
            type="tel"
            required
            placeholder="012-3456789"
            value={form.customerPhone}
            onChange={(event) =>
              setForm((prev) => ({
                ...prev,
                customerPhone: event.target.value,
              }))
            }
            onBlur={() => {
              void onPhoneBlurLookupOnly();
            }}
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#7D78A3]"
          />
          {phoneHint !== null && (
            <p className="mt-1 text-xs text-gray-500">{phoneHint}</p>
          )}
        </div>

        <div>
          <label
            htmlFor="storeId"
            className="block text-sm font-medium text-gray-700 mb-1"
          >
            Pickup store
          </label>
          <select
            id="storeId"
            required
            disabled={loadingStores}
            value={form.storeId}
            onChange={(event) =>
              setForm((prev) => ({ ...prev, storeId: event.target.value }))
            }
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#7D78A3] bg-white"
          >
            {stores.length === 0 ? (
              <option value="">No stores — apply migration seed</option>
            ) : (
              stores.map((store) => (
                <option key={store.id} value={store.id}>
                  {[store.name, " (", store.store_code, ")"].join("")}
                </option>
              ))
            )}
          </select>
        </div>

        <div>
          <label
            htmlFor="yearMonth"
            className="block text-sm font-medium text-gray-700 mb-1"
          >
            Sale month (monthly batch)
          </label>
          <input
            id="yearMonth"
            type="month"
            required
            value={form.yearMonth}
            onChange={(event) =>
              setForm((prev) => ({ ...prev, yearMonth: event.target.value }))
            }
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#7D78A3]"
          />
          <p className="mt-1 text-xs text-gray-500">
            Weeks in the same month share one batch (e.g. DEC26TAY). Empty months
            get no batch until the first sale.
          </p>
        </div>

        <div>
          <label
            htmlFor="packingPhoto"
            className="block text-sm font-medium text-gray-700 mb-1"
          >
            Packing photo (sales / confirmation)
          </label>
          <input
            id="packingPhoto"
            type="file"
            accept="image/*"
            onChange={(event) => {
              const file = event.target.files && event.target.files[0]
                ? event.target.files[0]
                : null;
              if (photoPreview !== null) {
                URL.revokeObjectURL(photoPreview);
              }
              setPhotoFile(file);
              setPhotoPreview(file ? URL.createObjectURL(file) : null);
            }}
            className="w-full text-sm text-gray-600"
          />
          <p className="mt-1 text-xs text-gray-500">
            Optional at create. Attaching a photo does not mark the order Packed.
          </p>
          {photoPreview !== null && (
            <img
              src={photoPreview}
              alt="Packing photo preview"
              className="mt-3 max-h-48 rounded-lg border border-gray-200 object-contain"
            />
          )}
        </div>

        <div>
          <label
            htmlFor="notes"
            className="block text-sm font-medium text-gray-700 mb-1"
          >
            Notes (optional)
          </label>
          <textarea
            id="notes"
            rows={3}
            value={form.notes}
            onChange={(event) =>
              setForm((prev) => ({ ...prev, notes: event.target.value }))
            }
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#7D78A3]"
          />
        </div>

        <div className="flex items-center gap-3 pt-2">
          <button
            type="submit"
            disabled={submitting || loadingStores || stores.length === 0}
            className="inline-flex items-center justify-center px-4 py-2 rounded-lg bg-[#7D78A3] text-white text-sm font-medium hover:bg-[#5f5a86] disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {submitting ? "Creating…" : "Create order"}
          </button>
          <Link
            to="/admin/orders"
            className="text-sm text-gray-600 hover:text-gray-900"
          >
            Cancel
          </Link>
        </div>
      </form>
    </div>
  );
};

export default OrderCreatePage;
