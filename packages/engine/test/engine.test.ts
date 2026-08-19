import { describe, expect, it } from 'vitest';
import {
  calculateDailyMetrics,
  composeDigest,
  estimateMilkValue,
  missingFeedInvoiceDate,
  reconcileRobotToTank,
  r3DowntimeDate,
  syntheticFarmDays,
  syntheticRobotIds,
} from '../src';

const byDate = (date: string) => {
  const day = syntheticFarmDays.find((candidate) => candidate.date === date);
  if (!day) throw new Error(`Fixture day ${date} not found`);
  return day;
};

describe('metrics engine', () => {
  it('uses a documented plus/minus eight percent milk value estimate band', () => {
    const estimate = estimateMilkValue(1_000, 0.8, 100);
    expect(estimate).toMatchObject({
      estimated: 800,
      low: 736,
      high: 864,
      relativeBandPct: 8,
      source: 'robot_records',
    });
    expect(estimate.perCowDay).toMatchObject({
      estimated: 8,
      low: 7.36,
      high: 8.64,
      denominatorStatus: 'available',
    });
  });

  it('reconciles a comparable robot and tank pickup', () => {
    const reconciliation = reconcileRobotToTank(1_010, { milkKg: 1_000 });
    expect(reconciliation).toMatchObject({
      varianceKg: 10,
      variancePct: 1,
      status: 'reconciled',
      comparable: true,
    });
  });

  it('provides ninety deterministic days for four robots', () => {
    expect(syntheticFarmDays).toHaveLength(90);
    expect(
      syntheticFarmDays.every(
        (day) => day.knownRobotIds?.join(',') === syntheticRobotIds.join(','),
      ),
    ).toBe(true);
  });

  it('returns IOFC primarily as currency per cow-day', () => {
    const metrics = calculateDailyMetrics(syntheticFarmDays[0]);
    expect(metrics.incomeOverFeedCost).toMatchObject({
      basis: 'currency_per_cow_day',
      denominatorStatus: 'available',
    });
    expect(metrics.incomeOverFeedCost.estimated).toBeCloseTo(
      metrics.incomeOverFeedCost.total.estimated / syntheticFarmDays[0].milkingCowDays!,
    );
  });

  it('uses quarantined robot records as the single production basis for revenue and modeled feed', () => {
    const base = { ...syntheticFarmDays[0], feedInvoice: undefined };
    const shiftedPickup = { ...base, tankMilk: { milkKg: base.tankMilk!.milkKg + 600 } };
    const baselineMetrics = calculateDailyMetrics(base);
    const shiftedMetrics = calculateDailyMetrics(shiftedPickup);
    expect(baselineMetrics.productionBasis).toBe('robot_records');
    expect(shiftedMetrics.milkValue.estimated).toBeCloseTo(baselineMetrics.milkValue.estimated);
    expect(shiftedMetrics.feedCost.estimated).toBeCloseTo(baselineMetrics.feedCost.estimated);
    expect(shiftedMetrics.reconciliation.varianceKg).not.toBe(
      baselineMetrics.reconciliation.varianceKg,
    );
    expect(shiftedMetrics.milkValue.provenance.formula).toContain('productionBasis=robot_records');
  });

  it('propagates asymmetric, feed-dominant uncertainty into IOFC bounds', () => {
    const metrics = calculateDailyMetrics({ ...syntheticFarmDays[0], feedInvoice: undefined });
    const io = metrics.incomeOverFeedCost;
    expect(metrics.feedCost.relativeBandPct).toBeGreaterThan(metrics.milkValue.relativeBandPct);
    expect(metrics.feedCost.high - metrics.feedCost.estimated).toBeGreaterThan(
      metrics.milkValue.estimated - metrics.milkValue.low,
    );
    expect(io.low).toBeCloseTo(
      (metrics.milkValue.low - metrics.feedCost.high) / metrics.milkingCowDays!,
    );
    expect(io.high).toBeCloseTo(
      (metrics.milkValue.high - metrics.feedCost.low) / metrics.milkingCowDays!,
    );
    expect(io.relativeBandPct).not.toBe(8);
  });

  it('does not reconcile or deduct DQ on a no-pickup record', () => {
    const noPickup = { ...syntheticFarmDays[0], tankMilk: undefined };
    const metrics = calculateDailyMetrics(noPickup);
    expect(metrics.reconciliation).toMatchObject({
      status: 'not_comparable',
      comparable: false,
      pickupComparisonState: 'no_pickup',
      varianceKg: null,
      variancePct: null,
    });
    expect(metrics.dataQuality.score).toBe(100);
    expect(composeDigest(metrics).status).toBe('available');
  });

  it('uses R3 trailing seven-day median output for a gross six-hour outage driver', () => {
    const outageIndex = syntheticFarmDays.findIndex((day) => day.date === r3DowntimeDate);
    const input = byDate(r3DowntimeDate);
    const metrics = calculateDailyMetrics(input, {
      trailingFarmDays: syntheticFarmDays.slice(outageIndex - 7, outageIndex),
    });
    const downtime = metrics.varianceDrivers.find(({ kind }) => kind === 'robot_downtime');
    expect(downtime).toMatchObject({
      unit: 'currency',
      impactBasis: 'gross',
      classification: 'ranked_variance',
      direction: 'adverse',
    });
    expect(downtime?.estimatedImpact).toBeGreaterThan(0);
    expect(downtime?.detail).toContain('trailing seven-day median');
    const zeroOutput = {
      ...input,
      robotMilk: input.robotMilk.map((record) =>
        record.robotId === 'R3' ? { ...record, milkKg: 0 } : record,
      ),
      downtime: [{ robotId: 'R3', startHour: 0, durationHours: 24 }],
    };
    const fullDay = calculateDailyMetrics(zeroOutput, {
      trailingFarmDays: syntheticFarmDays.slice(outageIndex - 7, outageIndex),
    });
    expect(
      fullDay.varianceDrivers.find(({ kind }) => kind === 'robot_downtime')?.estimatedImpact,
    ).toBeGreaterThan(0);
    expect(metrics.dataQuality.score).toBe(100);
  });

  it('caps ranked drivers at three and keeps missing-feed uncertainty separate', () => {
    const outageIndex = syntheticFarmDays.findIndex((day) => day.date === r3DowntimeDate);
    const source = byDate(r3DowntimeDate);
    const current = {
      ...source,
      feedInvoice: undefined,
      downtime: [
        { robotId: 'R1', startHour: 1, durationHours: 2 },
        { robotId: 'R2', startHour: 2, durationHours: 2 },
        { robotId: 'R3', startHour: 3, durationHours: 2 },
        { robotId: 'R4', startHour: 4, durationHours: 2 },
      ],
    };
    const previousMetrics = calculateDailyMetrics(syntheticFarmDays[outageIndex - 1]);
    const metrics = calculateDailyMetrics(current, {
      trailingFarmDays: syntheticFarmDays.slice(outageIndex - 7, outageIndex),
      previousMetrics,
    });
    expect(metrics.varianceDrivers.length).toBeLessThanOrEqual(3);
    expect(
      metrics.varianceDrivers.every(({ classification }) => classification === 'ranked_variance'),
    ).toBe(true);
    expect(metrics.uncertaintyDrivers).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          kind: 'missing_feed_invoice',
          classification: 'uncertainty',
          direction: 'neutral',
        }),
      ]),
    );
  });

  it('quarantines duplicate and nonpositive robot records without throwing or double counting', () => {
    const input = syntheticFarmDays[0];
    const duplicateInput = {
      ...input,
      robotMilk: [...input.robotMilk, { ...input.robotMilk[0], milkKg: 9999 }],
    };
    const baselineRobotMilk = input.robotMilk.reduce((total, record) => total + record.milkKg, 0);
    const duplicateMetrics = calculateDailyMetrics(duplicateInput);
    expect(duplicateMetrics.reconciliation.robotMilkKg).toBeCloseTo(baselineRobotMilk);
    expect(duplicateMetrics.dataQuality.reasons.map(({ code }) => code)).toContain(
      'DUPLICATE_ROBOT_RECORD',
    );

    const invalidInput = {
      ...input,
      robotMilk: input.robotMilk.map((record) =>
        record.robotId === 'R2' ? { ...record, milkKg: 0 } : record,
      ),
    };
    expect(() => calculateDailyMetrics(invalidInput)).not.toThrow();
    const invalidMetrics = calculateDailyMetrics(invalidInput);
    expect(invalidMetrics.dataQuality.reasons.map(({ code }) => code)).toContain(
      'QUARANTINED_ROBOT_RECORD',
    );
  });

  it('returns a stated no-denominator state rather than throwing', () => {
    const metrics = calculateDailyMetrics({ ...syntheticFarmDays[0], milkingCowDays: 0 });
    expect(metrics.incomeOverFeedCost).toMatchObject({
      denominatorStatus: 'no_denominator',
      estimated: null,
      low: null,
      high: null,
    });
    expect(metrics.dataQuality.reasons.map(({ code }) => code)).toContain('NO_COW_DENOMINATOR');
    expect(composeDigest(metrics).status).toBe('suppressed');
  });

  it('keeps the DQ threshold boundary explicit', () => {
    const metrics = calculateDailyMetrics(syntheticFarmDays[0]);
    expect(
      composeDigest({ ...metrics, dataQuality: { ...metrics.dataQuality, score: 70 } }).status,
    ).toBe('available');
    expect(
      composeDigest({ ...metrics, dataQuality: { ...metrics.dataQuality, score: 69 } }).status,
    ).toBe('suppressed');
  });

  it('retains raw missing-invoice estimates while explicitly suppressing the digest', () => {
    const metrics = calculateDailyMetrics(byDate(missingFeedInvoiceDate));
    expect(metrics.feedCost).toMatchObject({
      source: 'modeled',
      fallbackPolicy: 'retain_raw_estimate_digest_suppressed',
    });
    expect(metrics.incomeOverFeedCost.estimated).not.toBeNull();
    expect(metrics.dataQuality.reasons.map(({ code }) => code)).toContain('MISSING_FEED_INVOICE');
    expect(composeDigest(metrics).status).toBe('suppressed');
  });
});
