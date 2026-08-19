import {
  type Assumption,
  type AssumptionSet,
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
  type RobotMilkRecord,
  type RobotTankReconciliation,
  type TankMilkRecord,
  type VarianceDriver,
} from "./types";

const assumptions: AssumptionSet = {
  milkValueUncertaintyPct: { id: "milk-value-uncertainty/v1", value: 8, unit: "percent", description: "Milk value uncertainty band." },
  invoicedFeedUncertaintyPct: { id: "invoiced-feed-uncertainty/v1", value: 2, unit: "percent", description: "Feed-cost uncertainty when an invoice is supplied." },
  modeledFeedUncertaintyPct: { id: "modeled-feed-uncertainty/v1", value: 12, unit: "percent", description: "Feed-cost uncertainty when a fallback model is used." },
  defaultEstimatedFeedCostPerKg: { id: "default-feed-cost-per-kg/v1", value: 0.32, unit: "currency_per_kg", description: "Fallback feed unit cost." },
  defaultFeedKgPerMilkKg: { id: "default-feed-ratio/v1", value: 1.7, unit: "kg_feed_per_kg_milk", description: "Fallback feed quantity ratio." },
  digestDqThreshold: { id: "digest-dq-threshold/v1", value: 70, unit: "score", description: "Minimum evidence score required to publish a digest." },
  reconciliationStablePct: { id: "reconciliation-stable-threshold/v1", value: 2, unit: "percent", description: "Maximum absolute variance for a reconciled pickup." },
  reconciliationReviewPct: { id: "reconciliation-review-threshold/v1", value: 5, unit: "percent", description: "Maximum absolute variance before investigation is required." },
  dqMissingFeedInvoicePenalty: { id: "dq-missing-feed-invoice/v1", value: 42, unit: "score_points", description: "Evidence-score deduction for an absent feed invoice." },
  dqReconciliationReviewPenalty: { id: "dq-reconciliation-review/v1", value: 10, unit: "score_points", description: "Evidence-score deduction for a pickup requiring review." },
  dqReconciliationInvestigatePenalty: { id: "dq-reconciliation-investigate/v1", value: 22, unit: "score_points", description: "Evidence-score deduction for a pickup requiring investigation." },
  dqIncompleteRobotPenalty: { id: "dq-incomplete-robot/v1", value: 10, unit: "score_points_per_robot", description: "Evidence-score deduction per missing robot record." },
  dqIncompleteRobotMaxPenalty: { id: "dq-incomplete-robot-cap/v1", value: 30, unit: "score_points", description: "Maximum deduction for missing robot records." },
  dqDuplicateRobotPenalty: { id: "dq-duplicate-robot/v1", value: 25, unit: "score_points", description: "Evidence-score deduction when duplicate robot records are quarantined." },
  hoursPerDay: { id: "hours-per-calendar-day/v1", value: 24, unit: "hours", description: "Hours in a calendar-day production period." },
};

const defaults: CalculationOptions = { assumptions };
const sum = (values: number[]): number => values.reduce((total, value) => total + value, 0);
const clamp = (value: number, min: number, max: number): number => Math.min(max, Math.max(min, value));
const unique = <T>(values: T[]): T[] => [...new Set(values)];
const nonNegative = (value: number, field: string): number => {
  if (!Number.isFinite(value) || value < 0) throw new Error(`${field} must be a finite non-negative number`);
  return value;
};
const positive = (value: number, field: string): number => {
  if (!Number.isFinite(value) || value <= 0) throw new Error(`${field} must be a finite positive number`);
  return value;
};
const bounded = (estimated: number, uncertaintyPct: number): BoundedEstimate => {
  const safeUncertaintyPct = nonNegative(uncertaintyPct, "uncertaintyPct");
  const halfRange = estimated * safeUncertaintyPct / 100;
  return { estimated, low: estimated - halfRange, high: estimated + halfRange, relativeBandPct: safeUncertaintyPct };
};
const perCowDay = (estimate: BoundedEstimate, milkingCowDays: number): BoundedEstimate => {
  const denominator = positive(milkingCowDays, "milkingCowDays");
  const estimated = estimate.estimated / denominator;
  const low = estimate.low / denominator;
  const high = estimate.high / denominator;
  const relativeBandPct = estimated === 0 ? 0 : ((high - low) / 2 / Math.abs(estimated)) * 100;
  return { estimated, low, high, relativeBandPct };
};
const assumptionIds = (...records: Assumption[]): string[] => records.map(({ id }) => id);
const optionsWithDefaults = (customOptions?: Partial<CalculationOptions>): CalculationOptions => ({
  assumptions: { ...defaults.assumptions, ...customOptions?.assumptions },
});
const isComparablePickup = (tankMilk?: TankMilkRecord): tankMilk is TankMilkRecord => Boolean(
  tankMilk
  && tankMilk.pickupOccurred !== false
  && Number.isFinite(tankMilk.milkKg)
  && tankMilk.milkKg > 0,
);

