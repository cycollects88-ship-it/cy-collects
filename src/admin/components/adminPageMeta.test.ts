import { resolveAdminPage } from "./adminPageMeta";

describe("resolveAdminPage", () => {
  it("maps the orders routes to the Orders nav entry with short titles", () => {
    expect(resolveAdminPage("/admin/orders")).toEqual({ navId: "orders", title: "Orders" });
    expect(resolveAdminPage("/admin/orders/")).toEqual({ navId: "orders", title: "Orders" });
    expect(resolveAdminPage("/admin/orders/new")).toEqual({ navId: "orders", title: "New order" });
    expect(resolveAdminPage("/admin/orders/abc-123")).toEqual({ navId: "orders", title: "Order" });
  });

  it("maps batch routes to the Batches nav entry with short titles", () => {
    expect(resolveAdminPage("/admin/batches")).toEqual({ navId: "batches", title: "Batches" });
    expect(resolveAdminPage("/admin/batches/b1/packing")).toEqual({ navId: "batches", title: "Packing" });
    expect(resolveAdminPage("/admin/batches/b1/drop")).toEqual({ navId: "batches", title: "Prepare drop" });
    expect(resolveAdminPage("/admin/batches/b1/stickers")).toEqual({ navId: "batches", title: "Stickers" });
  });

  it("maps the other sections, including Users", () => {
    expect(resolveAdminPage("/admin/settings").navId).toBe("settings");
    expect(resolveAdminPage("/admin/categories").navId).toBe("categories");
    expect(resolveAdminPage("/admin/services")).toEqual({ navId: "services", title: "Grading" });
    expect(resolveAdminPage("/admin/users")).toEqual({ navId: "users", title: "Users" });
    expect(resolveAdminPage("/admin/want-to-buy")).toEqual({ navId: "want-to-buy", title: "Card requests" });
  });

  it("falls back to Inventory for the bare admin path", () => {
    expect(resolveAdminPage("/admin")).toEqual({ navId: "inventory", title: "Inventory" });
  });
});
