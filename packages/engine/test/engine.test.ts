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
  it("uses an explicit plus/minus eight percent milk value estimate band", () => {
    const estimate = estimateMilkValue(1_000, 0.8);
    expect(estimate).toMatchObject({ estimated: 800, low: 736, high: 864, relativeBandPct: 8 });
  });

  it("reconciles robot milk to tank milk with a status", () => {
    const reconciliation = reconcileRobotToTank(1_010, 1_000);
    expect(reconciliation).toMatchObject({ varianceKg: 10, variancePct: 1, status: "stable" });
  });

  it("provides ninety deterministic days for four robots", () => {
    expect(syntheticFarmDays).toHaveLength(90);
    expect(syntheticFarmDays.every((day) => day.knownRobotIds?.join(",") === syntheticRobotIds.join(","))).toBe(true);
  });

  it("captures the R3 six-hour downtime scenario as a variance driver", () => {
    const input = syntheticFarmDays.find((day) => day.date === r3DowntimeDate);
    expect(input).toBeDefined();
    const metrics = calculateDailyMetrics(input!);
    expect(metrics.dataQuality.score).toBeGreaterThanOrEqual(70);
    expect(metrics.varianceDrivers).toEqual(expect.arrayContaining([
      expect.objectContaining({ kind: "robot_downtime", unit: "kg" }),
    ]));
    expect(composeDigest(metrics).status).toBe("available");
  });

  it("models a missing feed invoice and suppresses the digest under the DQ threshold", () => {
    const input = syntheticFarmDays.find((day) => day.date === missingFeedInvoiceDate);
    expect(input).toBeDefined();
    const metrics = calculateDailyMetrics(input!);
    expect(metrics.feedCost.source).toBe("modeled");
    expect(metrics.dataQuality.score).toBeLessThan(70);
    expect(metrics.dataQuality.reasons.map(({ code }) => code)).toContain("MISSING_FEED_INVOICE");
    const digest = composeDigest(metrics);
    expect(digest.status).toBe("suppressed");
    expect(digest.reasonCodes).toContain("MISSING_FEED_INVOICE");
  });
});