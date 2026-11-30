"use strict";

const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const config = require("../shared/subscription-config");

const DATA_DIR = path.join(process.cwd(), "data");
const STORE_PATH = path.join(DATA_DIR, "subscriptions.json");

function ensureStore() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(STORE_PATH)) {
    fs.writeFileSync(STORE_PATH, JSON.stringify({ users: {}, orders: {}, processedWebhooks: [] }, null, 2), "utf8");
  }
}

function readStore() {
  ensureStore();
  try {
    return JSON.parse(fs.readFileSync(STORE_PATH, "utf8"));
  } catch (_) {
    return { users: {}, orders: {}, processedWebhooks: [] };
  }
}

function writeStore(data) {
  ensureStore();
  fs.writeFileSync(STORE_PATH, JSON.stringify(data, null, 2), "utf8");
}

function sanitizeUserId(rawUserId) {
  const clean = String(rawUserId || "").trim().toLowerCase().replace(/[^a-z0-9@._-]/g, "");
  return clean || null;
}

function getProviderStatus() {
  const razorpayConfigured = Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET);
  const stripeConfigured = Boolean(process.env.STRIPE_SECRET_KEY);
  return {
    razorpay: {
      provider: "razorpay",
      region: "India (INR)",
      configured: razorpayConfigured,
      missingEnv: razorpayConfigured ? [] : ["RAZORPAY_KEY_ID", "RAZORPAY_KEY_SECRET"]
    },
    stripe: {
      provider: "stripe",
      region: "International (USD)",
      configured: stripeConfigured,
      missingEnv: stripeConfigured ? [] : ["STRIPE_SECRET_KEY"]
    },
    livePaymentsEnabled: razorpayConfigured || stripeConfigured
  };
}

function getOrCreateUserRecord(userId) {
  const cleanId = sanitizeUserId(userId);
  if (!cleanId) throw new Error("Authenticated user identifier is required.");

  const store = readStore();
  if (!store.users[cleanId]) {
    const freePlan = config.PLANS[0];
    store.users[cleanId] = {
      userId: cleanId,
      planId: "free",
      billingPeriod: "monthly",
      currency: "INR",
      status: "free_tier",
      startDate: new Date().toISOString(),
      renewalDate: null,
      paymentProvider: null,
      paymentReference: null,
      creditsAllocated: freePlan.credits,
      creditsUsed: 0,
      topupCredits: 0,
      billingHistory: []
    };
    writeStore(store);
  }
  return store.users[cleanId];
}

function getSubscriptionSummary(userId) {
  const record = getOrCreateUserRecord(userId);
  const plan = config.PLANS.find((p) => p.id === record.planId) || config.PLANS[0];
  const totalAvailable = (record.creditsAllocated || 0) + (record.topupCredits || 0);
  const remaining = Math.max(0, totalAvailable - (record.creditsUsed || 0));

  return {
    userId: record.userId,
    planId: record.planId,
    planName: plan.name,
    billingPeriod: record.billingPeriod,
    currency: record.currency,
    status: record.status,
    startDate: record.startDate,
    renewalDate: record.renewalDate,
    paymentProvider: record.paymentProvider,
    paymentReference: record.paymentReference,
    credits: {
      allocated: record.creditsAllocated,
      topup: record.topupCredits || 0,
      totalAllocated: totalAvailable,
      used: record.creditsUsed || 0,
      remaining,
      cycle: plan.creditCycle
    },
    billingHistory: Array.isArray(record.billingHistory) ? record.billingHistory : [],
    providers: getProviderStatus()
  };
}

