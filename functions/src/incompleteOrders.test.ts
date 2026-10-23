import {describe, expect, it} from "vitest";
import {
  incompleteOrderId,
  normalizeBangladeshiPhone,
  upsertIncompleteOrder,
  type IncompleteOrderRecord,
} from "./incompleteOrders.js";

describe("normalizeBangladeshiPhone", () => {
  it.each([
    ["01712345678", "01712345678"],
    ["8801712345678", "01712345678"],
    ["+8801712345678", "01712345678"],
  ])("normalizes %s", (input, expected) => {
    expect(normalizeBangladeshiPhone(input)).toBe(expected);
  });

  it.each(["0171234567", "01212345678", "017123456789", "+8701712345678", "017 12345678"])(
    "rejects invalid number %s",
    (input) => {
      expect(normalizeBangladeshiPhone(input)).toBeNull();
    }
  );
});

describe("upsertIncompleteOrder", () => {
  it("updates a lead by normalized phone and product while preserving status, note, and creation time", async () => {
    const records = new Map<string, IncompleteOrderRecord>();
    const store = {
      async transact(
        id: string,
        update: (current: IncompleteOrderRecord | null) => IncompleteOrderRecord
      ) {
        records.set(id, update(records.get(id) ?? null));
      },
    };
    const firstId = await upsertIncompleteOrder(store, {
      name: "  Rahim  ",
      phone: "+8801712345678",
      product: {id: "product-1", title: "Fresh Honey"},
    }, 100);

    records.set(firstId, {
      ...records.get(firstId)!,
      status: "called",
      note: "Follow up tomorrow",
    });
    const secondId = await upsertIncompleteOrder(store, {
      name: "Rahim Uddin",
      phone: "01712345678",
      product: {id: "product-1", title: "Fresh Honey"},
    }, 200);

    expect(secondId).toBe(firstId);
    expect(incompleteOrderId("01712345678", "product-1")).toBe(firstId);
    expect(records.get(firstId)).toEqual({
      name: "Rahim Uddin",
      phone: "01712345678",
      productId: "product-1",
      productTitle: "Fresh Honey",
      status: "called",
      createdAt: 100,
      updatedAt: 200,
      note: "Follow up tomorrow",
    });
  });
});
