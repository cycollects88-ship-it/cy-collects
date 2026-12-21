/**
 * CY Collects order-tracking ops foundation (AGENT-01).
 * Downstream agents must use these helpers — do not invent a second status writer.
 */

export {
  buildMonthlyBatchCode,
  buildMonthlyBatchCodeFromDate,
  getNextYearMonth,
  parseYearMonth,
  toYearMonth,
} from "./batchCode";

export {
  buildOrderCodePrefix,
  computeNextIncrementalOrderCode,
  formatIncrementalOrderCode,
  generateOrderCode,
  generateScannerToken,
} from "./orderCode";

export {
  assertLegalTransition,
  describeIllegalTransition,
  getNextStatus,
  isLegalTransition,
  isOrderStatus,
} from "./statusMachine";

export {
  advanceNewOrderIntoPackingQueue,
  forceAdvanceUnpackedsToReady,
  transitionOrderStatus,
} from "./transitionOrderStatus";

export {
  COLLECT_CONFIRM_MODES,
  DEFAULT_OVERDUE_THRESHOLD_DAYS,
  LEGAL_STATUS_TRANSITIONS,
  ORDER_SOURCES,
  ORDER_STATUSES,
  ORDER_STATUS_CUSTOMER_LABELS,
  PRODUCTION_SITE_ORIGIN,
  SEED_STORE_CODE,
  SEED_STORE_NAME,
  STATUS_ACTOR_TYPES,
  StatusTransitionError,
} from "./types";

export type {
  CollectConfirmMode,
  OrderSource,
  OrderStatus,
  StatusActor,
  StatusActorType,
  TransitionOrderStatusOptions,
  TransitionOrderStatusResult,
} from "./types";

export { buildBatchScannerUrl, buildTrackingUrl } from "./urls";

export {
  createManualOrder,
  findOrCreateCustomerByPhone,
  findOrCreateMonthlyBatch,
  readLastUsedStoreId,
  writeLastUsedStoreId,
  LAST_USED_STORE_STORAGE_KEY,
} from "./createOrder";

export type {
  CreateManualOrderInput,
  CreateManualOrderResult,
  OpsOrderRow,
  OpsStoreRow,
  MonthlyBatchRow,
  OpsCustomerRow,
} from "./createOrder";

export {
  normalizeMalaysiaPhone,
  formatPhoneForDisplay,
  stripPhoneFormatting,
} from "./phone";

export {
  buildOrderConfirmedWhatsAppText,
  buildWhatsAppWebUrl,
  buildOrderWhatsAppWebUrl,
} from "./whatsapp";

export {
  uploadPackingPhoto,
  PACKING_PHOTO_BUCKET,
  PACKING_PHOTO_PATH_PREFIX,
} from "./packingPhoto";

export {
  computePackingProgress,
  fetchBatchPackingProgress,
  formatPackedProgressLabel,
  isStatusPackedOrBeyond,
  isStatusUnpackeds,
  listUnpackedsInBatch,
} from "./packingProgress";

export type {
  BatchPackingProgress,
  PackingOrderRow,
} from "./packingProgress";

export { markOrderPacked, markOrdersPacked } from "./markPacked";

export type { MarkPackedParams, MarkPackedManyResult } from "./markPacked";

export {
  STICKER_BRAND_NAME,
  buildStickerIdentity,
  isStickerPrintScope,
} from "./sticker";

export type { StickerIdentity, StickerPrintScope } from "./sticker";

export { buildQrDataUrl } from "./qrDataUrl";

export {
  UNPACKEDS_MOVED_NEXT_BATCH_NOTE,
  PREPARE_DROP_READY_NOTE,
  computeBatchFulfillmentProgress,
  formatReadyPendingLabel,
  formatUnpackedRolloverNotice,
  partitionOrdersForPrepareDrop,
  listOrdersInBatchForDrop,
  markOrderReadyAtDrop,
  moveUnpackedOrdersToNextBatch,
  prepareDropForOrders,
  prepareDropForBatch,
  loadUnpackedsForDropGate,
  isBatchClosedByTimestamp,
  isBatchDerivedClosed,
  closeMonthlyBatchIfAllCollected,
  fetchBatchShareInfo,
  copyTextToClipboard,
} from "./batchDrop";

export type {
  DropOrderRow,
  NextBatchContext,
  MovedUnpackedOrder,
  BatchFulfillmentProgress,
  PrepareDropPartition,
  PrepareDropResult,
  BatchShareInfo,
} from "./batchDrop";

export {
  fetchPublicTrackingOrder,
  recordCustomerPackingPhotoConfirm,
  formatPickupLocation,
  readSoftSignupDismissed,
  writeSoftSignupDismissed,
  TRACKING_POLL_INTERVAL_MS,
  SOFT_SIGNUP_DISMISS_STORAGE_KEY,
} from "./publicTracking";

export type {
  PublicTrackingOrder,
  SoftConfirmResult,
} from "./publicTracking";

export {
  STORE_COLLECT_SUCCESS_MESSAGE,
  STORE_CONFIRM_NOTE,
  formatYearMonthLabel,
  extractOrderCodeFromScan,
  describeBatchScanError,
  describeBatchCollectError,
  canConfirmStoreCollect,
  fetchBatchByScannerToken,
  lookupBatchOrderForScan,
  confirmBatchOrderCollected,
  isScannerBatchClosed,
  batchHeaderToProgress,
} from "./batchScanner";

export type {
  BatchScannerBatch,
  BatchScannerOrder,
  BatchScanLookupError,
  BatchScanLookupResult,
  BatchCollectResult,
} from "./batchScanner";

export {
  normalizeOverdueThresholdDays,
  validateOverdueThresholdDaysInput,
  toSellerSettingsSnapshot,
  fetchSellerSettings,
  updateOverdueThresholdDays,
} from "./sellerSettings";

export type {
  SellerSettingsRow,
  SellerSettingsSnapshot,
} from "./sellerSettings";

export {
  daysSinceReadyAtDrop,
  isOrderOverdue,
  filterOverdueOrders,
  fetchOverdueOrders,
  formatOverdueNotificationLabel,
} from "./overdue";

export type {
  OverdueCandidateOrder,
  OverdueOrderSummary,
  OverdueQueryResult,
} from "./overdue";

export {
  attachGuestOrdersByPhone,
  listLinkedCustomerOrders,
  describeGuestAttachError,
  buildSoftSignupRegisterPath,
} from "./guestAttach";

export type {
  GuestAttachError,
  GuestAttachResult,
  LinkedCustomerOrder,
} from "./guestAttach";

export {
  SELLER_ORDERS_EMPTY,
  PACKING_ALL_PACKED,
  BATCH_NOT_FOUND,
  TRACKING_NOT_FOUND,
  TRACKING_LOAD_ERROR,
  BATCH_LINK_INVALID,
  BATCH_LINK_LOAD_ERROR,
  BATCH_LINK_CLOSED,
  formatBatchLinkClosedBody,
} from "./emptyCopy";