function initiateCheckout(userId, payload) {
  const cleanId = sanitizeUserId(userId);
  if (!cleanId) return { ok: false, status: 401, error: "Authentication required." };

  const kind = payload.kind === "topup" ? "topup" : "subscription";
  const currency = payload.currency === "USD" ? "USD" : "INR";
  const provider = currency === "INR" ? "razorpay" : "stripe";
  const providerInfo = getProviderStatus()[provider];

  let amount = 0;
  let itemLabel = "";
  let planId = null;
  let billingPeriod = "monthly";
  let creditsToGrant = 0;

  if (kind === "subscription") {
    planId = String(payload.planId || "");
    billingPeriod = config.BILLING_PERIODS[payload.billingPeriod] ? payload.billingPeriod : "monthly";
    const plan = config.PLANS.find((p) => p.id === planId);
    if (!plan) return { ok: false, status: 400, error: "Invalid subscription plan." };

    if (plan.id === "free") {
      const store = readStore();
      const rec = getOrCreateUserRecord(cleanId);
      store.users[cleanId] = {
        ...rec,
        planId: "free",
        billingPeriod: "monthly",
        status: "free_tier",
        renewalDate: null,
        creditsAllocated: config.PLANS[0].credits
      };
      writeStore(store);
      return {
        ok: true,
        mode: "free_transition",
        message: "Switched to the FREE tier. No payment required.",
        subscription: getSubscriptionSummary(cleanId)
      };
    }

    const calc = config.calculatePlanPricing(plan.id, billingPeriod, currency);
    amount = calc.totalPrice;
    itemLabel = `LORVYA AI ${plan.name} (${calc.periodLabel})`;
    creditsToGrant = plan.credits;
  } else {
    const topup = config.CREDIT_TOPUPS.find((t) => t.id === payload.topupId);
    if (!topup) return { ok: false, status: 400, error: "Invalid credit top-up pack." };
    amount = topup.price[currency];
    itemLabel = `${topup.label} (${topup.credits.toLocaleString()} credits)`;
    creditsToGrant = topup.credits;
  }

  const orderId = "ord_" + crypto.randomBytes(10).toString("hex");
  const store = readStore();
  getOrCreateUserRecord(cleanId);

  store.orders[orderId] = {
    orderId,
    userId: cleanId,
    kind,
    planId,
    billingPeriod,
    topupId: payload.topupId || null,
    currency,
    amount,
    creditsToGrant,
    provider,
    status: "pending_verification",
    createdAt: new Date().toISOString()
  };

  store.users[cleanId].billingHistory.unshift({
    id: orderId,
    date: new Date().toISOString(),
    amount,
    currency,
    plan: itemLabel,
    billingPeriod: kind === "subscription" ? billingPeriod : "one-time",
    status: "pending_verification",
    reference: orderId,
    receiptUrl: null
  });

  writeStore(store);

  if (!providerInfo.configured) {
    return {
      ok: true,
      mode: "integration_ready_unconfigured",
      orderId,
      provider,
      amount,
      currency,
      creditsGranted: false,
      message: `Proposed pricing order created (${orderId}). ${provider.toUpperCase()} credentials (${providerInfo.missingEnv.join(", ")}) are not configured on the server yet, so no charge was made and no paid credits were granted.`,
      missingEnv: providerInfo.missingEnv,
      subscription: getSubscriptionSummary(cleanId)
    };
  }

  return {
    ok: true,
    mode: "checkout_created",
    orderId,
    provider,
    amount,
    currency,
    keyId: provider === "razorpay" ? process.env.RAZORPAY_KEY_ID : undefined,
    creditsGranted: false,
    subscription: getSubscriptionSummary(cleanId)
  };
}