export interface NormalizedRobotMilk {
  records: RobotMilkRecord[];
  quarantinedRobotIds: string[];
}

/** Keeps the first record for each robot and quarantines subsequent duplicates. */
export function quarantineDuplicateRobotRecords(records: RobotMilkRecord[]): NormalizedRobotMilk {
  const seen = new Set<string>();
  const quarantinedRobotIds: string[] = [];
  const uniqueRecords = records.filter((record) => {
    if (seen.has(record.robotId)) {
      quarantinedRobotIds.push(record.robotId);
      return false;
    }
    seen.add(record.robotId);
    return true;
  });
  return { records: uniqueRecords, quarantinedRobotIds: unique(quarantinedRobotIds) };
}

export function estimateMilkValue(
  milkKg: number,
  pricePerKg: number,
  milkingCowDays: number,
  source: MilkValueEstimate["source"],
  customOptions?: Partial<CalculationOptions>,
): MilkValueEstimate {
  const optionSet = optionsWithDefaults(customOptions).assumptions;
  const safeMilkKg = nonNegative(milkKg, "milkKg");
  const safePrice = nonNegative(pricePerKg, "pricePerKg");
  const total = bounded(safeMilkKg * safePrice, optionSet.milkValueUncertaintyPct.value);
  const provenance = {
    inputs: { milkKg: safeMilkKg, pricePerKg: safePrice, milkingCowDays },
    sourceProvenance: [source === "tank_pickup" ? "tank_pickup" : "quarantined_robot_records"],
    assumptionIds: assumptionIds(optionSet.milkValueUncertaintyPct),
    formula: "milkKg × pricePerKg, with configured milk-value uncertainty",
  };
  return { milkKg: safeMilkKg, pricePerKg: safePrice, source, ...total, perCowDay: perCowDay(total, milkingCowDays), provenance };
}

export function reconcileRobotToTank(
  robotMilkKg: number,
  tankMilk: TankMilkRecord | undefined,
  customOptions?: Partial<CalculationOptions>,
): RobotTankReconciliation {
  const optionSet = optionsWithDefaults(customOptions).assumptions;
  const robots = nonNegative(robotMilkKg, "robotMilkKg");
  const traceAssumptions = assumptionIds(optionSet.reconciliationStablePct, optionSet.reconciliationReviewPct);
  if (!isComparablePickup(tankMilk)) {
    return {
      robotMilkKg: robots,
      tankMilkKg: null,
      varianceKg: null,
      variancePct: null,
      status: "not_comparable",
      comparable: false,
      provenance: {
        inputs: { robotMilkKg: robots, tankMilkKg: tankMilk?.milkKg ?? null, pickupOccurred: tankMilk?.pickupOccurred ?? false },
        sourceProvenance: ["robot_milk_records", "no_comparable_tank_pickup"],
        assumptionIds: traceAssumptions,
        formula: "No reconciliation is calculated when the tank pickup is absent, disabled, or zero.",
      },
    };
  }
  const tank = nonNegative(tankMilk.milkKg, "tankMilk.milkKg");
  const varianceKg = robots - tank;
  const variancePct = (varianceKg / tank) * 100;
  const absolutePct = Math.abs(variancePct);
  const status = absolutePct <= optionSet.reconciliationStablePct.value
    ? "reconciled"
    : absolutePct <= optionSet.reconciliationReviewPct.value
      ? "review"
      : "investigate";
  return {
    robotMilkKg: robots,
    tankMilkKg: tank,
    varianceKg,
    variancePct,
    status,
    comparable: true,
    provenance: {
      inputs: { robotMilkKg: robots, tankMilkKg: tank },
      sourceProvenance: ["robot_milk_records", "tank_pickup"],
      assumptionIds: traceAssumptions,
      formula: "(robotMilkKg − tankMilkKg) / tankMilkKg × 100",
    },
  };
}

