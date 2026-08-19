import {
  type Assumption,
  type AssumptionSet,
  type BoundedEstimate,
  type CalculationContext,
  type CalculationOptions,
  type DataQualityScore,
  type DailyMetrics,
  type DqReason,
  type FarmDayInput,
  type FarmDigest,
  type FeedCostEstimate,
  type IncomeOverFeedCostEstimate,
  type MilkValueEstimate,
  type PerCowDayEstimate,
  type PickupComparisonState,
  type QuarantinedRobotRecord,
  type RobotMilkRecord,
  type RobotTankReconciliation,
  type TankMilkRecord,
  type VarianceDriver,
} from './types';

const assumptions: AssumptionSet = {
  milkValueUncertaintyPct: {
    id: 'milk-value-uncertainty/v1',
    value: 8,
    unit: 'percent',
    description: 'Milk value uncertainty band.',
  },
  invoicedFeedUncertaintyPct: {
    id: 'invoiced-feed-uncertainty/v1',
    value: 2,
    unit: 'percent',
    description: 'Feed-cost uncertainty when an invoice is supplied.',
  },
  modeledFeedUncertaintyPct: {
    id: 'modeled-feed-uncertainty/v1',
    value: 12,
    unit: 'percent',
    description: 'Feed-cost uncertainty when a fallback model is used.',
  },
  defaultEstimatedFeedCostPerKg: {
    id: 'default-feed-cost-per-kg/v1',
    value: 0.32,
    unit: 'currency_per_kg',
    description: 'Fallback feed unit cost.',
  },
  defaultFeedKgPerMilkKg: {
    id: 'default-feed-ratio/v1',
    value: 1.7,
    unit: 'kg_feed_per_kg_milk',
    description: 'Fallback feed quantity ratio on the robot-record production basis.',
  },
  digestDqThreshold: {
    id: 'digest-dq-threshold/v1',
    value: 70,
    unit: 'score',
    description: 'Minimum evidence score required to publish a digest.',
  },
  reconciliationStablePct: {
    id: 'reconciliation-stable-threshold/v1',
    value: 2,
    unit: 'percent',
    description: 'Maximum absolute variance for a reconciled pickup.',
  },
  reconciliationReviewPct: {
    id: 'reconciliation-review-threshold/v1',
    value: 5,
    unit: 'percent',
    description: 'Maximum absolute variance before investigation is required.',
  },
  dqMissingFeedInvoicePenalty: {
    id: 'dq-missing-feed-invoice/v1',
    value: 42,
    unit: 'score_points',
    description: 'Evidence-score deduction for an absent feed invoice.',
  },
  dqReconciliationReviewPenalty: {
    id: 'dq-reconciliation-review/v1',
    value: 10,
    unit: 'score_points',
    description: 'Evidence-score deduction for a pickup requiring review.',
  },
  dqReconciliationInvestigatePenalty: {
    id: 'dq-reconciliation-investigate/v1',
    value: 22,
    unit: 'score_points',
    description: 'Evidence-score deduction for a pickup requiring investigation.',
  },
  dqIncompleteRobotPenalty: {
    id: 'dq-incomplete-robot/v1',
    value: 10,
    unit: 'score_points_per_robot',
    description: 'Evidence-score deduction per missing robot record.',
  },
  dqIncompleteRobotMaxPenalty: {
    id: 'dq-incomplete-robot-cap/v1',
    value: 30,
    unit: 'score_points',
    description: 'Maximum deduction for missing robot records.',
  },
  dqDuplicateRobotPenalty: {
    id: 'dq-duplicate-robot/v1',
    value: 25,
    unit: 'score_points',
    description: 'Evidence-score deduction when duplicate robot records are quarantined.',
  },
  dqQuarantinedRobotPenalty: {
    id: 'dq-quarantined-robot/v1',
    value: 25,
    unit: 'score_points',
    description:
      'Evidence-score deduction when nonpositive or implausible robot records are quarantined.',
  },
  dqInvalidTankPenalty: {
    id: 'dq-invalid-tank-pickup/v1',
    value: 15,
    unit: 'score_points',
    description: 'Evidence-score deduction for an invalid nonzero tank pickup.',
  },
  dqInvalidFeedInvoicePenalty: {
    id: 'dq-invalid-feed-invoice/v1',
    value: 55,
    unit: 'score_points',
    description: 'Evidence-score deduction for an invalid feed invoice.',
  },
  dqInvalidMilkPricePenalty: {
    id: 'dq-invalid-milk-price/v1',
    value: 60,
    unit: 'score_points',
    description: 'Evidence-score deduction for an invalid milk price.',
  },
  dqNoCowDenominatorPenalty: {
    id: 'dq-no-cow-denominator/v1',
    value: 60,
    unit: 'score_points',
    description: 'Evidence-score deduction when a cow-day denominator is unavailable.',
  },
  hoursPerDay: {
    id: 'hours-per-calendar-day/v1',
    value: 24,
    unit: 'hours',
    description: 'Hours in a calendar-day production period.',
  },
  maxRobotMilkKgPerDay: {
    id: 'max-robot-milk-kg-per-day/v1',
    value: 2_500,
    unit: 'kg',
    description: 'Maximum plausible robot milk quantity for one day.',
  },
  maxTankMilkKgPerDay: {
    id: 'max-tank-milk-kg-per-day/v1',
    value: 20_000,
    unit: 'kg',
    description: 'Maximum plausible tank pickup quantity for one day.',
  },
  maxMilkPricePerKg: {
    id: 'max-milk-price-per-kg/v1',
    value: 10,
    unit: 'currency_per_kg',
    description: 'Maximum plausible milk price.',
  },
  maxFeedKgPerDay: {
    id: 'max-feed-kg-per-day/v1',
    value: 50_000,
    unit: 'kg',
    description: 'Maximum plausible feed quantity for one day.',
  },
};

