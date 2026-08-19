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
  /** Number of cows producing milk during this calendar day. */
  milkingCowDays: number;
  robotMilk: RobotMilkRecord[];
  /** Omit this on no-pickup days. A zero value is treated as non-comparable. */
  tankMilk?: TankMilkRecord;
  feedInvoice?: FeedInvoice;
  milkPricePerKg: number;
  knownRobotIds?: RobotId[];
  expectedFeedKg?: number;
  downtime?: DowntimeEvent[];
}

export type AssumptionKey =
  | "milkValueUncertaintyPct"
  | "invoicedFeedUncertaintyPct"
  | "modeledFeedUncertaintyPct"
  | "defaultEstimatedFeedCostPerKg"
  | "defaultFeedKgPerMilkKg"
  | "digestDqThreshold"
  | "reconciliationStablePct"
  | "reconciliationReviewPct"
  | "dqMissingFeedInvoicePenalty"
  | "dqReconciliationReviewPenalty"
  | "dqReconciliationInvestigatePenalty"
  | "dqIncompleteRobotPenalty"
  | "dqIncompleteRobotMaxPenalty"
  | "dqDuplicateRobotPenalty"
  | "hoursPerDay";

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

export interface MilkValueEstimate extends BoundedEstimate {
  milkKg: number;
  pricePerKg: number;
  source: "tank_pickup" | "robot_records";
  perCowDay: BoundedEstimate;
  provenance: CalculationTrace;
}

export interface FeedCostEstimate extends BoundedEstimate {
  feedKg: number;
  cost: number;
  costPerKg: number;
  source: "invoice" | "modeled";
  perCowDay: BoundedEstimate;
  provenance: CalculationTrace;
}

export type ReconciliationStatus = "reconciled" | "review" | "investigate" | "not_comparable";

export interface RobotTankReconciliation {
  robotMilkKg: number;
  tankMilkKg: number | null;
  varianceKg: number | null;
  variancePct: number | null;
  status: ReconciliationStatus;
  comparable: boolean;
  provenance: CalculationTrace;
}

export type DqReasonCode =
  | "MISSING_FEED_INVOICE"
  | "ROBOT_TO_TANK_DRIFT"
  | "INCOMPLETE_ROBOT_COVERAGE"
  | "DUPLICATE_ROBOT_RECORD";

export interface DqReason {
  code: DqReasonCode;
  penalty: number;
  detail: string;
  assumptionIds: string[];
}

export interface DataQualityScore {
  score: number;
  reasons: DqReason[];
  /** Extra records excluded from computation to prevent double counting. */
  quarantinedRobotIds: RobotId[];
  assumptionIds: string[];
}

export type VarianceDriverKind =
  | "robot_downtime"
  | "reconciliation_gap"
  | "feed_cost_change"
  | "missing_feed_invoice";

export interface VarianceDriver {
  kind: VarianceDriverKind;
  direction: "adverse" | "favorable" | "neutral";
  estimatedImpact: number;
  unit: "kg" | "currency" | "percent";
  detail: string;
  assumptionIds: string[];
}

/** Primary IOFC values are expressed in currency per cow-day. */
export interface IncomeOverFeedCostEstimate extends BoundedEstimate {
  basis: "currency_per_cow_day";
  milkingCowDays: number;
  total: BoundedEstimate;
  provenance: CalculationTrace;
}

export interface DailyMetrics {
  date: ISODate;
  milkingCowDays: number;
  milkValue: MilkValueEstimate;
  feedCost: FeedCostEstimate;
  /** The primary result: estimated Income Over Feed Cost per cow-day. */
  incomeOverFeedCost: IncomeOverFeedCostEstimate;
  reconciliation: RobotTankReconciliation;
  dataQuality: DataQualityScore;
  varianceDrivers: VarianceDriver[];
  assumptionIds: string[];
}

export interface FarmDigest {
  status: "available" | "suppressed";
  dqScore: number;
  dqThreshold: number;
  reasonCodes: DqReasonCode[];
  assumptionIds: string[];
  headline: string;
  observations: string[];
}