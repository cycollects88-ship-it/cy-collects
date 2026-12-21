import { BATCH_LINK_INVALID } from "./ops/emptyCopy";

test("shared empty copy stays product-accurate", () => {
  expect(BATCH_LINK_INVALID.title).toBe("Store link invalid");
  expect(BATCH_LINK_INVALID.body).not.toMatch(/\u2014/);
});