const defaults: CalculationOptions = { assumptions };
const sum = (values: number[]): number => values.reduce((total, value) => total + value, 0);
const clamp = (value: number, min: number, max: number): number =>
  Math.min(max, Math.max(min, value));
const unique = <T>(values: T[]): T[] => [...new Set(values)];
const isFiniteNumber = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value);
const isValidPositive = (value: unknown, maximum = Number.POSITIVE_INFINITY): value is number =>
  isFiniteNumber(value) && value > 0 && value <= maximum;
const safeNonnegative = (value: unknown): number =>
  isFiniteNumber(value) && value >= 0 ? value : 0;
const traceNumber = (value: unknown): number | null => (isFiniteNumber(value) ? value : null);
const assumptionIds = (...records: Assumption[]): string[] => records.map(({ id }) => id);
const optionsWithDefaults = (customOptions?: Partial<CalculationOptions>): CalculationOptions => ({
  assumptions: { ...defaults.assumptions, ...customOptions?.assumptions },
});
const bounded = (estimated: number, uncertaintyPct: number): BoundedEstimate => {
  const safeUncertaintyPct = safeNonnegative(uncertaintyPct);
  const halfRange = (estimated * safeUncertaintyPct) / 100;
  return {
    estimated,
    low: estimated - halfRange,
    high: estimated + halfRange,
    relativeBandPct: safeUncertaintyPct,
  };
};
const perCowDay = (estimate: BoundedEstimate, milkingCowDays: unknown): PerCowDayEstimate => {
  if (!isValidPositive(milkingCowDays)) {
    return {
      estimated: null,
      low: null,
      high: null,
      relativeBandPct: null,
      denominatorStatus: 'no_denominator',
      milkingCowDays: null,
    };
  }
  const estimated = estimate.estimated / milkingCowDays;
  const low = estimate.low / milkingCowDays;
  const high = estimate.high / milkingCowDays;
  return {
    estimated,
    low,
    high,
    relativeBandPct: estimated === 0 ? 0 : ((high - low) / 2 / Math.abs(estimated)) * 100,
    denominatorStatus: 'available',
    milkingCowDays,
  };
};
const median = (values: number[]): number | null => {
  if (values.length === 0) return null;
  const ordered = [...values].sort((a, b) => a - b);
  const middle = Math.floor(ordered.length / 2);
  return ordered.length % 2 === 0 ? (ordered[middle - 1] + ordered[middle]) / 2 : ordered[middle];
};

export interface NormalizedRobotMilk {
  records: RobotMilkRecord[];
  quarantinedRobotRecords: QuarantinedRobotRecord[];
  quarantinedRobotIds: string[];
}

