(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
  } else {
    root.LORVYA_BILLING_CONFIG = factory();
  }
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  const CURRENCIES = {
    INR: { code: "INR", symbol: "₹", locale: "en-IN", label: "India (INR)" },
    USD: { code: "USD", symbol: "$", locale: "en-US", label: "International (USD)" }
  };

  const BILLING_PERIODS = {
    monthly: {
      id: "monthly",
      label: "MONTHLY",
      shortLabel: "Monthly",
      months: 1,
      discountPercent: 0,
      badge: "",
      description: "Billed every month"
    },
    quarterly: {
      id: "quarterly",
      label: "QUARTERLY",
      shortLabel: "Quarterly",
      months: 3,
      discountPercent: 5,
      badge: "SAVE 5%",
      description: "Billed every 3 months"
    },
    half_yearly: {
      id: "half_yearly",
      label: "HALF-YEARLY",
      shortLabel: "Half-yearly",
      months: 6,
      discountPercent: 10,
      badge: "SAVE 10%",
      description: "Billed every 6 months"
    },
    annually: {
      id: "annually",
      label: "ANNUALLY",
      shortLabel: "Annually",
      months: 12,
      discountPercent: 20,
      badge: "SAVE 20%",
      description: "Billed every 12 months"
    }
  };

  const PLANS = [
    {
      id: "free",
      rank: 0,
      name: "FREE",
      tagline: "Proposed starter tier for evaluating LORVYA AI",
      monthlyPrice: { INR: 0, USD: 0 },
      credits: 300,
      creditCycle: "one-time",
      creditLabel: "300 one-time trial credits",
      recommended: false,
      features: [
        "300 one-time trial credits",
        "Basic AI coding assistance",
        "Basic debugging assistance",
        "Limited AI development usage",
        "Access to basic project creation features",
        "No paid subscription required"
      ]
    },
    {
      id: "starter",
      rank: 1,
      name: "STARTER",
      tagline: "Proposed individual tier for daily coding & debugging",
      monthlyPrice: { INR: 499, USD: 6 },
      credits: 2500,
      creditCycle: "monthly",
      creditLabel: "2,500 credits / month",
      recommended: false,
      features: [
        "2,500 credits per monthly billing cycle",
        "AI coding assistance",
        "AI debugging",
        "Project creation",
        "Code explanations",
        "Basic AI development workflows"
      ]
    },
    {
      id: "pro",
      rank: 2,
      name: "PRO",
      tagline: "Recommended for full-stack AI development",
      monthlyPrice: { INR: 1499, USD: 19 },
      credits: 7500,
      creditCycle: "monthly",
      creditLabel: "7,500 credits / month",
      recommended: true,
      features: [
        "7,500 credits per monthly billing cycle",
        "Everything in Starter",
        "Advanced AI development",
        "More complex project creation",
        "AI-assisted fixing",
        "Advanced debugging",
        "Higher usage allowance"
      ]
    },
    {
      id: "ultra",
      rank: 3,
      name: "ULTRA",
      tagline: "Proposed high-capacity tier for intensive engineering",
      monthlyPrice: { INR: 2999, USD: 39 },
      credits: 18000,
      creditCycle: "monthly",
      creditLabel: "18,000 credits / month",
      recommended: false,
      features: [
        "18,000 credits per monthly billing cycle",
        "Everything in Pro",
        "Advanced development workflows",
        "Higher AI usage allowance",
        "Larger project workflows",
        "Priority processing when supported"
      ]
    },
    {
      id: "business",
      rank: 4,
      name: "BUSINESS",
      tagline: "Proposed commercial tier for teams & high volume",
      monthlyPrice: { INR: 7999, USD: 99 },
      credits: 48000,
      creditCycle: "monthly",
      creditLabel: "48,000 credits / month",
      recommended: false,
      features: [
        "48,000 credits per monthly billing cycle",
        "Everything in Ultra",
        "High-volume AI development",
        "Business usage",
        "Higher credit allowance",
        "Advanced project workflows"
      ]
    }
  ];

  const CREDIT_TOPUPS = [
    { id: "topup_500", credits: 500, price: { INR: 199, USD: 3 }, label: "500 Credits Pack" },
    { id: "topup_1500", credits: 1500, price: { INR: 499, USD: 6 }, label: "1,500 Credits Pack" },
    { id: "topup_5000", credits: 5000, price: { INR: 1499, USD: 18 }, label: "5,000 Credits Pack" },
    { id: "topup_15000", credits: 15000, price: { INR: 3999, USD: 48 }, label: "15,000 Credits Pack" }
  ];

  function roundCurrency(amount, currencyCode) {
    if (!Number.isFinite(amount) || amount <= 0) return 0;
    if (currencyCode === "INR") {
      return Math.round(amount);
    }
    return Math.round(amount * 100) / 100;
  }

  function formatCurrency(amount, currencyCode) {
    const cur = CURRENCIES[currencyCode] || CURRENCIES.INR;
    const rounded = roundCurrency(amount, cur.code);
    const hasFraction = cur.code === "USD" && rounded % 1 !== 0;
    return cur.symbol + rounded.toLocaleString(cur.locale, {
      minimumFractionDigits: hasFraction ? 2 : 0,
      maximumFractionDigits: hasFraction ? 2 : 0
    });
  }

  function calculatePlanPricing(planId, periodId, currencyCode) {
    const plan = PLANS.find((p) => p.id === planId) || PLANS[0];
    const period = BILLING_PERIODS[periodId] || BILLING_PERIODS.monthly;
    const cur = CURRENCIES[currencyCode] ? currencyCode : "INR";

    const monthlyBase = plan.monthlyPrice[cur] || 0;
    const originalTotal = roundCurrency(monthlyBase * period.months, cur);
    const rawDiscount = originalTotal * (period.discountPercent / 100);
    const totalPrice = roundCurrency(originalTotal - rawDiscount, cur);
    const discountAmount = roundCurrency(originalTotal - totalPrice, cur);
    const equivalentMonthly = period.months > 0
      ? roundCurrency(totalPrice / period.months, cur)
      : 0;

    return {
      planId: plan.id,
      planName: plan.name,
      currency: cur,
      periodId: period.id,
      periodLabel: period.shortLabel,
      periodDescription: plan.id === "free" ? "No paid subscription required" : period.description,
      months: period.months,
      discountPercent: plan.id === "free" ? 0 : period.discountPercent,
      monthlyBase,
      originalTotal,
      totalPrice,
      discountAmount,
      equivalentMonthly,
      formattedTotal: formatCurrency(totalPrice, cur),
      formattedOriginal: formatCurrency(originalTotal, cur),
      formattedEquivalentMonthly: formatCurrency(equivalentMonthly, cur),
      formattedDiscountAmount: formatCurrency(discountAmount, cur),
      creditsPerCycle: plan.credits,
      creditCycle: plan.creditCycle
    };
  }

  return {
    CURRENCIES,
    BILLING_PERIODS,
    PLANS,
    CREDIT_TOPUPS,
    roundCurrency,
    formatCurrency,
    calculatePlanPricing
  };
});