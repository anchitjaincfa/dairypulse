export type ISODate = `${number}-${number}-${number}`;
export type RobotId = string;
export type TraceValue = string | number | boolean | null;

export interface RobotMilkRecord {
  robotId: RobotId;
  milkKg: number;
  sampleCount?: number;
}

export interface TankMilkRecord {
  milkKg: number;
  measuredAt?: string;
  pickupOccurred?: boolean;
}

export interface FeedInvoice {
  feedKg: number;
  amount: number;
  invoiceId: string;
  receivedAt?: string;
}

export interface DowntimeEvent {
  robotId: RobotId;
  startHour: number;
  durationHours: number;
  reason?: string;
}

export interface FarmDayInput {
  date: ISODate;
  /** Number of cows producing milk during this calendar day; may be absent when unknown. */
  milkingCowDays?: number;
  robotMilk: RobotMilkRecord[];
  /** Omit this on no-pickup days. A zero value is treated as non-comparable. */
  tankMilk?: TankMilkRecord;
  feedInvoice?: FeedInvoice;
  milkPricePerKg?: number;
  knownRobotIds?: RobotId[];
  expectedFeedKg?: number;
  downtime?: DowntimeEvent[];
}

export type AssumptionKey =
  | 'milkValueUncertaintyPct'
  | 'invoicedFeedUncertaintyPct'
  | 'modeledFeedUncertaintyPct'
  | 'defaultEstimatedFeedCostPerKg'
  | 'defaultFeedKgPerMilkKg'
  | 'digestDqThreshold'
  | 'reconciliationStablePct'
  | 'reconciliationReviewPct'
  | 'dqMissingFeedInvoicePenalty'
  | 'dqReconciliationReviewPenalty'
  | 'dqReconciliationInvestigatePenalty'
  | 'dqIncompleteRobotPenalty'
  | 'dqIncompleteRobotMaxPenalty'
  | 'dqDuplicateRobotPenalty'
  | 'dqQuarantinedRobotPenalty'
  | 'dqInvalidTankPenalty'
  | 'dqInvalidFeedInvoicePenalty'
  | 'dqInvalidMilkPricePenalty'
  | 'dqNoCowDenominatorPenalty'
  | 'hoursPerDay'
  | 'maxRobotMilkKgPerDay'
  | 'maxTankMilkKgPerDay'
  | 'maxMilkPricePerKg'
  | 'maxFeedKgPerDay';

export interface Assumption {
  /** Immutable, versioned identifier surfaced in calculation traces. */
  id: string;
  value: number;
  unit: string;
  description: string;
}

export type AssumptionSet = Record<AssumptionKey, Assumption>;

export interface CalculationOptions {
  assumptions: AssumptionSet;
}

export interface CalculationTrace {
  inputs: Record<string, TraceValue>;
  sourceProvenance: string[];
  assumptionIds: string[];
  formula: string;
}

export interface BoundedEstimate {
  estimated: number;
  low: number;
  high: number;
  /** Derived from component bounds; this is not necessarily a fixed percentage. */
  relativeBandPct: number;
}

export interface PerCowDayEstimate {
  estimated: number | null;
  low: number | null;
  high: number | null;
  relativeBandPct: number | null;
  denominatorStatus: 'available' | 'no_denominator';
  milkingCowDays: number | null;
}

export interface MilkValueEstimate extends BoundedEstimate {
  milkKg: number;
  pricePerKg: number;
  /** Revenue and modeled-feed production basis is always quarantined robot records. */
  source: 'robot_records';
  perCowDay: PerCowDayEstimate;
  provenance: CalculationTrace;
}

export type MissingInvoiceFallbackPolicy =
  | 'invoice_present'
  | 'retain_raw_estimate_digest_suppressed';

export interface FeedCostEstimate extends BoundedEstimate {
  feedKg: number;
  cost: number;
  costPerKg: number;
  source: 'invoice' | 'modeled';
  fallbackPolicy: MissingInvoiceFallbackPolicy;
  perCowDay: PerCowDayEstimate;
  provenance: CalculationTrace;
}