/** Keeps the first valid record for each robot and quarantines duplicates, nonpositive, and implausible values. */
export function quarantineDuplicateRobotRecords(
  records: RobotMilkRecord[],
  customOptions?: Partial<CalculationOptions>,
): NormalizedRobotMilk {
  const optionSet = optionsWithDefaults(customOptions).assumptions;
  const seen = new Set<string>();
  const quarantinedRobotRecords: QuarantinedRobotRecord[] = [];
  const validRecords: RobotMilkRecord[] = [];
  for (const record of records) {
    if (seen.has(record.robotId)) {
      quarantinedRobotRecords.push({ robotId: record.robotId, reason: 'duplicate' });
      continue;
    }
    seen.add(record.robotId);
    if (!isFiniteNumber(record.milkKg) || record.milkKg <= 0) {
      quarantinedRobotRecords.push({ robotId: record.robotId, reason: 'nonpositive_or_nonfinite' });
      continue;
    }
    if (record.milkKg > optionSet.maxRobotMilkKgPerDay.value) {
      quarantinedRobotRecords.push({ robotId: record.robotId, reason: 'implausible' });
      continue;
    }
    validRecords.push(record);
  }
  return {
    records: validRecords,
    quarantinedRobotRecords,
    quarantinedRobotIds: unique(quarantinedRobotRecords.map(({ robotId }) => robotId)),
  };
}

const pickupState = (
  tankMilk: TankMilkRecord | undefined,
  optionSet: AssumptionSet,
): PickupComparisonState => {
  if (!tankMilk || tankMilk.pickupOccurred === false || tankMilk.milkKg === 0) return 'no_pickup';
  if (
    !isFiniteNumber(tankMilk.milkKg) ||
    tankMilk.milkKg < 0 ||
    tankMilk.milkKg > optionSet.maxTankMilkKgPerDay.value
  )
    return 'invalid_pickup';
  return 'comparable';
};
const validFeedInvoice = (input: FarmDayInput, optionSet: AssumptionSet): boolean =>
  Boolean(
    input.feedInvoice &&
      isValidPositive(input.feedInvoice.feedKg, optionSet.maxFeedKgPerDay.value) &&
      isValidPositive(input.feedInvoice.amount),
  );
const validMilkPrice = (input: FarmDayInput, optionSet: AssumptionSet): boolean =>
  isValidPositive(input.milkPricePerKg, optionSet.maxMilkPricePerKg.value);

/** Milk revenue always uses quarantined robot records; tank pickup is reconciliation-only. */
export function estimateMilkValue(
  robotMilkKg: number,
  pricePerKg: number | undefined,
  milkingCowDays: number | undefined,
  customOptions?: Partial<CalculationOptions>,
): MilkValueEstimate {
  const optionSet = optionsWithDefaults(customOptions).assumptions;
  const safeMilkKg = safeNonnegative(robotMilkKg);
  const priceIsValid = isValidPositive(pricePerKg, optionSet.maxMilkPricePerKg.value);
  const safePrice = priceIsValid ? (pricePerKg ?? 0) : 0;
  const total = bounded(safeMilkKg * safePrice, optionSet.milkValueUncertaintyPct.value);
  return {
    milkKg: safeMilkKg,
    pricePerKg: safePrice,
    source: 'robot_records',
    ...total,
    perCowDay: perCowDay(total, milkingCowDays),
    provenance: {
      inputs: {
        robotMilkKg: safeMilkKg,
        milkPricePerKg: traceNumber(pricePerKg),
        milkingCowDays: traceNumber(milkingCowDays),
        denominatorStatus: isValidPositive(milkingCowDays) ? 'available' : 'no_denominator',
      },
      sourceProvenance: [
        'quarantined_robot_records',
        priceIsValid ? 'supplied_milk_price' : 'quarantined_milk_price',
      ],
      assumptionIds: assumptionIds(optionSet.milkValueUncertaintyPct, optionSet.maxMilkPricePerKg),
      formula:
        'productionBasis=robot_records; robotMilkKg × milkPricePerKg, with configured milk-value uncertainty',
    },
  };
}