export function estimateFeedCost(
  input: FarmDayInput,
  robotMilkKg: number,
  customOptions?: Partial<CalculationOptions>,
): FeedCostEstimate {
  const optionSet = optionsWithDefaults(customOptions).assumptions;
  const cows = positive(input.milkingCowDays, "milkingCowDays");
  if (input.feedInvoice) {
    const feedKg = nonNegative(input.feedInvoice.feedKg, "feedInvoice.feedKg");
    const cost = nonNegative(input.feedInvoice.amount, "feedInvoice.amount");
    const total = bounded(cost, optionSet.invoicedFeedUncertaintyPct.value);
    return {
      feedKg,
      cost,
      costPerKg: feedKg === 0 ? 0 : cost / feedKg,
      source: "invoice",
      ...total,
      perCowDay: perCowDay(total, cows),
      provenance: {
        inputs: { feedKg, invoiceAmount: cost, milkingCowDays: cows },
        sourceProvenance: [`feed_invoice:${input.feedInvoice.invoiceId}`],
        assumptionIds: assumptionIds(optionSet.invoicedFeedUncertaintyPct),
        formula: "invoice amount, with configured invoiced-feed uncertainty",
      },
    };
  }
  const usesFallbackRatio = input.expectedFeedKg === undefined;
  const feedKg = usesFallbackRatio
    ? nonNegative(robotMilkKg, "robotMilkKg") * optionSet.defaultFeedKgPerMilkKg.value
    : nonNegative(input.expectedFeedKg, "expectedFeedKg");
  const cost = feedKg * optionSet.defaultEstimatedFeedCostPerKg.value;
  const total = bounded(cost, optionSet.modeledFeedUncertaintyPct.value);
  const modelAssumptions = usesFallbackRatio
    ? assumptionIds(optionSet.defaultFeedKgPerMilkKg, optionSet.defaultEstimatedFeedCostPerKg, optionSet.modeledFeedUncertaintyPct)
    : assumptionIds(optionSet.defaultEstimatedFeedCostPerKg, optionSet.modeledFeedUncertaintyPct);
  return {
    feedKg,
    cost,
    costPerKg: optionSet.defaultEstimatedFeedCostPerKg.value,
    source: "modeled",
    ...total,
    perCowDay: perCowDay(total, cows),
    provenance: {
      inputs: { robotMilkKg, expectedFeedKg: input.expectedFeedKg ?? null, milkingCowDays: cows },
      sourceProvenance: ["modeled_feed_cost"],
      assumptionIds: modelAssumptions,
      formula: usesFallbackRatio
        ? "robotMilkKg × configured feed ratio × configured feed cost per kg"
        : "expectedFeedKg × configured feed cost per kg",
    },
  };
}

export function scoreDataQuality(
  input: FarmDayInput,
  reconciliation: RobotTankReconciliation,
  quarantinedRobotIds: string[] = [],
  customOptions?: Partial<CalculationOptions>,
): DataQualityScore {
  const optionSet = optionsWithDefaults(customOptions).assumptions;
  const reasons: DqReason[] = [];
  if (!input.feedInvoice) {
    reasons.push({
      code: "MISSING_FEED_INVOICE",
      penalty: optionSet.dqMissingFeedInvoicePenalty.value,
      detail: "Feed cost is modeled because no invoice was supplied.",
      assumptionIds: assumptionIds(optionSet.dqMissingFeedInvoicePenalty),
    });
  }
  if (reconciliation.status === "review" || reconciliation.status === "investigate") {
    const penalty = reconciliation.status === "review"
      ? optionSet.dqReconciliationReviewPenalty
      : optionSet.dqReconciliationInvestigatePenalty;
    reasons.push({
      code: "ROBOT_TO_TANK_DRIFT",
      penalty: penalty.value,
      detail: `Robot-to-tank variance is ${Math.abs(reconciliation.variancePct ?? 0).toFixed(1)}%.`,
      assumptionIds: assumptionIds(penalty),
    });
  }
  if (input.knownRobotIds) {
    const reported = new Set(input.robotMilk.map(({ robotId }) => robotId));
    const missing = input.knownRobotIds.filter((robotId) => !reported.has(robotId));
    if (missing.length > 0) {
      reasons.push({
        code: "INCOMPLETE_ROBOT_COVERAGE",
        penalty: Math.min(optionSet.dqIncompleteRobotMaxPenalty.value, missing.length * optionSet.dqIncompleteRobotPenalty.value),
        detail: `No milk record was supplied for ${missing.join(", ")}.`,
        assumptionIds: assumptionIds(optionSet.dqIncompleteRobotPenalty, optionSet.dqIncompleteRobotMaxPenalty),
      });
    }
  }
  if (quarantinedRobotIds.length > 0) {
    reasons.push({
      code: "DUPLICATE_ROBOT_RECORD",
      penalty: optionSet.dqDuplicateRobotPenalty.value,
      detail: `Duplicate records were quarantined for ${quarantinedRobotIds.join(", ")}.`,
      assumptionIds: assumptionIds(optionSet.dqDuplicateRobotPenalty),
    });
  }
  return {
    score: clamp(100 - sum(reasons.map(({ penalty }) => penalty)), 0, 100),
    reasons,
    quarantinedRobotIds,
    assumptionIds: unique(reasons.flatMap(({ assumptionIds: ids }) => ids)),
  };
}