export type ReconciliationStatus = 'reconciled' | 'review' | 'investigate' | 'not_comparable';
export type PickupComparisonState = 'comparable' | 'no_pickup' | 'invalid_pickup';

export interface RobotTankReconciliation {
  robotMilkKg: number;
  tankMilkKg: number | null;
  varianceKg: number | null;
  variancePct: number | null;
  status: ReconciliationStatus;
  comparable: boolean;
  pickupComparisonState: PickupComparisonState;
  provenance: CalculationTrace;
}

export type DqReasonCode =
  | 'MISSING_FEED_INVOICE'
  | 'ROBOT_TO_TANK_DRIFT'
  | 'INCOMPLETE_ROBOT_COVERAGE'
  | 'DUPLICATE_ROBOT_RECORD'
  | 'QUARANTINED_ROBOT_RECORD'
  | 'INVALID_TANK_PICKUP'
  | 'INVALID_FEED_INVOICE'
  | 'INVALID_MILK_PRICE'
  | 'NO_COW_DENOMINATOR';

export interface DqReason {
  code: DqReasonCode;
  penalty: number;
  detail: string;
  assumptionIds: string[];
}

export interface QuarantinedRobotRecord {
  robotId: RobotId;
  reason: 'duplicate' | 'nonpositive_or_nonfinite' | 'implausible';
}

export interface DataQualityScore {
  score: number;
  reasons: DqReason[];
  /** Extra records excluded from computation to prevent double counting or invalid inputs. */
  quarantinedRobotIds: RobotId[];
  quarantinedRobotRecords: QuarantinedRobotRecord[];
  assumptionIds: string[];
}

export type VarianceDriverKind =
  | 'robot_downtime'
  | 'reconciliation_gap'
  | 'feed_cost_change'
  | 'missing_feed_invoice';

export interface VarianceDriver {
  kind: VarianceDriverKind;
  classification: 'ranked_variance' | 'uncertainty';
  direction: 'adverse' | 'favorable' | 'neutral';
  /** All driver impacts are normalized to currency. */
  estimatedImpact: number;
  unit: 'currency';
  /** Downtime loss is gross; it does not offset possible sibling-box recovery. */
  impactBasis: 'gross' | 'net' | 'uncertainty';
  detail: string;
  provenance: CalculationTrace;
}

/** Primary IOFC values are expressed in currency per cow-day when a denominator is available. */
export interface IncomeOverFeedCostEstimate extends PerCowDayEstimate {
  basis: 'currency_per_cow_day';
  total: BoundedEstimate;
  provenance: CalculationTrace;
}

export interface CalculationContext {
  /** Prior records, ordered oldest to newest. The last seven feed outage baselines. */
  trailingFarmDays?: FarmDayInput[];
  previousMetrics?: Pick<DailyMetrics, 'feedCost'>;
}

export interface DailyMetrics {
  date: ISODate;
  milkingCowDays: number | null;
  productionBasis: 'robot_records';
  milkValue: MilkValueEstimate;
  feedCost: FeedCostEstimate;
  /** The primary result: estimated Income Over Feed Cost per cow-day. */
  incomeOverFeedCost: IncomeOverFeedCostEstimate;
  reconciliation: RobotTankReconciliation;
  dataQuality: DataQualityScore;
  /** Ranked, capped economic variance drivers only. */
  varianceDrivers: VarianceDriver[];
  /** Separate uncertainty items; intentionally excluded from adverse-driver ranking. */
  uncertaintyDrivers: VarianceDriver[];
  assumptionIds: string[];
}

export interface FarmDigest {
  status: 'available' | 'suppressed';
  dqScore: number;
  dqThreshold: number;
  reasonCodes: DqReasonCode[];
  assumptionIds: string[];
  headline: string;
  observations: string[];
}