export function reconcileRobotToTank(
  robotMilkKg: number,
  tankMilk: TankMilkRecord | undefined,
  customOptions?: Partial<CalculationOptions>,
): RobotTankReconciliation {
  const optionSet = optionsWithDefaults(customOptions).assumptions;
  const robots = safeNonnegative(robotMilkKg);
  const state = pickupState(tankMilk, optionSet);
  const traceAssumptions = assumptionIds(
    optionSet.reconciliationStablePct,
    optionSet.reconciliationReviewPct,
    optionSet.maxTankMilkKgPerDay,
  );
  if (state !== 'comparable') {
    return {
      robotMilkKg: robots,
      tankMilkKg: null,
      varianceKg: null,
      variancePct: null,
      status: 'not_comparable',
      comparable: false,
      pickupComparisonState: state,
      provenance: {
        inputs: {
          robotMilkKg: robots,
          tankMilkKg: traceNumber(tankMilk?.milkKg),
          pickupOccurred: tankMilk?.pickupOccurred ?? false,
        },
        sourceProvenance: [
          'robot_milk_records',
          state === 'no_pickup' ? 'no_comparable_tank_pickup' : 'quarantined_tank_pickup',
        ],
        assumptionIds: traceAssumptions,
        formula:
          'No reconciliation is calculated when the tank pickup is absent, disabled, zero, or invalid.',
      },
    };
  }
  const tank = safeNonnegative(tankMilk?.milkKg);
  const varianceKg = robots - tank;
  const variancePct = (varianceKg / tank) * 100;
  const absolutePct = Math.abs(variancePct);
  const status =
    absolutePct <= optionSet.reconciliationStablePct.value
      ? 'reconciled'
      : absolutePct <= optionSet.reconciliationReviewPct.value
        ? 'review'
        : 'investigate';
  return {
    robotMilkKg: robots,
    tankMilkKg: tank,
    varianceKg,
    variancePct,
    status,
    comparable: true,
    pickupComparisonState: 'comparable',
    provenance: {
      inputs: { robotMilkKg: robots, tankMilkKg: tank },
      sourceProvenance: ['robot_milk_records', 'tank_pickup'],
      assumptionIds: traceAssumptions,
      formula:
        '(robotMilkKg − tankMilkKg) / tankMilkKg × 100; reconciliation is separate from production basis',
    },
  };
}

export function estimateFeedCost(
  input: FarmDayInput,
  robotMilkKg: number,
  customOptions?: Partial<CalculationOptions>,
): FeedCostEstimate {
  const optionSet = optionsWithDefaults(customOptions).assumptions;
  if (validFeedInvoice(input, optionSet) && input.feedInvoice) {
    const feedKg = input.feedInvoice.feedKg;
    const cost = input.feedInvoice.amount;
    const total = bounded(cost, optionSet.invoicedFeedUncertaintyPct.value);
    return {
      feedKg,
      cost,
      costPerKg: cost / feedKg,
      source: 'invoice',
      fallbackPolicy: 'invoice_present',
      ...total,
      perCowDay: perCowDay(total, input.milkingCowDays),
      provenance: {
        inputs: {
          feedKg,
          invoiceAmount: cost,
          milkingCowDays: traceNumber(input.milkingCowDays),
          denominatorStatus: isValidPositive(input.milkingCowDays) ? 'available' : 'no_denominator',
        },
        sourceProvenance: [`feed_invoice:${input.feedInvoice.invoiceId}`],
        assumptionIds: assumptionIds(
          optionSet.invoicedFeedUncertaintyPct,
          optionSet.maxFeedKgPerDay,
        ),
        formula: 'invoice amount, with configured invoiced-feed uncertainty',
      },
    };
  }
  const expectedFeedKg = isValidPositive(input.expectedFeedKg, optionSet.maxFeedKgPerDay.value)
    ? (input.expectedFeedKg ?? 0)
    : null;
  const expectedFeedIsValid = expectedFeedKg !== null;
  const feedKg =
    expectedFeedKg ?? safeNonnegative(robotMilkKg) * optionSet.defaultFeedKgPerMilkKg.value;
  const cost = feedKg * optionSet.defaultEstimatedFeedCostPerKg.value;
  const total = bounded(cost, optionSet.modeledFeedUncertaintyPct.value);
  const modelAssumptions = expectedFeedIsValid
    ? assumptionIds(
        optionSet.defaultEstimatedFeedCostPerKg,
        optionSet.modeledFeedUncertaintyPct,
        optionSet.maxFeedKgPerDay,
      )
    : assumptionIds(
        optionSet.defaultFeedKgPerMilkKg,
        optionSet.defaultEstimatedFeedCostPerKg,
        optionSet.modeledFeedUncertaintyPct,
        optionSet.maxFeedKgPerDay,
      );
  return {
    feedKg,
    cost,
    costPerKg: optionSet.defaultEstimatedFeedCostPerKg.value,
    source: 'modeled',
    fallbackPolicy: 'retain_raw_estimate_digest_suppressed',
    ...total,
    perCowDay: perCowDay(total, input.milkingCowDays),
    provenance: {
      inputs: {
        productionBasis: 'robot_records',
        robotMilkKg: safeNonnegative(robotMilkKg),
        expectedFeedKg: traceNumber(input.expectedFeedKg),
        milkingCowDays: traceNumber(input.milkingCowDays),
        denominatorStatus: isValidPositive(input.milkingCowDays) ? 'available' : 'no_denominator',
      },
      sourceProvenance: [
        input.feedInvoice ? 'quarantined_feed_invoice' : 'missing_feed_invoice',
        'modeled_feed_cost',
      ],
      assumptionIds: modelAssumptions,
      formula: expectedFeedIsValid
        ? 'productionBasis=robot_records; expectedFeedKg × configured feed cost per kg'
        : 'productionBasis=robot_records; robotMilkKg × configured feed ratio × configured feed cost per kg',
    },
  };
}

