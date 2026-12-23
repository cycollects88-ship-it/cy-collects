import {
  getAuthCallbackLocation,
  hasAuthCallbackError,
  isPasswordRecoveryUrl,
  readAuthCallbackParams,
  releaseAuthCallbackSnapshotIfLeftResetPage,
} from "./recoveryLink";

describe("readAuthCallbackParams", () => {
  it("reads recovery type from the hash", () => {
    const params = readAuthCallbackParams({
      hash: "#access_token=abc&refresh_token=def&type=recovery",
      search: "",
    });
    expect(params.get("type")).toBe("recovery");
    expect(params.get("access_token")).toBe("abc");
  });

  it("reads a PKCE code from the query string", () => {
    const params = readAuthCallbackParams({
      hash: "",
      search: "?code=pkce-code",
    });
    expect(params.get("code")).toBe("pkce-code");
  });
});

describe("isPasswordRecoveryUrl", () => {
  it("detects implicit recovery hashes", () => {
    expect(
      isPasswordRecoveryUrl({
        hash: "#access_token=abc&type=recovery",
        search: "",
      })
    ).toBe(true);
  });

  it("detects PKCE recovery query strings", () => {
    expect(
      isPasswordRecoveryUrl({
        hash: "",
        search: "?code=pkce-code",
      })
    ).toBe(true);
  });

  it("ignores a plain reset-password visit", () => {
    expect(
      isPasswordRecoveryUrl({
        hash: "",
        search: "",
      })
    ).toBe(false);
  });
});

describe("hasAuthCallbackError", () => {
  it("detects an expired recovery link in the hash", () => {
    expect(
      hasAuthCallbackError({
        hash: "#error=access_denied&error_code=otp_expired",
        search: "",
      })
    ).toBe(true);
  });

  it("returns false when the URL has no auth error", () => {
    expect(
      hasAuthCallbackError({
        hash: "#type=recovery",
        search: "",
      })
    ).toBe(false);
  });

  it("detects an auth error on the query string", () => {
    expect(
      hasAuthCallbackError({
        hash: "",
        search: "?error=access_denied&error_code=otp_expired",
      })
    ).toBe(true);
  });
});

describe("getAuthCallbackLocation", () => {
  const originalHref = window.location.href;

  afterEach(() => {
    window.history.replaceState({}, "", originalHref);
  });

  it("reads a live PKCE code from the query string", () => {
    window.history.replaceState({}, "", "/reset-password?code=pkce-code");
    const location = getAuthCallbackLocation();
    expect(location.search).toBe("?code=pkce-code");
    expect(isPasswordRecoveryUrl(location)).toBe(true);
  });

  it("reads a live expired-link error from the hash", () => {
    window.history.replaceState(
      {},
      "",
      "/reset-password#error=access_denied&error_code=otp_expired"
    );
    const location = getAuthCallbackLocation();
    expect(hasAuthCallbackError(location)).toBe(true);
  });

  it("keeps a plain reset-password visit free of callback params", () => {
    window.history.replaceState({}, "", "/reset-password");
    releaseAuthCallbackSnapshotIfLeftResetPage();
    const location = getAuthCallbackLocation();
    expect(isPasswordRecoveryUrl(location)).toBe(false);
    expect(hasAuthCallbackError(location)).toBe(false);
  });
});
