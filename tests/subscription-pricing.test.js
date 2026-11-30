"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const cfg = require("../src/shared/subscription-config");
const subService = require("../src/server/subscription-service");

test("FREE plan pricing is 0 in both INR and USD across all billing periods", () => {
  for (const periodId of Object.keys(cfg.BILLING_PERIODS)) {
    const inr = cfg.calculatePlanPricing("free", periodId, "INR");
    const usd = cfg.calculatePlanPricing("free", periodId, "USD");
    assert.equal(inr.totalPrice, 0);
    assert.equal(usd.totalPrice, 0);
    assert.equal(inr.creditsPerCycle, 300);
  }
});

test("STARTER INR billing period discounts (0%, 5%, 10%, 20%) calculate accurately", () => {
  const m = cfg.calculatePlanPricing("starter", "monthly", "INR");
  assert.equal(m.totalPrice, 499);
  assert.equal(m.discountPercent, 0);

  const q = cfg.calculatePlanPricing("starter", "quarterly", "INR");
  assert.equal(q.originalTotal, 1497);
  assert.equal(q.totalPrice, 1422); // 1497 * 0.95 = 1422.15 -> 1422

  const h = cfg.calculatePlanPricing("starter", "half_yearly", "INR");
  assert.equal(h.originalTotal, 2994);
  assert.equal(h.totalPrice, 2695); // 2994 * 0.90 = 2694.6 -> 2695

  const a = cfg.calculatePlanPricing("starter", "annually", "INR");
  assert.equal(a.originalTotal, 5988);
  assert.equal(a.totalPrice, 4790); // 5988 * 0.80 = 4790.4 -> 4790
});

test("PRO, ULTRA, and BUSINESS monthly & annual pricing (INR and USD)", () => {
  assert.equal(cfg.calculatePlanPricing("pro", "monthly", "INR").totalPrice, 1499);
  assert.equal(cfg.calculatePlanPricing("pro", "monthly", "USD").totalPrice, 19);
  assert.equal(cfg.calculatePlanPricing("pro", "annually", "USD").totalPrice, 182.4);

  assert.equal(cfg.calculatePlanPricing("ultra", "monthly", "INR").totalPrice, 2999);
  assert.equal(cfg.calculatePlanPricing("ultra", "monthly", "USD").totalPrice, 39);

  assert.equal(cfg.calculatePlanPricing("business", "monthly", "INR").totalPrice, 7999);
  assert.equal(cfg.calculatePlanPricing("business", "monthly", "USD").totalPrice, 99);
});

test("Credit assignment protection: checkout without verified payment never grants paid credits", () => {
  const testUser = "unit_test_user_" + Date.now() + "@lorvya.local";
  const initial = subService.getSubscriptionSummary(testUser);
  assert.equal(initial.planId, "free");
  assert.equal(initial.credits.remaining, 300);

  const checkout = subService.initiateCheckout(testUser, {
    kind: "subscription",
    planId: "pro",
    billingPeriod: "quarterly",
    currency: "INR"
  });

  assert.equal(checkout.ok, true);
  assert.equal(checkout.creditsGranted, false);

  const afterCheckout = subService.getSubscriptionSummary(testUser);
  assert.equal(afterCheckout.planId, "free");
  assert.equal(afterCheckout.credits.remaining, 300);
});

test("Cancellation requires explicit confirmation", () => {
  const testUser = "cancel_test_user_" + Date.now() + "@lorvya.local";
  const unconfirmed = subService.cancelSubscription(testUser, false);
  assert.equal(unconfirmed.ok, false);
});