export function scoreDataQuality(
  input: FarmDayInput,
  reconciliation: RobotTankReconciliation,
  normalized: NormalizedRobotMilk = quarantineDuplicateRobotRecords(input.robotMilk),
  customOptions?: Partial<CalculationOptions>,
): DataQualityScore {
  const optionSet = optionsWithDefaults(customOptions).assumptions;
  const reasons: DqReason[] = [];
  const invoiceIsValid = validFeedInvoice(input, optionSet);
  if (!invoiceIsValid) {
    const isMissing = !input.feedInvoice;
    const assumption = isMissing
      ? optionSet.dqMissingFeedInvoicePenalty
      : optionSet.dqInvalidFeedInvoicePenalty;
    reasons.push({
      code: isMissing ? 'MISSING_FEED_INVOICE' : 'INVALID_FEED_INVOICE',
      penalty: assumption.value,
      detail: isMissing
        ? 'Feed cost is modeled because no invoice was supplied; raw estimate is retained but digest is suppressed.'
        : 'Feed invoice was quarantined and feed cost is modeled.',
      assumptionIds: assumptionIds(assumption),
    });
  }
  if (reconciliation.status === 'review' || reconciliation.status === 'investigate') {
    const assumption =
      reconciliation.status === 'review'
        ? optionSet.dqReconciliationReviewPenalty
        : optionSet.dqReconciliationInvestigatePenalty;
    reasons.push({
      code: 'ROBOT_TO_TANK_DRIFT',
      penalty: assumption.value,
      detail: `Robot-to-tank variance is ${Math.abs(reconciliation.variancePct ?? 0).toFixed(1)}%.`,
      assumptionIds: assumptionIds(assumption),
    });
  }
  if (reconciliation.pickupComparisonState === 'invalid_pickup') {
    reasons.push({
      code: 'INVALID_TANK_PICKUP',
      penalty: optionSet.dqInvalidTankPenalty.value,
      detail: 'The nonzero tank pickup was quarantined as implausible or invalid.',
      assumptionIds: assumptionIds(optionSet.dqInvalidTankPenalty, optionSet.maxTankMilkKgPerDay),
    });
  }
  if (input.knownRobotIds) {
    const reported = new Set(normalized.records.map(({ robotId }) => robotId));
    const missing = input.knownRobotIds.filter((robotId) => !reported.has(robotId));
    if (missing.length > 0) {
      reasons.push({
        code: 'INCOMPLETE_ROBOT_COVERAGE',
        penalty: Math.min(
          optionSet.dqIncompleteRobotMaxPenalty.value,
          missing.length * optionSet.dqIncompleteRobotPenalty.value,
        ),
        detail: `No valid milk record was supplied for ${missing.join(', ')}.`,
        assumptionIds: assumptionIds(
          optionSet.dqIncompleteRobotPenalty,
          optionSet.dqIncompleteRobotMaxPenalty,
        ),
      });
    }
  }
  const duplicates = normalized.quarantinedRobotRecords.filter(
    ({ reason }) => reason === 'duplicate',
  );
  if (duplicates.length > 0) {
    reasons.push({
      code: 'DUPLICATE_ROBOT_RECORD',
      penalty: optionSet.dqDuplicateRobotPenalty.value,
      detail: `Duplicate records were quarantined for ${unique(duplicates.map(({ robotId }) => robotId)).join(', ')}.`,
      assumptionIds: assumptionIds(optionSet.dqDuplicateRobotPenalty),
    });
  }
  const invalidRobotRecords = normalized.quarantinedRobotRecords.filter(
    ({ reason }) => reason !== 'duplicate',
  );
  if (invalidRobotRecords.length > 0) {
    reasons.push({
      code: 'QUARANTINED_ROBOT_RECORD',
      penalty: optionSet.dqQuarantinedRobotPenalty.value,
      detail: `Nonpositive or implausible records were quarantined for ${unique(invalidRobotRecords.map(({ robotId }) => robotId)).join(', ')}.`,
      assumptionIds: assumptionIds(
        optionSet.dqQuarantinedRobotPenalty,
        optionSet.maxRobotMilkKgPerDay,
      ),
    });
  }
  if (!validMilkPrice(input, optionSet)) {
    reasons.push({
      code: 'INVALID_MILK_PRICE',
      penalty: optionSet.dqInvalidMilkPricePenalty.value,
      detail: 'Milk price was quarantined; revenue is retained as zero rather than throwing.',
      assumptionIds: assumptionIds(
        optionSet.dqInvalidMilkPricePenalty,
        optionSet.maxMilkPricePerKg,
      ),
    });
  }
  if (!isValidPositive(input.milkingCowDays)) {
    reasons.push({
      code: 'NO_COW_DENOMINATOR',
      penalty: optionSet.dqNoCowDenominatorPenalty.value,
      detail: 'Cow-day denominator is unavailable; only total estimates are available.',
      assumptionIds: assumptionIds(optionSet.dqNoCowDenominatorPenalty),
    });
  }
  return {
    score: clamp(100 - sum(reasons.map(({ penalty }) => penalty)), 0, 100),
    reasons,
    quarantinedRobotIds: normalized.quarantinedRobotIds,
    quarantinedRobotRecords: normalized.quarantinedRobotRecords,
    assumptionIds: unique(reasons.flatMap(({ assumptionIds: ids }) => ids)),
  };
}

