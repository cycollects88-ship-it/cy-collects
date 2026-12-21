import React, { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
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
import {
  ButtonMorph,
  CheckDraw,
  EASE_OUT,
  FadeUp,
  Stagger,
  useMotionPreference,
  type ButtonMorphState,
} from "../../components/motion";
import {
  ADMIN_DESKTOP_BACK_LINK_CLASS,
  useAdminChromeBack,
} from "../components/AdminChromeContext";

interface CreateFormState {
  customerName: string;
  customerPhone: string;
  storeId: string;
  yearMonth: string;
  notes: string;
}

/** What the confirmation card needs after a successful create. */
interface CreatedOrderInfo {
  orderId: string;
  code: string;
  batchId: string;
  customerName: string;
}

/** Input styling: 16px on phones (no iOS zoom), a focus ring that fades in. */
const FIELD_CLASS =
  "w-full min-h-touch rounded-lg border border-gray-300 bg-white px-3 py-2 text-base transition-[box-shadow,border-color] duration-150 focus:border-[#7D78A3] focus:outline-none focus:ring-2 focus:ring-[#7D78A3]/40 motion-reduce:transition-none md:min-h-0 md:text-sm";

const LABEL_CLASS = "mb-1 block text-sm font-medium text-gray-700";

/** Messages thrown by createManualOrder that are already plain and useful. */
const SELLER_SAFE_ERROR_PREFIXES: ReadonlyArray<string> = [
  "Customer name is required",
  "Customer phone must be",
  "Pickup store not found",
];

const CREATE_FALLBACK_ERROR =
  "Couldn't create the order - check the details and try again.";

/**
 * Turns a thrown error into seller-safe copy. Known validation messages pass
 * through; everything else is logged to the console and replaced.
 *
 * @param err - The caught value.
 * @returns A human message with no developer text.
 */
function toSellerError(err: unknown): string {
  if (
    err instanceof Error &&
    SELLER_SAFE_ERROR_PREFIXES.some((prefix) => err.message.startsWith(prefix))
  ) {
    return err.message;
  }
  console.error("Order create failed:", err);
  return CREATE_FALLBACK_ERROR;
}

/**
 * Manual order create: no line items; packing photo optional (does not mean packed).
 * Success lands on a confirmation card with next steps instead of a redirect.
 * On phones the page title lives in the AdminLayout top bar.
 */
const OrderCreatePage: React.FC = () => {
  const { user } = useAuthContext();
  const { reduced } = useMotionPreference();
  useAdminChromeBack({ backTo: "/admin/orders", backLabel: "Orders" });

  const [stores, setStores] = useState<OpsStoreRow[]>([]);
  const [loadingStores, setLoadingStores] = useState<boolean>(true);
  const [submitState, setSubmitState] = useState<ButtonMorphState>("idle");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [phoneHint, setPhoneHint] = useState<string | null>(null);
  const [created, setCreated] = useState<CreatedOrderInfo | null>(null);
  const [confirmationReady, setConfirmationReady] = useState<boolean>(false);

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
      console.error("Store load failed:", error);
      setErrorMessage("Couldn't load stores - refresh the page to retry.");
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

  // Revoke the preview object URL when it is replaced or the page unmounts.
  useEffect(() => {
    return () => {
      if (photoPreview !== null) {
        URL.revokeObjectURL(photoPreview);
      }
    };
  }, [photoPreview]);

  /**
   * Lookup-only phone reuse on blur. Does not create orphan customer rows.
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
      setPhoneHint("New customer. Details save when you create the order.");
      return;
    }
    if (form.customerName.trim().length === 0) {
      setForm((prev) => ({ ...prev, customerName: data.name }));
    }
    const linkedNote =
      data.auth_user_id !== null ? " · has an account" : " · no account yet";
    setPhoneHint(
      ["Saved customer: ", data.name, linkedNote, "."].join("")
    );
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    // Enter in a field can submit while the button is busy; ignore it.
    if (submitState !== "idle") {
      return;
    }
    setErrorMessage(null);

    if (!user) {
      setErrorMessage("Sign in to create orders.");
      return;
    }
    if (form.storeId.trim().length === 0) {
      setErrorMessage("Pickup store is required.");
      return;
    }

    setSubmitState("busy");
    try {
      let packingPhotoRef: string | null = null;
      if (photoFile !== null) {
        packingPhotoRef = await uploadPackingPhoto(supabase, photoFile);
        if (packingPhotoRef === null) {
          setErrorMessage(
            "Couldn't upload the order photo, so no order was created. Try again or remove the photo."
          );
          setSubmitState("idle");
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
      setCreated({
        orderId: result.order.id,
        code: result.order.code,
        batchId: result.batch.id,
        customerName: result.order.customer_name,
      });
      // Button shows its check; onSettled then reveals the confirmation card.
      setSubmitState("success");
    } catch (err) {
      setErrorMessage(toSellerError(err));
      setSubmitState("idle");
    }
  };

  /** Clears the person and photo for another order; keeps store and month. */
  const handleCreateAnother = () => {
    setCreated(null);
    setConfirmationReady(false);
    setSubmitState("idle");
    setErrorMessage(null);
    setPhoneHint(null);
    setPhotoFile(null);
    setPhotoPreview(null);
    setForm((prev) => ({
      ...prev,
      customerName: "",
      customerPhone: "",
      notes: "",
    }));
  };

  const showConfirmation = created !== null && confirmationReady;
  const swapTransition = { duration: reduced ? 0 : 0.12, ease: "easeOut" } as const;

  return (
    <div className="max-w-2xl space-y-4 md:space-y-6">
      <div>
        <Link to="/admin/orders" className={ADMIN_DESKTOP_BACK_LINK_CLASS}>
          ← Back to orders
        </Link>
        {/* Phones: the AdminLayout top bar owns the title. */}
        <h1 className="hidden text-2xl font-bold text-gray-900 lg:mt-1 lg:block">
          New order
        </h1>
      </div>

      <AnimatePresence initial={false}>
        {errorMessage !== null && !showConfirmation && (
          <motion.div
            key="create-error"
            role="alert"
            initial={{ opacity: 0, y: reduced ? 0 : -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reduced ? 0 : 0.15, ease: EASE_OUT }}
            className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
          >
            {errorMessage}
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence mode="wait" initial={false}>
        {showConfirmation && created !== null ? (
          <motion.div
            key="created"
            role="status"
            initial={{ opacity: 0, y: reduced ? 0 : 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: reduced ? 0 : 0.25, ease: EASE_OUT }}
            className="rounded-xl border border-[#7D78A3]/25 bg-white p-4 shadow-sm sm:p-6"
          >
            <div className="flex items-center gap-3">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#7D78A3]/10 text-[#5f5a86]">
                <CheckDraw size={28} strokeWidth={3} />
              </span>
              <div className="min-w-0">
                <p className="font-mono text-2xl font-bold tracking-wide text-gray-900">
                  {created.code}
                </p>
                <p className="text-sm text-gray-600">
                  {["Order for ", created.customerName, " is created and in the packing queue."].join("")}
                </p>
              </div>
            </div>

            <Stagger className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2" staggerMs={60}>
              <FadeUp>
                <Link
                  to={`/admin/orders/${created.orderId}`}
                  state={{ justCreated: true }}
                  className="cy-press flex min-h-[48px] items-center justify-center rounded-lg bg-[#7D78A3] px-4 text-base font-semibold text-white hover:bg-[#5f5a86]"
                >
                  Open detail
                </Link>
              </FadeUp>
              <FadeUp>
                <Link
                  to={`/admin/batches/${created.batchId}/packing`}
                  className="cy-press flex min-h-[48px] items-center justify-center rounded-lg border border-[#7D78A3] bg-white px-4 text-base font-semibold text-[#5f5a86] hover:bg-[#A29CBB]/20"
                >
                  Packing
                </Link>
              </FadeUp>
            </Stagger>

            <button
              type="button"
              onClick={handleCreateAnother}
              className="cy-press mt-3 inline-flex min-h-touch items-center text-sm font-medium text-gray-600 hover:text-gray-900"
            >
              Create another order
            </button>
          </motion.div>
        ) : (
          <motion.form
            key="form"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={swapTransition}
            onSubmit={(event) => {
              void handleSubmit(event);
            }}
            className="space-y-5 rounded-lg border border-gray-200 bg-white p-4 shadow-sm sm:p-6"
          >
            <div>
              <label htmlFor="customerName" className={LABEL_CLASS}>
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
                className={FIELD_CLASS}
              />
            </div>

            <div>
              <label htmlFor="customerPhone" className={LABEL_CLASS}>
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
                className={FIELD_CLASS}
              />
              {phoneHint !== null && (
                <p className="mt-1 text-xs text-gray-500">{phoneHint}</p>
              )}
            </div>

            <div>
              <label htmlFor="storeId" className={LABEL_CLASS}>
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
                className={FIELD_CLASS}
              >
                {stores.length === 0 ? (
                  <option value="">No pickup store yet</option>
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
              <label htmlFor="yearMonth" className={LABEL_CLASS}>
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
                className={FIELD_CLASS}
              />
              <p className="mt-1 text-xs text-gray-500">
                Orders in the same calendar month share one batch code.
              </p>
            </div>

            <div>
              <label htmlFor="packingPhoto" className={LABEL_CLASS}>
                Order photo (optional)
              </label>
              <p className="mt-1 text-xs text-gray-500">
                Proof of what&apos;s in this order, for your records and for the customer to check.
              </p>
              <input
                id="packingPhoto"
                type="file"
                accept="image/*"
                onChange={(event) => {
                  const file = event.target.files && event.target.files[0]
                    ? event.target.files[0]
                    : null;
                  setPhotoFile(file);
                  // The effect cleanup revokes the previous URL when this state changes.
                  setPhotoPreview(file ? URL.createObjectURL(file) : null);
                }}
                className="w-full text-sm text-gray-600 file:mr-3 file:min-h-touch file:rounded-lg file:border-0 file:bg-[#7D78A3]/10 file:px-4 file:text-sm file:font-medium file:text-[#5f5a86]"
              />
              {photoPreview !== null && (
                <img
                  src={photoPreview}
                  alt="Selected order preview"
                  className="mt-3 max-h-48 rounded-lg border border-gray-200 object-contain"
                />
              )}
            </div>

            <div>
              <label htmlFor="notes" className={LABEL_CLASS}>
                Notes (optional)
              </label>
              <textarea
                id="notes"
                rows={3}
                value={form.notes}
                onChange={(event) =>
                  setForm((prev) => ({ ...prev, notes: event.target.value }))
                }
                className={FIELD_CLASS}
              />
            </div>

            <div className="flex flex-col gap-2 pt-2 sm:flex-row sm:items-center sm:gap-3">
              {/* The form's onSubmit does the work; the button just submits. */}
              <ButtonMorph
                type="submit"
                state={submitState}
                idleLabel="Create order"
                busyLabel="Creating"
                successLabel="Created"
                settleMs={500}
                onClick={() => undefined}
                onSettled={() => setConfirmationReady(true)}
                disabled={loadingStores || stores.length === 0}
                className="w-full rounded-lg bg-[#7D78A3] px-5 text-base font-semibold text-white hover:bg-[#5f5a86] disabled:opacity-50 sm:w-auto md:text-sm"
              />
              <Link
                to="/admin/orders"
                className="inline-flex min-h-touch items-center justify-center text-sm text-gray-600 hover:text-gray-900"
              >
                Cancel
              </Link>
            </div>
          </motion.form>
        )}
      </AnimatePresence>
    </div>
  );
};

export default OrderCreatePage;
