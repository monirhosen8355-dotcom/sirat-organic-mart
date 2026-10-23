import {onCall, onRequest, HttpsError} from "firebase-functions/v2/https";
import {onDocumentCreated} from "firebase-functions/v2/firestore";
import {initializeApp} from "firebase-admin/app";
import {getFirestore} from "firebase-admin/firestore";
import {z} from "zod";
import {calculateCouponValidation, type CouponRecord} from "./couponLogic.js";
import {
  incompleteOrderId,
  normalizeBangladeshiPhone,
  upsertIncompleteOrder,
  type IncompleteOrderRecord,
} from "./incompleteOrders.js";

initializeApp();
const db = getFirestore();
const INCOMPLETE_ORDERS_COLLECTION = "incomplete_orders";

const incompleteOrderRequestSchema = z.object({
  name: z.string().trim().min(2).max(100),
  phone: z.string().trim().regex(/^(\+?88)?01[3-9][0-9]{8}$/),
  product: z.object({
    id: z.string().trim().min(1).max(128).refine((id) => !id.includes("/")),
    title: z.string().trim().min(1).max(200),
  }).strict(),
}).strict();

const captureRequestsByIp = new Map<string, {count: number; resetAt: number}>();
const CAPTURE_RATE_LIMIT = 10;
const CAPTURE_RATE_WINDOW_MS = 60_000;

function isCaptureRateLimited(ip: string, now = Date.now()): boolean {
  for (const [key, entry] of captureRequestsByIp) {
    if (entry.resetAt <= now) captureRequestsByIp.delete(key);
  }

  const current = captureRequestsByIp.get(ip);
  if (!current || current.resetAt <= now) {
    captureRequestsByIp.set(ip, {count: 1, resetAt: now + CAPTURE_RATE_WINDOW_MS});
    return false;
  }
  if (current.count >= CAPTURE_RATE_LIMIT) return true;
  current.count += 1;
  return false;
}

export const captureIncompleteOrder = onRequest({cors: true}, async (request, response) => {
  response.set("Cache-Control", "no-store");
  if (request.method !== "POST") {
    response.status(405).send("Method not allowed.");
    return;
  }

  if (request.get("x-incomplete-order-trap")) {
    response.status(204).end();
    return;
  }

  const ip = request.ip || request.socket.remoteAddress || "unknown";
  if (isCaptureRateLimited(ip)) {
    response.status(429).json({error: "অনুগ্রহ করে কিছুক্ষণ পর আবার চেষ্টা করুন।"});
    return;
  }

  const parsed = incompleteOrderRequestSchema.safeParse(request.body);
  if (!parsed.success) {
    response.status(400).json({error: "সঠিক তথ্য পাঠান।"});
    return;
  }

  try {
    const lead = parsed.data;
    const phone = normalizeBangladeshiPhone(lead.phone);
    if (!phone) {
      response.status(400).json({error: "সঠিক মোবাইল নম্বর দিন।"});
      return;
    }

    const store = {
      async transact(
        id: string,
        update: (current: IncompleteOrderRecord | null) => IncompleteOrderRecord
      ) {
        const ref = db.collection(INCOMPLETE_ORDERS_COLLECTION).doc(id);
        await db.runTransaction(async (transaction) => {
          const snapshot = await transaction.get(ref);
          const current = snapshot.exists ? snapshot.data() as IncompleteOrderRecord : null;
          transaction.set(ref, update(current));
        });
      },
    };

    await upsertIncompleteOrder(store, {
      name: lead.name,
      phone,
      product: lead.product,
    });
    response.status(204).end();
  } catch (error) {
    console.error("অসম্পূর্ণ অর্ডার লিড সংরক্ষণ করতে সমস্যা হয়েছে:", error);
    response.status(500).json({error: "তথ্য সংরক্ষণ করা যায়নি।"});
  }
});

export const markIncompleteOrdersPlaced = onDocumentCreated("orders/{orderId}", async (event) => {
  const order = event.data?.data();
  if (!order || typeof order.customerPhone !== "string" || !Array.isArray(order.items)) return;

  const phone = normalizeBangladeshiPhone(order.customerPhone);
  if (!phone) return;

  const productIds = new Set<string>();
  for (const item of order.items) {
    if (item && typeof item.productId === "string" && item.productId) {
      productIds.add(item.productId);
    }
  }

  await Promise.all([...productIds].map(async (productId) => {
    const ref = db.collection(INCOMPLETE_ORDERS_COLLECTION)
      .doc(incompleteOrderId(phone, productId));
    await db.runTransaction(async (transaction) => {
      const snapshot = await transaction.get(ref);
      if (snapshot.exists) {
        transaction.update(ref, {status: "ordered", updatedAt: Date.now()});
      }
    });
  }));
});

interface ValidateCouponRequest {
  code: string
  subtotal: number
}

interface ValidateCouponResponse {
  valid: boolean
  discountAmount: number
  couponCode?: string
  error?: string
}

/**
 * কাস্টমার checkout-এ কুপন কোড দিলে এই callable function কল হবে।
 * অ্যাডমিন SDK ব্যবহার করে (firestore.rules বাইপাস করে, কারণ এটা সার্ভার-সাইড
 * ট্রাস্টেড কোড) — কুপন খুঁজে বের করে, বৈধতা (active, expiry, min order) যাচাই
 * করে, এবং সঠিক ছাড়ের পরিমাণ হিসাব করে রিটার্ন করে। ক্লায়েন্ট কখনো নিজে থেকে
 * ছাড়ের অঙ্ক ঠিক করতে পারবে না — এই ফাংশনই একমাত্র সত্যিকারের উৎস।
 */
export const validateCoupon = onCall<ValidateCouponRequest, Promise<ValidateCouponResponse>>(
  async (request) => {
    const {code, subtotal} = request.data;

    if (!code || typeof code !== "string") {
      throw new HttpsError("invalid-argument", "কুপন কোড দিন");
    }
    if (typeof subtotal !== "number" || subtotal <= 0) {
      throw new HttpsError("invalid-argument", "সঠিক সাবটোটাল দরকার");
    }

    const normalizedCode = code.trim().toUpperCase();

    const snapshot = await db
      .collection("coupons")
      .where("code", "==", normalizedCode)
      .limit(1)
      .get();

    if (snapshot.empty) {
      return {valid: false, discountAmount: 0, error: "কুপন কোডটি সঠিক নয়"};
    }

    const couponDoc = snapshot.docs[0];
    const coupon = couponDoc.data();

    const outcome = calculateCouponValidation(coupon as CouponRecord, subtotal);

    if (!outcome.valid) {
      return {valid: false, discountAmount: 0, error: outcome.error};
    }

    return {
      valid: true,
      discountAmount: outcome.discountAmount,
      couponCode: normalizedCode,
    };
  }
);
