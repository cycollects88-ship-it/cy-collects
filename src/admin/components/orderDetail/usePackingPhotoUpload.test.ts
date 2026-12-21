import { act, renderHook, waitFor } from "@testing-library/react";
import { usePackingPhotoUpload } from "./usePackingPhotoUpload";

const mockUploadPackingPhoto = jest.fn();
const mockEq = jest.fn();
const mockUpdate = jest.fn();

jest.mock("../../../ops", () => ({
  uploadPackingPhoto: (...args: unknown[]) => mockUploadPackingPhoto(...args),
}));

jest.mock("../../../utils/supabase-client", () => ({
  supabase: {
    from: () => ({
      update: (...args: unknown[]) => {
        mockUpdate(...args);
        return { eq: (...eqArgs: unknown[]) => mockEq(...eqArgs) };
      },
    }),
  },
}));

const createObjectURL = jest.fn();
const revokeObjectURL = jest.fn();

/** Makes a small fake image file. */
function makeFile(name: string): File {
  return new File(["x"], name, { type: "image/jpeg" });
}

describe("usePackingPhotoUpload", () => {
  let urlCounter = 0;

  beforeEach(() => {
    urlCounter = 0;
    mockUploadPackingPhoto.mockReset();
    mockEq.mockReset();
    mockUpdate.mockReset();
    createObjectURL.mockReset();
    revokeObjectURL.mockReset();
    createObjectURL.mockImplementation(() => {
      urlCounter += 1;
      return `blob:preview-${urlCounter}`;
    });
    Object.defineProperty(URL, "createObjectURL", {
      configurable: true,
      writable: true,
      value: createObjectURL,
    });
    Object.defineProperty(URL, "revokeObjectURL", {
      configurable: true,
      writable: true,
      value: revokeObjectURL,
    });
    jest.spyOn(console, "error").mockImplementation(() => undefined);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("keeps the file and preview when the upload fails, and Retry reuses it", async () => {
    const onSaved = jest.fn();
    mockUploadPackingPhoto.mockResolvedValueOnce(null);
    mockUploadPackingPhoto.mockResolvedValueOnce("https://example.test/p.jpg");
    mockEq.mockResolvedValue({ error: null });

    const { result } = renderHook(() =>
      usePackingPhotoUpload({ orderId: "o1", orderCode: "CY-1", onSaved })
    );
    const file = makeFile("a.jpg");

    act(() => {
      result.current.attach(file);
    });
    await waitFor(() => expect(result.current.state).toBe("failed"));

    // The thumbnail stays: same File, preview URL still live and not revoked.
    expect(result.current.file).toBe(file);
    expect(result.current.previewUrl).toBe("blob:preview-1");
    expect(revokeObjectURL).not.toHaveBeenCalled();
    expect(result.current.errorMessage).toMatch(/Retry/);
    expect(onSaved).not.toHaveBeenCalled();

    act(() => {
      result.current.retry();
    });
    await waitFor(() => expect(result.current.state).toBe("done"));
    expect(mockUploadPackingPhoto).toHaveBeenCalledTimes(2);
    expect(mockUploadPackingPhoto.mock.calls[1][1]).toBe(file);
    expect(onSaved).toHaveBeenCalledTimes(1);
  });

  it("treats a failed order update like a failed upload", async () => {
    mockUploadPackingPhoto.mockResolvedValue("https://example.test/p.jpg");
    mockEq.mockResolvedValue({ error: { message: "db down" } });

    const { result } = renderHook(() =>
      usePackingPhotoUpload({ orderId: "o1", orderCode: "CY-1", onSaved: jest.fn() })
    );
    act(() => {
      result.current.attach(makeFile("a.jpg"));
    });
    await waitFor(() => expect(result.current.state).toBe("failed"));
    // Developer text never reaches the seller.
    expect(result.current.errorMessage).not.toMatch(/db down/);
    expect(result.current.file).not.toBeNull();
  });

  it("revokes the old object URL on replace and the last one on unmount", async () => {
    mockUploadPackingPhoto.mockResolvedValue("https://example.test/p.jpg");
    mockEq.mockResolvedValue({ error: null });

    const { result, unmount } = renderHook(() =>
      usePackingPhotoUpload({ orderId: "o1", orderCode: "CY-1", onSaved: jest.fn() })
    );

    act(() => {
      result.current.attach(makeFile("a.jpg"));
    });
    await waitFor(() => expect(result.current.state).toBe("done"));
    expect(result.current.previewUrl).toBe("blob:preview-1");

    act(() => {
      result.current.attach(makeFile("b.jpg"));
    });
    await waitFor(() => expect(result.current.previewUrl).toBe("blob:preview-2"));
    expect(revokeObjectURL).toHaveBeenCalledWith("blob:preview-1");

    await waitFor(() => expect(result.current.state).toBe("done"));
    unmount();
    expect(revokeObjectURL).toHaveBeenCalledWith("blob:preview-2");
  });

  it("ignores a new file while an upload is running", async () => {
    let release: (value: string | null) => void = () => undefined;
    mockUploadPackingPhoto.mockImplementation(
      () =>
        new Promise<string | null>((resolve) => {
          release = resolve;
        })
    );
    mockEq.mockResolvedValue({ error: null });

    const { result } = renderHook(() =>
      usePackingPhotoUpload({ orderId: "o1", orderCode: "CY-1", onSaved: jest.fn() })
    );
    act(() => {
      result.current.attach(makeFile("a.jpg"));
    });
    await waitFor(() => expect(result.current.state).toBe("uploading"));

    act(() => {
      result.current.attach(makeFile("b.jpg"));
    });
    expect(mockUploadPackingPhoto).toHaveBeenCalledTimes(1);

    await act(async () => {
      release("https://example.test/p.jpg");
    });
    await waitFor(() => expect(result.current.state).toBe("done"));
  });
});
