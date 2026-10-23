import {createHash} from "node:crypto";

export interface IncompleteOrderInput {
  name: string
  phone: string
  product: {
    id: string
    title: string
  }
}

export interface IncompleteOrderRecord {
  name: string
  phone: string
  productId: string
  productTitle: string
  status: "new" | "called" | "not_interested" | "ordered"
  createdAt: number
  updatedAt: number
  note: string
}

export interface IncompleteOrderStore {
  transact(
    id: string,
    update: (current: IncompleteOrderRecord | null) => IncompleteOrderRecord
  ): Promise<void>
}

export function normalizeBangladeshiPhone(value: string): string | null {
  const trimmed = value.trim();
  if (!/^(\+?88)?01[3-9][0-9]{8}$/.test(trimmed)) return null;
  const normalized = trimmed.replace(/^\+?88/, "");
  return /^01[3-9][0-9]{8}$/.test(normalized) ? normalized : null;
}

export function sanitizeText(value: string, maxLength: number): string {
  return value
    .replace(/<[^>]*>/g, "")
    .split("")
    .map((character) => {
      const code = character.charCodeAt(0);
      return code <= 31 || code === 127 ? " " : character;
    })
    .join("")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, maxLength);
}

export function incompleteOrderId(phone: string, productId: string): string {
  return createHash("sha256")
    .update(`${phone}:${productId}`)
    .digest("hex");
}

export async function upsertIncompleteOrder(
  store: IncompleteOrderStore,
  input: IncompleteOrderInput,
  now = Date.now()
): Promise<string> {
  const phone = normalizeBangladeshiPhone(input.phone);
  if (!phone) throw new Error("Invalid Bangladeshi phone number.");

  const record = {
    name: sanitizeText(input.name, 100),
    phone,
    productId: sanitizeText(input.product.id, 128),
    productTitle: sanitizeText(input.product.title, 200),
  };
  if (!record.name || !record.productId || !record.productTitle) {
    throw new Error("Incomplete order lead fields are required.");
  }

  const id = incompleteOrderId(phone, record.productId);
  await store.transact(id, (current) => ({
    ...current,
    ...record,
    status: current?.status ?? "new",
    createdAt: current?.createdAt ?? now,
    updatedAt: now,
    note: current?.note ?? "",
  }));
  return id;
}