export function estimateIncomeOverFeedCost(
  milkValue: MilkValueEstimate,
  feedCost: FeedCostEstimate,
  milkingCowDays: number,
): IncomeOverFeedCostEstimate {
  const totalEstimated = milkValue.estimated - feedCost.estimated;
  const totalLow = milkValue.low - feedCost.high;
  const totalHigh = milkValue.high - feedCost.low;
  const total: BoundedEstimate = {
    estimated: totalEstimated,
    low: totalLow,
    high: totalHigh,
    relativeBandPct: totalEstimated === 0 ? 0 : ((totalHigh - totalLow) / 2 / Math.abs(totalEstimated)) * 100,
  };
  const cows = positive(milkingCowDays, "milkingCowDays");
  const primary = perCowDay(total, cows);
  const traceAssumptions = unique([...milkValue.provenance.assumptionIds, ...feedCost.provenance.assumptionIds]);
  return {
    ...primary,
    basis: "currency_per_cow_day",
    milkingCowDays: cows,
    total,
    provenance: {
      inputs: {
        milkValueEstimated: milkValue.estimated,
        milkValueLow: milkValue.low,
        milkValueHigh: milkValue.high,
        feedCostEstimated: feedCost.estimated,
        feedCostLow: feedCost.low,
        feedCostHigh: feedCost.high,
        milkingCowDays: cows,
      },
      sourceProvenance: ["derived_from_milk_value_and_feed_cost"],
      assumptionIds: traceAssumptions,
      formula: "(milkValue − feedCost) / milkingCowDays; low uses milk low minus feed high, high uses milk high minus feed low",
    },
  };
}