export function estimateIncomeOverFeedCost(
  milkValue: MilkValueEstimate,
  feedCost: FeedCostEstimate,
  milkingCowDays: number | undefined,
): IncomeOverFeedCostEstimate {
  const total: BoundedEstimate = {
    estimated: milkValue.estimated - feedCost.estimated,
    low: milkValue.low - feedCost.high,
    high: milkValue.high - feedCost.low,
    relativeBandPct: 0,
  };
  total.relativeBandPct =
    total.estimated === 0 ? 0 : ((total.high - total.low) / 2 / Math.abs(total.estimated)) * 100;
  return {
    ...perCowDay(total, milkingCowDays),
    basis: 'currency_per_cow_day',
    total,
    provenance: {
      inputs: {
        milkValueEstimated: milkValue.estimated,
        milkValueLow: milkValue.low,
        milkValueHigh: milkValue.high,
        feedCostEstimated: feedCost.estimated,
        feedCostLow: feedCost.low,
        feedCostHigh: feedCost.high,
        milkingCowDays: traceNumber(milkingCowDays),
        denominatorStatus: isValidPositive(milkingCowDays) ? 'available' : 'no_denominator',
      },
      sourceProvenance: ['derived_from_robot_record_milk_value_and_feed_cost'],
      assumptionIds: unique([
        ...milkValue.provenance.assumptionIds,
        ...feedCost.provenance.assumptionIds,
      ]),
      formula:
        '(robot-record milk value − feed cost) / milkingCowDays; low uses milk low minus feed high, high uses milk high minus feed low',
    },
  };
}

const driverSort = (drivers: VarianceDriver[]): VarianceDriver[] =>
  [...drivers]
    .filter(({ estimatedImpact }) => estimatedImpact > 0)
    .sort((left, right) => {
      const rank = (driver: VarianceDriver): number =>
        driver.direction === 'adverse' ? 0 : driver.direction === 'favorable' ? 1 : 2;
      return rank(left) - rank(right) || right.estimatedImpact - left.estimatedImpact;
    })
    .slice(0, 3);

