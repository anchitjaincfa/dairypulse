export type ISODate = `${number}-${number}-${number}`;
export type RobotId = string;

export interface RobotMilkRecord {
  robotId: RobotId;
  milkKg: number;
  sampleCount?: number;
}

export interface TankMilkRecord {
  milkKg: number;
  measuredAt?: string;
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
  robotMilk: RobotMilkRecord[];
  tankMilk: TankMilkRecord;
  feedInvoice?: FeedInvoice;
  milkPricePerKg: number;
  knownRobotIds?: RobotId[];
  expectedFeedKg?: number;
  downtime?: DowntimeEvent[];
}

export interface CalculationOptions {
  defaultEstimatedFeedCostPerKg: number;
  defaultFeedKgPerMilkKg: number;
  digestDqThreshold: number;
  reconciliationStablePct: number;
  reconciliationReviewPct: number;
}

export interface BoundedEstimate {
  estimated: number;
  low: number;
  high: number;
  relativeBandPct: number;
}

export interface MilkValueEstimate extends BoundedEstimate {
  milkKg: number;
  pricePerKg: number;
}

export interface FeedCostEstimate {
  feedKg: number;
  cost: number;
  costPerKg: number;
  source: "invoice" | "modeled";
}

export type ReconciliationStatus = "stable" | "review" | "investigate";

export interface RobotTankReconciliation {
  robotMilkKg: number;
  tankMilkKg: number;
  varianceKg: number;
  variancePct: number;
  status: ReconciliationStatus;
}

export type DqReasonCode =
  | "MISSING_FEED_INVOICE"
  | "ROBOT_TO_TANK_DRIFT"
  | "INCOMPLETE_ROBOT_COVERAGE"
  | "ROBOT_DOWNTIME";

export interface DqReason {
  code: DqReasonCode;
  penalty: number;
  detail: string;
}

export interface DataQualityScore {
  score: number;
  reasons: DqReason[];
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
}

export interface IncomeOverFeedCostEstimate extends BoundedEstimate {
  feedCost: number;
}

export interface DailyMetrics {
  date: ISODate;
  milkValue: MilkValueEstimate;
  feedCost: FeedCostEstimate;
  incomeOverFeedCost: IncomeOverFeedCostEstimate;
  reconciliation: RobotTankReconciliation;
  dataQuality: DataQualityScore;
  varianceDrivers: VarianceDriver[];
}

export interface FarmDigest {
  status: "available" | "suppressed";
  dqScore: number;
  reasonCodes: DqReasonCode[];
  headline: string;
  observations: string[];
}