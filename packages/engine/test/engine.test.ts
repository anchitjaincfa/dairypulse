import { describe, expect, it } from "vitest";
import {
  calculateDailyMetrics,
  composeDigest,
  estimateMilkValue,
  missingFeedInvoiceDate,
  reconcileRobotToTank,
  r3DowntimeDate,
  syntheticFarmDays,
  syntheticRobotIds,
} from "../src";

describe("metrics engine", () => {
  it("uses a documented plus/minus eight percent milk value estimate band", () => {
    const estimate = estimateMilkValue(1_000, 0.8, 100, "tank_pickup");
    expect(estimate).toMatchObject({ estimated: 800, low: 736, high: 864, relativeBandPct: 8 });
    expect(estimate.perCowDay).toMatchObject({ estimated: 8, low: 7.36, high: 8.64 });
  });

  it("reconciles a comparable robot and tank pickup", () => {
    const reconciliation = reconcileRobotToTank(1_010, { milkKg: 1_000 });
    expect(reconciliation).toMatchObject({ varianceKg: 10, variancePct: 1, status: "reconciled", comparable: true });
  });

  it("provides ninety deterministic days for four robots", () => {
    expect(syntheticFarmDays).toHaveLength(90);
    expect(syntheticFarmDays.every((day) => day.knownRobotIds?.join(",") === syntheticRobotIds.join(","))).toBe(true);
  });

  it("returns IOFC primarily as currency per cow-day", () => {
    const metrics = calculateDailyMetrics(syntheticFarmDays[0]);
    expect(metrics.incomeOverFeedCost.basis).toBe("currency_per_cow_day");
    expect(metrics.incomeOverFeedCost.estimated).toBeCloseTo(
      metrics.incomeOverFeedCost.total.estimated / syntheticFarmDays[0].milkingCowDays,
    );
  });

  it("propagates milk and feed uncertainty into IOFC bounds", () => {
    const metrics = calculateDailyMetrics(syntheticFarmDays[0]);
    const io = metrics.incomeOverFeedCost;
    expect(io.low).toBeCloseTo((metrics.milkValue.low - metrics.feedCost.high) / metrics.milkingCowDays);
    expect(io.high).toBeCloseTo((metrics.milkValue.high - metrics.feedCost.low) / metrics.milkingCowDays);
    expect(io.relativeBandPct).not.toBe(8);
  });

  it("does not reconcile or deduct DQ on a no-pickup record", () => {
    const noPickup = { ...syntheticFarmDays[0], tankMilk: undefined };
    const metrics = calculateDailyMetrics(noPickup);
    expect(metrics.reconciliation).toMatchObject({ status: "not_comparable", comparable: false, varianceKg: null, variancePct: null });
    expect(metrics.dataQuality.score).toBe(100);
    expect(composeDigest(metrics).status).toBe("available");
  });

  it("captures the R3 six-hour downtime as an operational driver, not a DQ penalty", () => {
    const input = syntheticFarmDays.find((day) => day.date === r3DowntimeDate);
    expect(input).toBeDefined();
    const metrics = calculateDailyMetrics(input!);
    expect(metrics.dataQuality.score).toBe(100);
    expect(metrics.varianceDrivers).toEqual(expect.arrayContaining([
      expect.objectContaining({ kind: "robot_downtime", unit: "kg" }),
    ]));
    expect(composeDigest(metrics).status).toBe("available");
  });

  it("quarantines duplicate robot records without double counting milk", () => {
    const input = syntheticFarmDays[0];
    const duplicateInput = { ...input, robotMilk: [...input.robotMilk, { ...input.robotMilk[0], milkKg: 9999 }] };
    const baselineRobotMilk = input.robotMilk.reduce((total, record) => total + record.milkKg, 0);
    const metrics = calculateDailyMetrics(duplicateInput);
    expect(metrics.reconciliation.robotMilkKg).toBeCloseTo(baselineRobotMilk);
    expect(metrics.dataQuality.quarantinedRobotIds).toContain("R1");
    expect(metrics.dataQuality.reasons.map(({ code }) => code)).toContain("DUPLICATE_ROBOT_RECORD");
  });

  it("keeps the DQ threshold boundary explicit", () => {
    const metrics = calculateDailyMetrics(syntheticFarmDays[0]);
    expect(composeDigest({ ...metrics, dataQuality: { ...metrics.dataQuality, score: 70 } }).status).toBe("available");
    expect(composeDigest({ ...metrics, dataQuality: { ...metrics.dataQuality, score: 69 } }).status).toBe("suppressed");
  });

  it("models a missing feed invoice and suppresses the digest below threshold", () => {
    const input = syntheticFarmDays.find((day) => day.date === missingFeedInvoiceDate);
    expect(input).toBeDefined();
    const metrics = calculateDailyMetrics(input!);
    expect(metrics.feedCost.source).toBe("modeled");
    expect(metrics.dataQuality.score).toBeLessThan(70);
    expect(metrics.dataQuality.reasons.map(({ code }) => code)).toContain("MISSING_FEED_INVOICE");
    expect(metrics.incomeOverFeedCost.provenance.assumptionIds.length).toBeGreaterThan(0);
    const digest = composeDigest(metrics);
    expect(digest.status).toBe("suppressed");
    expect(digest.reasonCodes).toContain("MISSING_FEED_INVOICE");
  });
});