export function identifyVarianceDrivers(
  input: FarmDayInput,
  metrics: Pick<DailyMetrics, 'feedCost' | 'reconciliation'>,
  context?: CalculationContext,
  customOptions?: Partial<CalculationOptions>,
): { varianceDrivers: VarianceDriver[]; uncertaintyDrivers: VarianceDriver[] } {
  const optionSet = optionsWithDefaults(customOptions).assumptions;
  const pricePerKg =
    validMilkPrice(input, optionSet) && isFiniteNumber(input.milkPricePerKg)
      ? input.milkPricePerKg
      : 0;
  const ranked: VarianceDriver[] = [];
  const uncertaintyDrivers: VarianceDriver[] = [];
  for (const event of input.downtime ?? []) {
    if (!isFiniteNumber(event.durationHours) || event.durationHours <= 0) continue;
    const trailingHourlyKg = median(
      (context?.trailingFarmDays ?? []).slice(-7).flatMap((day) => {
        const record = quarantineDuplicateRobotRecords(day.robotMilk, customOptions).records.find(
          ({ robotId }) => robotId === event.robotId,
        );
        return record ? [record.milkKg / optionSet.hoursPerDay.value] : [];
      }),
    );
    if (trailingHourlyKg === null) continue;
    const outageHours = Math.min(event.durationHours, optionSet.hoursPerDay.value);
    const grossLostMilkKg = trailingHourlyKg * outageHours;
    ranked.push({
      kind: 'robot_downtime',
      classification: 'ranked_variance',
      direction: 'adverse',
      estimatedImpact: grossLostMilkKg * pricePerKg,
      unit: 'currency',
      impactBasis: 'gross',
      detail: `${event.robotId} gross loss uses its trailing seven-day median of ${trailingHourlyKg.toFixed(1)} kg/hour for ${outageHours.toFixed(1)} hours; sibling-box recovery is not offset.`,
      provenance: {
        inputs: { trailingHourlyKg, outageHours, grossLostMilkKg, milkPricePerKg: pricePerKg },
        sourceProvenance: ['trailing_robot_records', 'supplied_milk_price'],
        assumptionIds: assumptionIds(
          optionSet.hoursPerDay,
          optionSet.maxRobotMilkKgPerDay,
          optionSet.maxMilkPricePerKg,
        ),
        formula:
          'gross currency loss = median(trailing seven robot-record kg/hour) × outage hours × milkPricePerKg',
      },
    });
  }
  if (metrics.reconciliation.comparable && metrics.reconciliation.status !== 'reconciled') {
    const gapKg = Math.abs(metrics.reconciliation.varianceKg ?? 0);
    ranked.push({
      kind: 'reconciliation_gap',
      classification: 'ranked_variance',
      direction: 'adverse',
      estimatedImpact: gapKg * pricePerKg,
      unit: 'currency',
      impactBasis: 'gross',
      detail: `Robot and tank totals differ by ${gapKg.toFixed(0)} kg, valued using the supplied milk price.`,
      provenance: {
        inputs: { gapKg, milkPricePerKg: pricePerKg },
        sourceProvenance: ['robot_milk_records', 'tank_pickup', 'supplied_milk_price'],
        assumptionIds: [
          ...metrics.reconciliation.provenance.assumptionIds,
          optionSet.maxMilkPricePerKg.id,
        ],
        formula: 'reconciliation gap currency impact = absolute variance kg × milkPricePerKg',
      },
    });
  }
  const previousFeed = context?.previousMetrics?.feedCost;
  if (previousFeed && previousFeed.costPerKg > 0) {
    const costPerKgDelta = metrics.feedCost.costPerKg - previousFeed.costPerKg;
    if (costPerKgDelta !== 0) {
      ranked.push({
        kind: 'feed_cost_change',
        classification: 'ranked_variance',
        direction: costPerKgDelta > 0 ? 'adverse' : 'favorable',
        estimatedImpact: Math.abs(costPerKgDelta * metrics.feedCost.feedKg),
        unit: 'currency',
        impactBasis: 'net',
        detail: `Feed unit cost moved ${Math.abs(costPerKgDelta * 100).toFixed(1)} cents per kg from the comparison period.`,
        provenance: {
          inputs: { costPerKgDelta, feedKg: metrics.feedCost.feedKg, milkPricePerKg: pricePerKg },
          sourceProvenance: ['current_feed_cost', 'previous_feed_cost', 'supplied_milk_price'],
          assumptionIds: [],
          formula: 'feed-cost currency impact = absolute feed unit-cost change × current feed kg',
        },
      });
    }
  }
  if (metrics.feedCost.fallbackPolicy === 'retain_raw_estimate_digest_suppressed') {
    uncertaintyDrivers.push({
      kind: 'missing_feed_invoice',
      classification: 'uncertainty',
      direction: 'neutral',
      estimatedImpact: (metrics.feedCost.high - metrics.feedCost.low) / 2,
      unit: 'currency',
      impactBasis: 'uncertainty',
      detail:
        'Missing or quarantined feed invoice widens the modeled-feed range; it is excluded from adverse-driver ranking.',
      provenance: {
        inputs: { feedCostLow: metrics.feedCost.low, feedCostHigh: metrics.feedCost.high },
        sourceProvenance: metrics.feedCost.provenance.sourceProvenance,
        assumptionIds: metrics.feedCost.provenance.assumptionIds,
        formula: 'feed uncertainty impact = (feed cost high − feed cost low) / 2',
      },
    });
  }
  return { varianceDrivers: driverSort(ranked), uncertaintyDrivers };
}

