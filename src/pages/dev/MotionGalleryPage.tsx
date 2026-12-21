import React, { useCallback, useState } from "react";
import Toast from "../../components/Toast";
import {
  ArrivalHighlight,
  BreathingRing,
  ButtonMorph,
  CheckDraw,
  CountTick,
  FadeUp,
  FoilSheen,
  HoldToConfirm,
  Pressable,
  ProgressBar,
  ProgressRing,
  ScanSweep,
  Skeleton,
  SkeletonCard,
  SkeletonRow,
  SkeletonText,
  SparkleBurst,
  Spinner,
  Stagger,
  StickyActionBar,
  UndoRibbon,
  useDelayedFlag,
  useMotionPreference,
  useUndoWindow,
} from "../../components/motion";
import type { ButtonMorphState } from "../../components/motion";

/** Kinds of toast the gallery can fire. */
type GalleryToast = { id: number; message: string; type: "success" | "error" | "info" };

/** Shared classes for gallery trigger buttons (44px touch target). */
const TRIGGER_CLASS =
  "cy-press min-h-touch rounded-lg bg-cy-brand px-4 text-sm font-medium text-white";

/** Card wrapper for one primitive. */
function Section({ title, note, children }: { title: string; note: string; children: React.ReactNode }): React.ReactElement {
  return (
    <section className="rounded-xl border border-cy-brand/20 bg-white p-4">
      <h2 className="text-base font-semibold text-cy-ink">{title}</h2>
      <p className="mb-3 mt-1 text-xs text-cy-muted">{note}</p>
      {children}
    </section>
  );
}

/**
 * Dev-only motion gallery at /dev/motion (not in production builds).
 * Shows every alive-kit primitive with a trigger so timings can be felt on a
 * real phone before they are approved. Change numbers in motionTokens.ts.
 */
