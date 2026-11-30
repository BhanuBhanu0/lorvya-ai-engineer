"use strict";

const billingConfig = require("../shared/subscription-config");
const subService = require("./subscription-service");

function extractUserId(req) {
  return (
    req.headers["x-lorvya-user"] ||
    (req.user && (req.user.email || req.user.id)) ||
    (req.query && req.query.userId) ||
    (req.body && req.body.userId) ||
    ""
  );
}

function registerBillingRoutes(app) {
  if (!app || typeof app.get !== "function" || app.__lorvyaBillingRoutesRegistered) return;
  app.__lorvyaBillingRoutesRegistered = true;

  app.get("/api/billing/config", (_req, res) => {
    res.json({
      ok: true,
      currencies: billingConfig.CURRENCIES,
      billingPeriods: billingConfig.BILLING_PERIODS,
      plans: billingConfig.PLANS,
      topups: billingConfig.CREDIT_TOPUPS,
      providers: subService.getProviderStatus(),
      notice: "Proposed subscription pricing. Paid upgrades require verified Razorpay or Stripe configuration."
    });
  });

  app.get("/api/billing/subscription", (req, res) => {
    try {
      const userId = extractUserId(req);
      if (!userId) return res.status(401).json({ ok: false, error: "Sign in to view your subscription." });
      return res.json({ ok: true, subscription: subService.getSubscriptionSummary(userId) });
    } catch (err) {
      return res.status(400).json({ ok: false, error: err.message });
    }
  });

  app.post("/api/billing/checkout", (req, res) => {
    const userId = extractUserId(req);
    const result = subService.initiateCheckout(userId, req.body || {});
    return res.status(result.status || 200).json(result);
  });

  app.post("/api/billing/verify", (req, res) => {
    const userId = extractUserId(req);
    const result = subService.verifyPaymentAndActivate(userId, req.body || {});
    return res.status(result.status || 200).json(result);
  });

  app.post("/api/billing/cancel", (req, res) => {
    const userId = extractUserId(req);
    const confirmed = Boolean(req.body && req.body.confirmed === true);
    const result = subService.cancelSubscription(userId, confirmed);
    return res.status(result.status || 200).json(result);
  });

  app.post("/api/billing/webhook", (req, res) => {
    const eventId = req.headers["x-razorpay-event-id"] || req.headers["stripe-signature"];
    if (!eventId) {
      return res.status(400).json({ ok: false, error: "Missing webhook signature header." });
    }
    return res.status(202).json({ ok: true, received: true });
  });
}

module.exports = { registerBillingRoutes };