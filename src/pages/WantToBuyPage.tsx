import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { useWantToBuyContext } from "../contexts/WantToBuyContext";
import { useAuthContext } from "../contexts/AuthContext";
import { supabase } from "../utils/supabase-client";
import { ButtonMorph, CheckDraw, FadeUp } from "../components/motion";
import type { ButtonMorphState } from "../components/motion";
import RequestConfirmation from "../components/shop/RequestConfirmation";

interface WantToBuyFormData {
  cardName: string;
  condition: string;
  mediaFile: File | null;
}

/** What the confirmation card echoes back (captured when the submit succeeds). */
type SubmittedRequest = {
  cardName: string;
  condition: string;
  hasImage: boolean;
};

/** Shared input look: 16px text (no iOS zoom) and a focus ring that eases in. */
const inputClass =
  "w-full px-4 py-3 min-h-touch text-base border border-gray-300 rounded-lg transition-shadow duration-200 focus:outline-none focus:ring-2 focus:ring-[#7D78A3] focus:border-transparent";

/**
 * Card Request Page
 * Dedicated page for submitting card requests
 * Requires authentication to submit
 */
const WantToBuyPage: React.FC = () => {
  const navigate = useNavigate();
  const { addWantToBuy } = useWantToBuyContext();
  const { user } = useAuthContext();

  const [formData, setFormData] = useState<WantToBuyFormData>({
    cardName: "",
    condition: "Any",
    mediaFile: null,
  });

  const [imagePreview, setImagePreview] = useState<string | null>(null);
  // Submit button morph: idle, busy, then success before the card folds in.
  const [submitState, setSubmitState] = useState<ButtonMorphState>("idle");
  const [isSubmitted, setIsSubmitted] = useState<boolean>(false);
  const [submitted, setSubmitted] = useState<SubmittedRequest | null>(null);
  const [error, setError] = useState<string | null>(null);
  // Soft, field-level message (not an alarm block).
  const [nameMessage, setNameMessage] = useState<string | null>(null);
  const [showProfilePrompt, setShowProfilePrompt] = useState<boolean>(false);

  const conditions = [
    "Any",
    "Mint/Near Mint",
    "Lightly Played",
    "Moderately Played",
    "Heavily Played",
    "Damaged",
  ];

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setFormData(prev => ({ ...prev, mediaFile: file }));

      // Create preview
      const reader = new FileReader();
      reader.onloadend = () => {
        if (typeof reader.result === "string") {
          setImagePreview(reader.result);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const uploadImage = async (file: File): Promise<string | null> => {
    try {
      const fileExt = file.name.split(".").pop();
      const fileName = `${Date.now()}-${Math.random().toString(36).substring(2)}.${fileExt}`;
      const filePath = `want-to-buy/${fileName}`;

      // Upload with upsert option to handle permissions
      const { error: uploadError } = await supabase.storage
        .from("media")
        .upload(filePath, file, {
          cacheControl: "3600",
          upsert: false
        });

      if (uploadError) {
        console.error("Error uploading image:", uploadError);
        // Try with public upload if regular upload fails
        const { error: publicUploadError } = await supabase.storage
          .from("media")
          .upload(filePath, file, {
            cacheControl: "3600",
            upsert: true
          });

        if (publicUploadError) {
          console.error("Error uploading image with upsert:", publicUploadError);
          return null;
        }
      }

      const { data } = supabase.storage
        .from("media")
        .getPublicUrl(filePath);

      return data.publicUrl;
    } catch (error) {
      console.error("Exception uploading image:", error);
      return null;
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // The button only blocks clicks; a native submit can still arrive while busy.
    if (submitState !== "idle") {
      return;
    }

    if (!user) {
      setError("You must be logged in to submit a card request.");
      return;
    }

    // Soft inline validation instead of the browser's alarm bubble
    if (formData.cardName.trim().length === 0) {
      setNameMessage("Add the card's name so we know what to look for.");
      document.getElementById("card-name")?.focus();
      return;
    }

    // Check if user has filled in their profile (display name and phone number)
    const displayName = user.user_metadata?.display_name?.trim();
    const phoneNumber = user.user_metadata?.phone_number?.trim();

    if (!displayName || !phoneNumber) {
      setShowProfilePrompt(true);
      return;
    }

    setSubmitState("busy");
    setError(null);
    setNameMessage(null);

    try {
      // Upload image if provided
      let mediaUrl: string | null = null;
      if (formData.mediaFile) {
        mediaUrl = await uploadImage(formData.mediaFile);
      }

      // Submit to database (payload is unchanged)
      const success = await addWantToBuy({
        card_name: formData.cardName,
        condition: formData.condition,
        media_url: mediaUrl,
        done: false,
      });

      if (success) {
        // Remember what was asked so the confirmation can echo it back.
        setSubmitted({
          cardName: formData.cardName.trim(),
          condition: formData.condition,
          hasImage: formData.mediaFile !== null,
        });
        // The button shows its check; onSettled then folds the form into the card.
        setSubmitState("success");
      } else {
        setError("We couldn't send that just now. Please try again.");
        setSubmitState("idle");
      }
    } catch (err) {
      console.error("Error submitting card request:", err);
      setError("Something went wrong. Please try again.");
      setSubmitState("idle");
    }
  };

  const handleInputChange = (field: keyof WantToBuyFormData, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    if (field === "cardName" && nameMessage) {
      setNameMessage(null);
    }
  };

  /** Starts a fresh request after a confirmation. */
  const handleRequestAnother = () => {
    setFormData({ cardName: "", condition: "Any", mediaFile: null });
    setImagePreview(null);
    setSubmitted(null);
    setError(null);
    setNameMessage(null);
    setSubmitState("idle");
    setIsSubmitted(false);
  };

  // Show profile completion prompt if user hasn't filled name/phone
  if (showProfilePrompt) {
    return (
      <div className="py-12">
        <FadeUp className="max-w-md mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-white rounded-xl shadow-2xl p-8 text-center">
            <div className="w-16 h-16 bg-cy-brand/15 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg className="w-8 h-8 text-cy-deep" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
              </svg>
            </div>
            <h3 className="text-xl font-semibold text-gray-900 mb-2">Complete Your Profile</h3>
            <p className="text-gray-600 mb-6">
              To submit a card request, we need your <strong>display name</strong> and <strong>phone number</strong>.
              This helps us contact you when we find your card!
            </p>
            <div className="bg-cy-surface border border-cy-brand/20 rounded-lg p-3 mb-6 text-left">
              <p className="text-sm text-cy-ink">
                <strong>Missing:</strong>
              </p>
              <ul className="list-disc list-inside text-sm text-cy-muted mt-1">
                {!user?.user_metadata?.display_name && <li>Display Name</li>}
                {!user?.user_metadata?.phone_number && <li>Phone Number</li>}
              </ul>
            </div>
            <div className="flex space-x-3">
              <button
                type="button"
                onClick={() => setShowProfilePrompt(false)}
                className="cy-press flex-1 min-h-touch px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors duration-200"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => navigate("/profile")}
                className="cy-press flex-1 min-h-touch px-4 py-2 bg-[#7D78A3] text-white rounded-lg hover:bg-[#A29CBB] transition-colors duration-200"
              >
                Go to Profile
              </button>
            </div>
          </div>
        </FadeUp>
      </div>
    );
  }

  // Show login prompt if not authenticated
  if (!user) {
    return (
      <div className="py-12">
        <FadeUp className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-white rounded-xl shadow-2xl overflow-hidden">
            <div className="bg-gradient-to-r from-[#7D78A3] to-[#A29CBB] px-6 py-8">
              <div className="text-center">
                <h2 className="text-2xl font-bold text-white mb-2">Request a Card</h2>
                <p className="text-white/90">Tell us what you're after - we'll try</p>
              </div>
            </div>

            <div className="p-8 sm:p-12 text-center">
              <div className="w-16 h-16 bg-cy-brand/15 rounded-full flex items-center justify-center mx-auto mb-4">
                <svg className="w-8 h-8 text-cy-deep" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                </svg>
              </div>
              <h3 className="text-xl font-semibold text-gray-900 mb-2">Login Required</h3>
              <p className="text-gray-600 mb-6">
                You need to be logged in to submit a card request. This helps us prevent spam and allows us to contact you about your request.
              </p>
              <div className="flex flex-col-reverse sm:flex-row justify-center gap-3">
                <button
                  type="button"
                  onClick={() => navigate("/")}
                  className="cy-press min-h-touch px-6 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors duration-200"
                >
                  Go Back
                </button>
                <button
                  type="button"
                  onClick={() => navigate("/login")}
                  className="cy-press min-h-touch px-6 py-2 bg-[#7D78A3] text-white rounded-lg hover:bg-[#A29CBB] transition-colors duration-200"
                >
                  Login
                </button>
              </div>
            </div>
          </div>
        </FadeUp>
      </div>
    );
  }

  const nameLooksValid = formData.cardName.trim().length >= 2;
  const formLocked = submitState !== "idle";

  return (
    <div className="py-8 sm:py-12">
      <FadeUp className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-4">
            Can't Find What You're Looking For?
          </h1>
          <p className="text-lg text-gray-600 max-w-2xl mx-auto">
            Submit a card request and we'll search our network of suppliers and collectors to find the cards you need.
          </p>
        </div>

        <div className="bg-white rounded-xl shadow-2xl overflow-hidden">
          {/* Header */}
          <div className="bg-gradient-to-r from-[#7D78A3] to-[#A29CBB] px-6 py-8">
            <div className="text-center">
              <h2 className="text-2xl font-bold text-white mb-2">Request a Card</h2>
              <p className="text-white/90">Tell us what you're after - we'll try</p>
            </div>
          </div>

          <AnimatePresence mode="wait" initial={false}>
            {/* Success: the form folds into a confirmation card */}
            {isSubmitted && submitted ? (
              <motion.div
                key="confirmation"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.2 }}
              >
                <RequestConfirmation
                  cardName={submitted.cardName}
                  condition={submitted.condition}
                  hasImage={submitted.hasImage}
                  actions={
                    <div className="flex flex-col-reverse sm:flex-row justify-center gap-3">
                      <button
                        type="button"
                        onClick={handleRequestAnother}
                        className="cy-press min-h-touch px-6 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors duration-200"
                      >
                        Request another card
                      </button>
                      <Link
                        to="/"
                        className="cy-press inline-flex min-h-touch items-center justify-center px-6 py-2 bg-[#7D78A3] text-white rounded-lg hover:bg-[#A29CBB] transition-colors duration-200"
                      >
                        Back to the shop
                      </Link>
                    </div>
                  }
                />
              </motion.div>
            ) : (
              <motion.form
                key="form"
                onSubmit={handleSubmit}
                noValidate
                exit={{ opacity: 0 }}
                transition={{ duration: 0.15 }}
                className="p-5 sm:p-8 space-y-8"
              >
                {/* Error Message: calm outline, slides in */}
                {error && (
                  <FadeUp>
                    <div role="alert" className="bg-cy-surface border border-cy-brand/30 rounded-lg p-4">
                      <p className="text-sm text-cy-ink">{error}</p>
                    </div>
                  </FadeUp>
                )}

                {/* Card Information */}
                <div>
                  <h3 className="text-xl font-semibold text-gray-900 mb-6 flex items-center">
                    <svg className="w-6 h-6 text-[#7D78A3] mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" />
                    </svg>
                    Card Details
                  </h3>

                  <div className="space-y-6">
                    <div>
                      <label htmlFor="card-name" className="block text-sm font-medium text-gray-700 mb-2">
                        Card Name *
                      </label>
                      <div className="relative">
                        <input
                          id="card-name"
                          type="text"
                          required
                          value={formData.cardName}
                          onChange={(e) => handleInputChange("cardName", e.target.value)}
                          aria-invalid={nameMessage !== null}
                          aria-describedby={nameMessage ? "card-name-message" : undefined}
                          className={`${inputClass} pr-12`}
                          placeholder="e.g., Charizard VMAX Rainbow Rare"
                        />
                        {/* Small field-level check once the name looks complete */}
                        {nameLooksValid ? (
                          <span className="pointer-events-none absolute inset-y-0 right-4 flex items-center">
                            <CheckDraw size={20} colorClassName="text-cy-deep" />
                          </span>
                        ) : null}
                      </div>
                      {nameMessage ? (
                        <FadeUp>
                          <p id="card-name-message" className="mt-2 text-sm text-cy-deep">
                            {nameMessage}
                          </p>
                        </FadeUp>
                      ) : null}
                    </div>

                    <div>
                      <label htmlFor="condition" className="block text-sm font-medium text-gray-700 mb-2">
                        Preferred Condition
                      </label>
                      <select
                        id="condition"
                        value={formData.condition}
                        onChange={(e) => handleInputChange("condition", e.target.value)}
                        className={`${inputClass} bg-white`}
                      >
                        {conditions.map(condition => (
                          <option key={condition} value={condition}>{condition}</option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label htmlFor="card-image" className="block text-sm font-medium text-gray-700 mb-2">
                        Card Image (Optional)
                      </label>
                      <p className="text-sm text-gray-500 mb-2">
                        Upload a reference image to help us identify the exact card you're looking for
                      </p>
                      <input
                        id="card-image"
                        type="file"
                        accept="image/*"
                        onChange={handleImageChange}
                        className={inputClass}
                      />
                      {imagePreview && (
                        <div className="mt-4">
                          <p className="text-sm text-gray-600 mb-2">Preview:</p>
                          <img
                            src={imagePreview}
                            alt="Preview"
                            className="w-48 h-48 object-cover rounded-lg border border-gray-200"
                          />
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Submit Button */}
                <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-3 pt-6 border-t border-gray-200">
                  <button
                    type="button"
                    onClick={() => navigate("/")}
                    className="cy-press min-h-touch px-8 py-3 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors duration-200 disabled:opacity-50"
                    disabled={formLocked}
                  >
                    Cancel
                  </button>
                  <ButtonMorph
                    type="submit"
                    state={submitState}
                    idleLabel="Submit Request"
                    busyLabel="Submitting"
                    successLabel="Sent"
                    // The native form submit does the work; onClick is intentionally empty.
                    onClick={() => undefined}
                    settleMs={600}
                    onSettled={() => {
                      // Fold the form into the confirmation card.
                      setIsSubmitted(true);
                      setSubmitState("idle");
                    }}
                    className="w-full sm:w-auto rounded-lg bg-[#7D78A3] px-8 py-3 text-white transition-colors duration-200 hover:bg-[#A29CBB]"
                  />
                </div>

                {/* Info Note */}
                <div className="bg-cy-surface border border-cy-brand/20 rounded-lg p-6">
                  <div className="flex items-start">
                    <svg className="w-6 h-6 text-cy-deep mt-1 mr-4 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    <div className="text-sm text-cy-ink">
                      <p className="font-medium mb-2">How it works:</p>
                      <ul className="list-disc list-inside space-y-1 text-cy-muted">
                        <li>We'll search our network of suppliers and collectors</li>
                        <li>If we find your card, we'll contact you with details</li>
                        <li>No obligation to purchase - we'll check availability first</li>
                        <li>Typically takes 1-7 business days to respond</li>
                      </ul>
                    </div>
                  </div>
                </div>
              </motion.form>
            )}
          </AnimatePresence>
        </div>
      </FadeUp>
    </div>
  );
};

export default WantToBuyPage;