export function calculateDailyMetrics(
  input: FarmDayInput,
  context?: CalculationContext,
  customOptions?: Partial<CalculationOptions>,
): DailyMetrics {
  const optionSet = optionsWithDefaults(customOptions).assumptions;
  const normalized = quarantineDuplicateRobotRecords(input.robotMilk, customOptions);
  const robotMilkKg = sum(normalized.records.map(({ milkKg }) => milkKg));
  const reconciliation = reconcileRobotToTank(robotMilkKg, input.tankMilk, customOptions);
  const milkValue = estimateMilkValue(
    robotMilkKg,
    input.milkPricePerKg,
    input.milkingCowDays,
    customOptions,
  );
  const feedCost = estimateFeedCost(input, robotMilkKg, customOptions);
  const dataQuality = scoreDataQuality(input, reconciliation, normalized, customOptions);
  const incomeOverFeedCost = estimateIncomeOverFeedCost(milkValue, feedCost, input.milkingCowDays);
  const drivers = identifyVarianceDrivers(
    input,
    { feedCost, reconciliation },
    context,
    customOptions,
  );
  return {
    date: input.date,
    milkingCowDays: isValidPositive(input.milkingCowDays) ? (input.milkingCowDays ?? 0) : null,
    productionBasis: 'robot_records',
    milkValue,
    feedCost,
    incomeOverFeedCost,
    reconciliation,
    dataQuality,
    varianceDrivers: drivers.varianceDrivers,
    uncertaintyDrivers: drivers.uncertaintyDrivers,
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
  const explicitModelFallback =
    metrics.feedCost.fallbackPolicy === 'retain_raw_estimate_digest_suppressed';
  const noDenominator = metrics.incomeOverFeedCost.denominatorStatus === 'no_denominator';
  if (
    metrics.dataQuality.score < thresholdAssumption.value ||
    explicitModelFallback ||
    noDenominator
  ) {
    const cause = explicitModelFallback
      ? 'feed invoice fallback policy requires suppression'
      : noDenominator
        ? 'cow-day denominator is unavailable'
        : `evidence score ${metrics.dataQuality.score}/100 is below ${thresholdAssumption.value}`;
    return {
      status: 'suppressed',
      dqScore: metrics.dataQuality.score,
      dqThreshold: thresholdAssumption.value,
      reasonCodes,
      assumptionIds: digestAssumptionIds,
      headline: `Digest withheld: ${cause}.`,
      observations: [
        'Raw estimates remain available with their provenance and uncertainty bounds.',
      ],
    };
  }
  const estimate = metrics.incomeOverFeedCost;
  return {
    status: 'available',
    dqScore: metrics.dataQuality.score,
    dqThreshold: thresholdAssumption.value,
    reasonCodes,
    assumptionIds: digestAssumptionIds,
    headline: `Income Over Feed Cost estimate: ${(estimate.estimated ?? 0).toFixed(2)} per cow-day.`,
    observations: [
      `IOFC range: ${(estimate.low ?? 0).toFixed(2)} to ${(estimate.high ?? 0).toFixed(2)} per cow-day.`,
      'Production basis: quarantined robot records; tank pickup is reconciliation-only.',
      metrics.reconciliation.comparable
        ? `Robot-to-tank variance: ${(metrics.reconciliation.varianceKg ?? 0).toFixed(0)} kg (${(metrics.reconciliation.variancePct ?? 0).toFixed(1)}%).`
        : 'Robot-to-tank comparison is unavailable for this no-pickup or invalid-pickup record.',
    ],
  };
}

export const defaultCalculationOptions: Readonly<CalculationOptions> = defaults;
