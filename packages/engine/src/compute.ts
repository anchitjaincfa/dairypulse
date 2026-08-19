import {
  type BoundedEstimate,
  type CalculationOptions,
  type DataQualityScore,
  type DailyMetrics,
  type DqReason,
  type FarmDayInput,
  type FarmDigest,
  type FeedCostEstimate,
  type IncomeOverFeedCostEstimate,
  type MilkValueEstimate,
  type RobotTankReconciliation,
  type VarianceDriver,
} from "./types";

const defaults: CalculationOptions = {
  defaultEstimatedFeedCostPerKg: 0.32,
  defaultFeedKgPerMilkKg: 1.7,
  digestDqThreshold: 70,
  reconciliationStablePct: 2,
  reconciliationReviewPct: 5,
};

const sum = (values: number[]): number => values.reduce((total, value) => total + value, 0);
const clamp = (value: number, min: number, max: number): number => Math.min(max, Math.max(min, value));
const nonNegative = (value: number, field: string): number => {
  if (!Number.isFinite(value) || value < 0) throw new Error(`${field} must be a finite non-negative number`);
  return value;
};
const formatCurrency = (value: number): string => `$${value.toFixed(0)}`;

export function estimateMilkValue(milkKg: number, pricePerKg: number): MilkValueEstimate {
  const safeMilkKg = nonNegative(milkKg, "milkKg");
  const safePrice = nonNegative(pricePerKg, "pricePerKg");
  const estimated = safeMilkKg * safePrice;
  return {
    milkKg: safeMilkKg,
    pricePerKg: safePrice,
    estimated,
    low: estimated * 0.92,
    high: estimated * 1.08,
    relativeBandPct: 8,
  };
}

export function reconcileRobotToTank(
  robotMilkKg: number,
  tankMilkKg: number,
  options: Pick<CalculationOptions, "reconciliationStablePct" | "reconciliationReviewPct"> = defaults,
): RobotTankReconciliation {
  const robots = nonNegative(robotMilkKg, "robotMilkKg");
  const tank = nonNegative(tankMilkKg, "tankMilkKg");
  const varianceKg = robots - tank;
  const variancePct = tank === 0 ? (robots === 0 ? 0 : 100) : (varianceKg / tank) * 100;
  const absolutePct = Math.abs(variancePct);
  const status = absolutePct <= options.reconciliationStablePct
    ? "stable"
    : absolutePct <= options.reconciliationReviewPct
      ? "review"
      : "investigate";
  return { robotMilkKg: robots, tankMilkKg: tank, varianceKg, variancePct, status };
}

export function estimateFeedCost(
  input: FarmDayInput,
  robotMilkKg: number,
  options: Pick<CalculationOptions, "defaultEstimatedFeedCostPerKg" | "defaultFeedKgPerMilkKg"> = defaults,
): FeedCostEstimate {
  if (input.feedInvoice) {
    const feedKg = nonNegative(input.feedInvoice.feedKg, "feedInvoice.feedKg");
    const cost = nonNegative(input.feedInvoice.amount, "feedInvoice.amount");
    return {
      feedKg,
      cost,
      costPerKg: feedKg === 0 ? 0 : cost / feedKg,
      source: "invoice",
    };
  }

  const feedKg = input.expectedFeedKg === undefined
    ? robotMilkKg * options.defaultFeedKgPerMilkKg
    : nonNegative(input.expectedFeedKg, "expectedFeedKg");
  return {
    feedKg,
    cost: feedKg * options.defaultEstimatedFeedCostPerKg,
    costPerKg: options.defaultEstimatedFeedCostPerKg,
    source: "modeled",
  };
}

export function scoreDataQuality(
  input: FarmDayInput,
  reconciliation: RobotTankReconciliation,
): DataQualityScore {
  const reasons: DqReason[] = [];
  if (!input.feedInvoice) {
    reasons.push({
      code: "MISSING_FEED_INVOICE",
      penalty: 42,
      detail: "Feed cost is modeled because no invoice was supplied.",
    });
  }
  if (reconciliation.status === "review" || reconciliation.status === "investigate") {
    reasons.push({
      code: "ROBOT_TO_TANK_DRIFT",
      penalty: reconciliation.status === "review" ? 10 : 22,
      detail: `Robot-to-tank variance is ${Math.abs(reconciliation.variancePct).toFixed(1)}%.`,
    });
  }
  if (input.knownRobotIds) {
    const reported = new Set(input.robotMilk.map(({ robotId }) => robotId));
    const missing = input.knownRobotIds.filter((robotId) => !reported.has(robotId));
    if (missing.length > 0) {
      reasons.push({
        code: "INCOMPLETE_ROBOT_COVERAGE",
        penalty: Math.min(30, missing.length * 10),
        detail: `No milk record was supplied for ${missing.join(", ")}.`,
      });
    }
  }
  const downtimeHours = sum((input.downtime ?? []).map(({ durationHours }) => Math.max(0, durationHours)));
  if (downtimeHours > 0) {
    reasons.push({
      code: "ROBOT_DOWNTIME",
      penalty: Math.min(12, Math.ceil(downtimeHours / 2)),
      detail: `${downtimeHours.toFixed(1)} robot-hours of downtime were supplied.`,
    });
  }
  return { score: clamp(100 - sum(reasons.map(({ penalty }) => penalty)), 0, 100), reasons };
}

