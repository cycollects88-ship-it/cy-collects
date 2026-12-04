/**
 * Unit smoke for guest→account phone attach helpers (AGENT-08).
 */

import {
  buildSoftSignupRegisterPath,
  describeGuestAttachError,
} from "./guestAttach";
import { formatBatchLinkClosedBody, TRACKING_NOT_FOUND } from "./emptyCopy";

describe("guestAttach helpers", () => {
  it("builds soft signup register path with tracking context", () => {
    expect(buildSoftSignupRegisterPath(null)).toBe("/register?from=tracking");
    expect(buildSoftSignupRegisterPath("A7K2")).toBe(
      "/register?from=tracking&code=A7K2"
    );
  });

  it("describes phone attach errors without inventing product", () => {
    expect(describeGuestAttachError("invalid_phone")).toMatch(/Malaysian/i);
    expect(describeGuestAttachError("phone_owned")).toMatch(/another account/i);
    expect(describeGuestAttachError("not_authenticated")).toMatch(/Sign in/i);
  });
});

describe("emptyCopy polish", () => {
  it("keeps tracking not-found account-optional messaging", () => {
    expect(TRACKING_NOT_FOUND.body).toMatch(/without an account/i);
  });

  it("formats closed batch body with monthly batch code", () => {
    expect(formatBatchLinkClosedBody("DEC26TAY")).toContain("DEC26TAY");
    expect(formatBatchLinkClosedBody("DEC26TAY")).toMatch(/no longer record/i);
  });
});