function MotionGalleryPage(): React.ReactElement {
  const { reduced } = useMotionPreference();

  // ButtonMorph demo state.
  const [morphState, setMorphState] = useState<ButtonMorphState>("idle");
  const startMorph = useCallback((): void => {
    setMorphState("busy");
    // Pretend the save takes 900ms so the delayed spinner is visible.
    window.setTimeout(() => setMorphState("success"), 900);
  }, []);

  // CountTick and progress demo value (packed bags out of 12).
  const total = 12;
  const [packed, setPacked] = useState<number>(3);

  // Arrival highlight demo.
  const [status, setStatus] = useState<string>("Packing");

  // One-shot demos: bump a counter to fire.
  const [sheen, setSheen] = useState<number>(0);
  const [sparkle, setSparkle] = useState<number>(0);

  // Delayed spinner demo.
  const [loading, setLoading] = useState<boolean>(false);
  const showSpinner = useDelayedFlag(loading, 400);

  // Skeleton demo toggles to real content.
  const [skeletonOn, setSkeletonOn] = useState<boolean>(true);

  // Hold-to-confirm result.
  const [confirmCount, setConfirmCount] = useState<number>(0);

  // Toast demo.
  const [toast, setToast] = useState<GalleryToast | null>(null);
  const fireToast = (type: GalleryToast["type"], message: string): void => {
    setToast({ id: Date.now(), message, type });
  };

  // Undo demo: remove-with-undo list.
  const [items, setItems] = useState<string[]>(["Bag A", "Bag B", "Bag C"]);
  const [committed, setCommitted] = useState<string>("nothing yet");
  const undoWindow = useUndoWindow();
  const removeItem = (name: string): void => {
    const before = items;
    // Optimistic UI first; the real write waits for the window.
    setItems(before.filter((item) => item !== name));
    undoWindow.begin(
      `Removed ${name}`,
      () => setCommitted(`removed ${name}`),
      () => setItems(before)
    );
  };

  // StickyActionBar demo toggle.
  const [showBar, setShowBar] = useState<boolean>(false);

  return (
    <div className="min-h-screen bg-cy-surface px-4 py-6">
      <div className="mx-auto max-w-xl space-y-4">
        <header>
          <h1 className="text-xl font-semibold text-cy-ink">Motion gallery</h1>
          <p className="mt-1 text-sm text-cy-muted">
            Dev only. Feel the timings on a phone. Reduced motion is currently{" "}
            <strong>{reduced ? "ON (static twins)" : "off"}</strong>.
          </p>
        </header>

        <Section title="Press response" note="cy-press class and Pressable. Scale 0.97 and darker within 80ms.">
          <div className="flex flex-wrap gap-3">
            <button type="button" className={TRIGGER_CLASS}>
              cy-press class
            </button>
            <Pressable className="min-h-touch rounded-lg bg-cy-deep px-4 text-sm font-medium text-white">
              Pressable
            </Pressable>
          </div>
        </Section>

        <Section title="ButtonMorph" note="idle, busy (spinner after 300ms), success (check draw), settle. Width never changes.">
          <ButtonMorph
            state={morphState}
            idleLabel="Save changes"
            busyLabel="Saving"
            successLabel="Saved"
            onClick={startMorph}
            onSettled={() => setMorphState("idle")}
            className="rounded-lg bg-cy-brand px-5 text-sm font-medium text-white"
          />
        </Section>

        <Section title="CheckDraw" note="Stroke draw about 300ms. Tap to replay.">
          <CheckReplay />
        </Section>

        <Section title="CountTick and progress" note="Count rolls; bar and ring spring from the old value.">
          <div className="flex items-center gap-4">
            <ProgressRing value={packed / total} label="Bags packed" valueText={`${packed} of ${total} packed`} animateFromZero>
              <CountTick value={packed} className="text-lg font-semibold text-cy-ink" />
            </ProgressRing>
            <div className="min-w-0 flex-1 space-y-2">
              <p className="text-sm text-cy-ink">
                <CountTick value={packed} format={(n) => `${n} of ${total}`} /> packed
              </p>
              <ProgressBar value={packed / total} label="Bags packed" valueText={`${packed} of ${total} packed`} animateFromZero />
            </div>
          </div>
          <div className="mt-3 flex gap-3">
            <button type="button" className={TRIGGER_CLASS} onClick={() => setPacked((n) => Math.min(total, n + 1))}>
              Pack one
            </button>
            <button type="button" className={TRIGGER_CLASS} onClick={() => setPacked((n) => Math.max(0, n - 1))}>
              Unpack one
            </button>
          </div>
        </Section>

        <Section title="ArrivalHighlight" note="The changed row gets a soft purple wash that fades over about 1.2s.">
          <ArrivalHighlight changeKey={status} className="rounded-lg border border-cy-brand/20 p-3">
            <p className="text-sm text-cy-ink">Order status: {status}</p>
          </ArrivalHighlight>
          <button
            type="button"
            className={`${TRIGGER_CLASS} mt-3`}
            onClick={() => setStatus((s) => (s === "Packing" ? "Packed" : "Packing"))}
          >
            Change status
          </button>
        </Section>

        <Section title="Skeletons and spinner policy" note="Content-shaped placeholders first; spinner only after 400ms.">
          <div className="space-y-3" aria-busy={skeletonOn}>
            {skeletonOn ? (
              <>
                <SkeletonCard className="max-w-[10rem]" />
                <SkeletonRow />
                <SkeletonText lines={3} />
                <Skeleton className="h-8 w-32" />
              </>
            ) : (
              <p className="text-sm text-cy-ink">Real content has loaded.</p>
            )}
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <button type="button" className={TRIGGER_CLASS} onClick={() => setSkeletonOn((v) => !v)}>
              Toggle skeleton
            </button>
            <button
              type="button"
              className={TRIGGER_CLASS}
              onClick={() => {
                setLoading(true);
                window.setTimeout(() => setLoading(false), 1500);
              }}
            >
              Slow load (1.5s)
            </button>
            {showSpinner ? (
              <span className="inline-flex items-center gap-2 text-sm text-cy-muted">
                <Spinner /> Loading
              </span>
            ) : null}
          </div>
        </Section>

        <Section title="UndoRibbon and useUndoWindow" note="Deferred commit: the write happens after 5s unless you tap Undo. A new action flushes the previous one.">
          <ul className="space-y-2">
            {items.map((item) => (
              <li key={item} className="flex items-center justify-between rounded-lg border border-cy-brand/20 px-3">
                <span className="text-sm text-cy-ink">{item}</span>
                <button type="button" className="cy-press min-h-touch px-3 text-sm text-cy-deep" onClick={() => removeItem(item)}>
                  Remove
                </button>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-xs text-cy-muted">Last committed write: {committed}</p>
        </Section>

        <Section title="HoldToConfirm" note="Hold 600ms. Release early cancels. Keyboard: hold Enter or Space, or press once to arm and again to confirm.">
          <div className="flex items-center gap-3">
            <HoldToConfirm
              label="Hold to proceed"
              onConfirm={() => setConfirmCount((n) => n + 1)}
              className="rounded-lg bg-cy-deep px-5 text-sm font-medium text-white"
            />
            <span className="text-sm text-cy-muted">Confirmed {confirmCount} times</span>
          </div>
        </Section>

        <Section title="FoilSheen and SparkleBurst" note="One-pass flourishes. Use rarely.">
          <div className="flex flex-wrap items-center gap-4">
            <FoilSheen trigger={sheen} className="rounded-xl">
              <div className="rounded-xl bg-cy-deep px-6 py-5 text-sm font-medium text-white">Holo card</div>
            </FoilSheen>
            <button type="button" className={TRIGGER_CLASS} onClick={() => setSheen((n) => n + 1)}>
              Sheen
            </button>
            <div className="relative flex h-20 w-20 items-center justify-center rounded-full bg-cy-brand/10">
              <CheckDraw size={28} colorClassName="text-cy-deep" />
              <SparkleBurst trigger={sparkle} />
            </div>
            <button type="button" className={TRIGGER_CLASS} onClick={() => setSparkle((n) => n + 1)}>
              Sparkle
            </button>
          </div>
        </Section>

        <Section title="Live cues" note="BreathingRing and ScanSweep loop at most 10 cycles and stop when you touch inside.">
          <div className="flex flex-wrap items-center gap-6">
            <BreathingRing className="rounded-xl">
              <div className="flex h-24 w-24 items-center justify-center rounded-xl bg-cy-surface text-xs text-cy-muted">
                Ready QR
              </div>
            </BreathingRing>
            <ScanSweep className="h-32 w-40 rounded-xl bg-cy-ink/90">
              <div className="flex h-full items-center justify-center text-xs text-white/70">Camera view</div>
            </ScanSweep>
          </div>
        </Section>

        <Section title="FadeUp and Stagger" note="About 200ms fade-up, 45ms stagger, first mount only. Tap to replay.">
          <StaggerReplay />
        </Section>

        <Section title="Toast" note="Bottom-center above the safe area. Swipe down to dismiss. Errors last 6s and pause while touched.">
          <div className="flex flex-wrap gap-3">
            <button type="button" className={TRIGGER_CLASS} onClick={() => fireToast("success", "Product added to cart!")}>
              Success
            </button>
            <button type="button" className={TRIGGER_CLASS} onClick={() => fireToast("error", "Failed to add to cart. Please login first.")}>
              Error
            </button>
            <button type="button" className={TRIGGER_CLASS} onClick={() => fireToast("info", "A longer info message that should wrap on a 320px wide screen without ever clipping.")}>
              Info
            </button>
          </div>
        </Section>

        <Section title="StickyActionBar" note="Fixed bottom bar with safe-area padding and a spacer.">
          <button type="button" className={TRIGGER_CLASS} onClick={() => setShowBar((v) => !v)}>
            {showBar ? "Hide bar" : "Show bar"}
          </button>
        </Section>

        {showBar ? (
          <StickyActionBar>
            <button type="button" className="cy-press flex-1 rounded-lg bg-cy-brand px-4 text-sm font-medium text-white">
              Primary action
            </button>
            <button type="button" className="cy-press rounded-lg border border-cy-brand/40 px-4 text-sm text-cy-deep">
              Secondary
            </button>
          </StickyActionBar>
        ) : null}
      </div>

      <UndoRibbon {...undoWindow.ribbonProps} offsetBottomPx={showBar ? 72 : 0} />

      {toast !== null ? (
        <Toast key={toast.id} message={toast.message} type={toast.type} onClose={() => setToast(null)} />
      ) : null}
    </div>
  );
}

/** Replayable CheckDraw: toggling `play` off then on redraws the stroke. */
function CheckReplay(): React.ReactElement {
  const [play, setPlay] = useState<boolean>(true);
  const replay = (): void => {
    setPlay(false);
    window.setTimeout(() => setPlay(true), 60);
  };
  return (
    <div className="flex items-center gap-4">
      <CheckDraw size={40} strokeWidth={3} colorClassName="text-cy-deep" play={play} />
      <button type="button" className={TRIGGER_CLASS} onClick={replay}>
        Replay
      </button>
    </div>
  );
}

/** Replayable Stagger: remounts the list by key. */
function StaggerReplay(): React.ReactElement {
  const [run, setRun] = useState<number>(0);
  return (
    <div>
      <Stagger key={run} className="space-y-2">
        {["First row", "Second row", "Third row", "Fourth row"].map((label) => (
          <FadeUp key={label} className="rounded-lg border border-cy-brand/20 px-3 py-2 text-sm text-cy-ink">
            {label}
          </FadeUp>
        ))}
      </Stagger>
      <button type="button" className={`${TRIGGER_CLASS} mt-3`} onClick={() => setRun((n) => n + 1)}>
        Replay
      </button>
    </div>
  );
}

export default MotionGalleryPage;