export function estimateIncomeOverFeedCost(
  milkValue: MilkValueEstimate,
  feedCost: FeedCostEstimate,
): IncomeOverFeedCostEstimate {
  return {
    estimated: milkValue.estimated - feedCost.cost,
    low: milkValue.low - feedCost.cost,
    high: milkValue.high - feedCost.cost,
    relativeBandPct: 8,
    feedCost: feedCost.cost,
  };
}

export function identifyVarianceDrivers(
  input: FarmDayInput,
  metrics: Pick<DailyMetrics, "feedCost" | "reconciliation">,
  previous?: Pick<DailyMetrics, "feedCost">,
): VarianceDriver[] {
  const drivers: VarianceDriver[] = [];
  for (const event of input.downtime ?? []) {
    if (event.durationHours <= 0) continue;
    const robotMilkKg = input.robotMilk.find(({ robotId }) => robotId === event.robotId)?.milkKg ?? 0;
    const productiveHours = Math.max(1, 24 - event.durationHours);
    const estimatedImpact = (robotMilkKg / productiveHours) * event.durationHours;
    drivers.push({
      kind: "robot_downtime",
      direction: "adverse",
      estimatedImpact,
      unit: "kg",
      detail: `${event.robotId} lost an estimated ${estimatedImpact.toFixed(0)} kg during ${event.durationHours.toFixed(1)} hours of downtime.`,
    });
  }
  if (metrics.reconciliation.status !== "stable") {
    drivers.push({
      kind: "reconciliation_gap",
      direction: "adverse",
      estimatedImpact: Math.abs(metrics.reconciliation.varianceKg),
      unit: "kg",
      detail: `Robot and tank totals differ by ${Math.abs(metrics.reconciliation.varianceKg).toFixed(0)} kg.`,
    });
  }
  if (metrics.feedCost.source === "modeled") {
    drivers.push({
      kind: "missing_feed_invoice",
      direction: "adverse",
      estimatedImpact: metrics.feedCost.cost,
      unit: "currency",
      detail: "Feed cost uses the configured fallback rate until an invoice is supplied.",
    });
  }
  if (previous && previous.feedCost.costPerKg > 0) {
    const costPerKgDelta = metrics.feedCost.costPerKg - previous.feedCost.costPerKg;
    if (Math.abs(costPerKgDelta) >= 0.01) {
      const estimatedImpact = Math.abs(costPerKgDelta * metrics.feedCost.feedKg);
      drivers.push({
        kind: "feed_cost_change",
        direction: costPerKgDelta > 0 ? "adverse" : "favorable",
        estimatedImpact,
        unit: "currency",
        detail: `Feed unit cost moved ${Math.abs(costPerKgDelta * 100).toFixed(1)} cents per kg from the comparison period.`,
      });
    }
  }
  return drivers;
}

export function calculateDailyMetrics(
  input: FarmDayInput,
  previous?: Pick<DailyMetrics, "feedCost">,
  customOptions?: Partial<CalculationOptions>,
): DailyMetrics {
  const options = { ...defaults, ...customOptions };
  const robotMilkKg = sum(input.robotMilk.map(({ milkKg }) => nonNegative(milkKg, "robotMilk.milkKg")));
  const reconciliation = reconcileRobotToTank(robotMilkKg, input.tankMilk.milkKg, options);
  const milkValue = estimateMilkValue(input.tankMilk.milkKg, input.milkPricePerKg);
  const feedCost = estimateFeedCost(input, robotMilkKg, options);
  const dataQuality = scoreDataQuality(input, reconciliation);
  const incomeOverFeedCost = estimateIncomeOverFeedCost(milkValue, feedCost);
  return {
    date: input.date,
    milkValue,
    feedCost,
    incomeOverFeedCost,
    reconciliation,
    dataQuality,
    varianceDrivers: identifyVarianceDrivers(input, { feedCost, reconciliation }, previous),
  };
}

export function composeDigest(
  metrics: DailyMetrics,
  customOptions?: Pick<CalculationOptions, "digestDqThreshold">,
): FarmDigest {
  const threshold = customOptions?.digestDqThreshold ?? defaults.digestDqThreshold;
  const reasonCodes = metrics.dataQuality.reasons.map(({ code }) => code);
  if (metrics.dataQuality.score < threshold) {
    return {
      status: "suppressed",
      dqScore: metrics.dataQuality.score,
      reasonCodes,
      headline: `Digest withheld: evidence score ${metrics.dataQuality.score}/100 is below ${threshold}.`,
      observations: ["Supply the missing records and regenerate the digest."],
    };
  }
  const estimate = metrics.incomeOverFeedCost;
  return {
    status: "available",
    dqScore: metrics.dataQuality.score,
    reasonCodes,
    headline: `Income Over Feed Cost estimate: ${formatCurrency(estimate.estimated)}.`,
    observations: [
      `Milk value estimate: ${formatCurrency(metrics.milkValue.estimated)} (range ${formatCurrency(metrics.milkValue.low)}–${formatCurrency(metrics.milkValue.high)}).`,
      `Feed cost: ${formatCurrency(metrics.feedCost.cost)} from ${metrics.feedCost.source === "invoice" ? "an invoice" : "a modeled rate"}.`,
      `Robot-to-tank variance: ${metrics.reconciliation.varianceKg.toFixed(0)} kg (${metrics.reconciliation.variancePct.toFixed(1)}%).`,
    ],
  };
}

export const defaultCalculationOptions: Readonly<CalculationOptions> = defaults;