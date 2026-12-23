import {
  getPasswordResetRedirectUrl,
  isLocalAuthHostname,
  parsePublicSiteOrigin,
  resolvePasswordResetOrigin,
} from "./passwordResetRedirect";

describe("isLocalAuthHostname", () => {
  it("treats localhost and loopback addresses as local", () => {
    expect(isLocalAuthHostname("localhost")).toBe(true);
    expect(isLocalAuthHostname("LOCALHOST")).toBe(true);
    expect(isLocalAuthHostname("127.0.0.1")).toBe(true);
    expect(isLocalAuthHostname("::1")).toBe(true);
    expect(isLocalAuthHostname("[::1]")).toBe(true);
  });

  it("treats the production host as remote", () => {
    expect(isLocalAuthHostname("www.cycollects.com")).toBe(false);
    expect(isLocalAuthHostname("cycollects.com")).toBe(false);
  });
});

describe("parsePublicSiteOrigin", () => {
  it("keeps a valid https origin and strips a trailing slash", () => {
    expect(parsePublicSiteOrigin("https://www.cycollects.com/")).toBe(
      "https://www.cycollects.com"
    );
  });

  it("rejects empty, relative, and non-http values", () => {
    expect(parsePublicSiteOrigin(undefined)).toBeNull();
    expect(parsePublicSiteOrigin("")).toBeNull();
    expect(parsePublicSiteOrigin("/reset-password")).toBeNull();
    expect(parsePublicSiteOrigin("javascript:alert(1)")).toBeNull();
  });
});

describe("resolvePasswordResetOrigin", () => {
  it("keeps the localhost origin for local testing", () => {
    expect(
      resolvePasswordResetOrigin({
        hostname: "localhost",
        origin: "http://localhost:3000",
        configuredSiteUrl: "https://www.cycollects.com",
      })
    ).toBe("http://localhost:3000");
  });

  it("uses the production origin when the request did not come from localhost", () => {
    expect(
      resolvePasswordResetOrigin({
        hostname: "www.cycollects.com",
        origin: "https://www.cycollects.com",
      })
    ).toBe("https://www.cycollects.com");
  });

  it("does not send a preview or apex host back to that host", () => {
    expect(
      resolvePasswordResetOrigin({
        hostname: "cycollects.com",
        origin: "https://cycollects.com",
      })
    ).toBe("https://www.cycollects.com");

    expect(
      resolvePasswordResetOrigin({
        hostname: "cy-collects-git-preview.vercel.app",
        origin: "https://cy-collects-git-preview.vercel.app",
      })
    ).toBe("https://www.cycollects.com");
  });

  it("uses a valid configured public site URL off localhost", () => {
    expect(
      resolvePasswordResetOrigin({
        hostname: "www.cycollects.com",
        origin: "https://www.cycollects.com",
        configuredSiteUrl: "https://www.cycollects.com/",
      })
    ).toBe("https://www.cycollects.com");
  });
});

describe("getPasswordResetRedirectUrl", () => {
  it("appends the reset path to the resolved origin", () => {
    expect(
      getPasswordResetRedirectUrl({
        hostname: "localhost",
        origin: "http://localhost:3000",
      })
    ).toBe("http://localhost:3000/reset-password");

    expect(
      getPasswordResetRedirectUrl({
        hostname: "www.cycollects.com",
        origin: "https://www.cycollects.com",
      })
    ).toBe("https://www.cycollects.com/reset-password");
  });
});