export function identifyVarianceDrivers(
  input: FarmDayInput,
  metrics: Pick<DailyMetrics, "feedCost" | "reconciliation">,
  previous?: Pick<DailyMetrics, "feedCost">,
  customOptions?: Partial<CalculationOptions>,
): VarianceDriver[] {
  const optionSet = optionsWithDefaults(customOptions).assumptions;
  const normalized = quarantineDuplicateRobotRecords(input.robotMilk);
  const drivers: VarianceDriver[] = [];
  for (const event of input.downtime ?? []) {
    if (event.durationHours <= 0) continue;
    const robotMilkKg = normalized.records.find(({ robotId }) => robotId === event.robotId)?.milkKg ?? 0;
    const productiveHours = Math.max(1, optionSet.hoursPerDay.value - event.durationHours);
    const estimatedImpact = (robotMilkKg / productiveHours) * event.durationHours;
    drivers.push({
      kind: "robot_downtime",
      direction: "adverse",
      estimatedImpact,
      unit: "kg",
      detail: `${event.robotId} lost an estimated ${estimatedImpact.toFixed(0)} kg during ${event.durationHours.toFixed(1)} hours of downtime.`,
      assumptionIds: assumptionIds(optionSet.hoursPerDay),
    });
  }
  if (metrics.reconciliation.comparable && metrics.reconciliation.status !== "reconciled") {
    drivers.push({
      kind: "reconciliation_gap",
      direction: "adverse",
      estimatedImpact: Math.abs(metrics.reconciliation.varianceKg ?? 0),
      unit: "kg",
      detail: `Robot and tank totals differ by ${Math.abs(metrics.reconciliation.varianceKg ?? 0).toFixed(0)} kg.`,
      assumptionIds: metrics.reconciliation.provenance.assumptionIds,
    });
  }
  if (metrics.feedCost.source === "modeled") {
    drivers.push({
      kind: "missing_feed_invoice",
      direction: "adverse",
      estimatedImpact: metrics.feedCost.cost,
      unit: "currency",
      detail: "Feed cost uses the configured fallback rate until an invoice is supplied.",
      assumptionIds: metrics.feedCost.provenance.assumptionIds,
    });
  }
  if (previous && previous.feedCost.costPerKg > 0) {
    const costPerKgDelta = metrics.feedCost.costPerKg - previous.feedCost.costPerKg;
    if (costPerKgDelta !== 0) {
      const estimatedImpact = Math.abs(costPerKgDelta * metrics.feedCost.feedKg);
      drivers.push({
        kind: "feed_cost_change",
        direction: costPerKgDelta > 0 ? "adverse" : "favorable",
        estimatedImpact,
        unit: "currency",
        detail: `Feed unit cost moved ${Math.abs(costPerKgDelta * 100).toFixed(1)} cents per kg from the comparison period.`,
        assumptionIds: [],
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
  const optionSet = optionsWithDefaults(customOptions).assumptions;
  const cows = positive(input.milkingCowDays, "milkingCowDays");
  const normalized = quarantineDuplicateRobotRecords(input.robotMilk);
  const robotMilkKg = sum(normalized.records.map(({ milkKg }) => nonNegative(milkKg, "robotMilk.milkKg")));
  const reconciliation = reconcileRobotToTank(robotMilkKg, input.tankMilk, customOptions);
  const milkKg = isComparablePickup(input.tankMilk) ? input.tankMilk.milkKg : robotMilkKg;
  const milkValue = estimateMilkValue(milkKg, input.milkPricePerKg, cows, isComparablePickup(input.tankMilk) ? "tank_pickup" : "robot_records", customOptions);
  const feedCost = estimateFeedCost(input, robotMilkKg, customOptions);
  const dataQuality = scoreDataQuality(input, reconciliation, normalized.quarantinedRobotIds, customOptions);
  const incomeOverFeedCost = estimateIncomeOverFeedCost(milkValue, feedCost, cows);
  const varianceDrivers = identifyVarianceDrivers(input, { feedCost, reconciliation }, previous, customOptions);
  return {
    date: input.date,
    milkingCowDays: cows,
    milkValue,
    feedCost,
    incomeOverFeedCost,
    reconciliation,
    dataQuality,
    varianceDrivers,
    assumptionIds: unique([
      ...milkValue.provenance.assumptionIds,
      ...feedCost.provenance.assumptionIds,
      ...incomeOverFeedCost.provenance.assumptionIds,
      ...reconciliation.provenance.assumptionIds,
      ...dataQuality.assumptionIds,
      optionSet.digestDqThreshold.id,
    ]),
  };
}

export function composeDigest(
  metrics: DailyMetrics,
  customOptions?: Partial<CalculationOptions>,
): FarmDigest {
  const thresholdAssumption = optionsWithDefaults(customOptions).assumptions.digestDqThreshold;
  const reasonCodes = metrics.dataQuality.reasons.map(({ code }) => code);
  const digestAssumptionIds = unique([...metrics.assumptionIds, thresholdAssumption.id]);
  if (metrics.dataQuality.score < thresholdAssumption.value) {
    return {
      status: "suppressed",
      dqScore: metrics.dataQuality.score,
      dqThreshold: thresholdAssumption.value,
      reasonCodes,
      assumptionIds: digestAssumptionIds,
      headline: `Digest withheld: evidence score ${metrics.dataQuality.score}/100 is below ${thresholdAssumption.value}.`,
      observations: ["Supply the missing records and regenerate the digest."],
    };
  }
  const estimate = metrics.incomeOverFeedCost;
  return {
    status: "available",
    dqScore: metrics.dataQuality.score,
    dqThreshold: thresholdAssumption.value,
    reasonCodes,
    assumptionIds: digestAssumptionIds,
    headline: `Income Over Feed Cost estimate: ${estimate.estimated.toFixed(2)} per cow-day.`,
    observations: [
      `IOFC range: ${estimate.low.toFixed(2)} to ${estimate.high.toFixed(2)} per cow-day.`,
      `Milk value source: ${metrics.milkValue.source}; feed cost source: ${metrics.feedCost.source}.`,
      metrics.reconciliation.comparable
        ? `Robot-to-tank variance: ${(metrics.reconciliation.varianceKg ?? 0).toFixed(0)} kg (${(metrics.reconciliation.variancePct ?? 0).toFixed(1)}%).`
        : "Robot-to-tank comparison is unavailable for this no-pickup record.",
    ],
  };
}

export const defaultCalculationOptions: Readonly<CalculationOptions> = defaults;