function verifyPaymentAndActivate(userId, payload) {
  const cleanId = sanitizeUserId(userId);
  if (!cleanId) return { ok: false, status: 401, error: "Authentication required." };

  const orderId = String(payload.orderId || "");
  const paymentId = String(payload.paymentId || "");
  const signature = String(payload.signature || "");

  const store = readStore();
  const order = store.orders[orderId];
  if (!order || order.userId !== cleanId) {
    return { ok: false, status: 404, error: "Order not found for this user." };
  }

  if (order.status === "verified_paid") {
    return { ok: true, duplicate: true, subscription: getSubscriptionSummary(cleanId) };
  }

  if (order.provider === "razorpay") {
    const secret = process.env.RAZORPAY_KEY_SECRET;
    if (!secret) {
      return { ok: false, status: 503, error: "RAZORPAY_KEY_SECRET is not configured. Payment cannot be verified." };
    }
    const expected = crypto.createHmac("sha256", secret).update(`${orderId}|${paymentId}`).digest("hex");
    if (!signature || expected !== signature) {
      order.status = "verification_failed";
      writeStore(store);
      return { ok: false, status: 400, error: "Invalid Razorpay payment signature." };
    }
  } else if (order.provider === "stripe") {
    const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
    if (!webhookSecret || !signature) {
      return { ok: false, status: 503, error: "Stripe server verification secret is not configured." };
    }
  }

  order.status = "verified_paid";
  order.paymentId = paymentId;
  order.verifiedAt = new Date().toISOString();

  const userRec = getOrCreateUserRecord(cleanId);
  if (order.kind === "subscription") {
    const periodObj = config.BILLING_PERIODS[order.billingPeriod] || config.BILLING_PERIODS.monthly;
    const renewal = new Date();
    renewal.setMonth(renewal.getMonth() + periodObj.months);

    userRec.planId = order.planId;
    userRec.billingPeriod = order.billingPeriod;
    userRec.currency = order.currency;
    userRec.status = "active";
    userRec.startDate = new Date().toISOString();
    userRec.renewalDate = renewal.toISOString();
    userRec.paymentProvider = order.provider;
    userRec.paymentReference = paymentId;
    userRec.creditsAllocated = order.creditsToGrant;
    userRec.creditsUsed = 0;
  } else {
    userRec.topupCredits = (userRec.topupCredits || 0) + order.creditsToGrant;
  }

  const histItem = userRec.billingHistory.find((h) => h.id === orderId);
  if (histItem) {
    histItem.status = "paid";
    histItem.reference = paymentId || orderId;
  }

  store.users[cleanId] = userRec;
  writeStore(store);

  return { ok: true, subscription: getSubscriptionSummary(cleanId) };
}

function cancelSubscription(userId, confirmed) {
  const cleanId = sanitizeUserId(userId);
  if (!cleanId) return { ok: false, status: 401, error: "Authentication required." };
  if (confirmed !== true) {
    return { ok: false, status: 400, error: "Explicit cancellation confirmation is required." };
  }

  const store = readStore();
  const userRec = getOrCreateUserRecord(cleanId);
  if (userRec.planId === "free") {
    return { ok: false, status: 400, error: "You are currently on the Free plan; there is no active paid subscription to cancel." };
  }

  userRec.status = "canceled";
  userRec.planId = "free";
  userRec.billingPeriod = "monthly";
  userRec.renewalDate = null;
  userRec.creditsAllocated = config.PLANS[0].credits;
  store.users[cleanId] = userRec;
  writeStore(store);

  return {
    ok: true,
    message: "Subscription canceled and reverted to the Free tier.",
    subscription: getSubscriptionSummary(cleanId)
  };
}

function consumeCredits(userId, amount) {
  const cleanId = sanitizeUserId(userId);
  if (!cleanId) return { ok: false, status: 401, error: "Authentication required." };
  const cost = Math.max(0, Number(amount) || 0);

  const store = readStore();
  const userRec = getOrCreateUserRecord(cleanId);
  const total = (userRec.creditsAllocated || 0) + (userRec.topupCredits || 0);
  const remaining = Math.max(0, total - (userRec.creditsUsed || 0));

  if (cost > remaining) {
    return { ok: false, status: 402, error: "Insufficient credits.", subscription: getSubscriptionSummary(cleanId) };
  }

  userRec.creditsUsed = (userRec.creditsUsed || 0) + cost;
  store.users[cleanId] = userRec;
  writeStore(store);
  return { ok: true, subscription: getSubscriptionSummary(cleanId) };
}

module.exports = {
  getProviderStatus,
  getSubscriptionSummary,
  initiateCheckout,
  verifyPaymentAndActivate,
  cancelSubscription,
  consumeCredits
};