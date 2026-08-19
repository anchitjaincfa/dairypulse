import { describe, expect, it } from 'vitest';
import { SYNTHETIC_DATA_BANNER_TEXT } from '../components/dashboard/app-shell';
import {
  CURRENCY_PER_COW_DAY_UNIT,
  buildDashboardModel,
  dedupeTodayDrivers,
  formatQuantity,
  publishedCurrency,
} from '../lib/dashboard-model';

describe('dashboard route contract', () => {
  it('uses the permanent synthetic disclosure', () => {
    expect(SYNTHETIC_DATA_BANNER_TEXT).toBe(
      'Synthetic data ' + String.fromCharCode(8212) + ' not from a real farm.',
    );
  });

  it('suppresses the missing-feed digest without publishing currency', () => {
    const model = buildDashboardModel('missing-feed', '2026-08-18');
    expect(model.digest.status).toBe('suppressed');
    expect(model.missingSources).toContain('Feed invoice');
    expect(model.digest.dqScore).toBeLessThan(model.digest.dqThreshold);
    expect(publishedCurrency(42.5, model.digest.status === 'suppressed')).toBe('Withheld');
    for (const driver of model.drivers) {
      expect(publishedCurrency(driver.estimatedImpact, model.digest.status === 'suppressed')).toBe(
        'Withheld',
      );
    }
  });

  it('keeps ranked drivers on the selected reporting day only', () => {
    const model = buildDashboardModel('r3-downtime', '2026-08-18');
    expect(model.drivers.length).toBeGreaterThan(0);
    expect(model.drivers.every((driver) => driver.date === model.scenarioDate)).toBe(true);
  });

  it('deduplicates only exact driver observations while keeping different robot sources', () => {
    const model = buildDashboardModel('r3-downtime', '2026-08-18');
    const downtime = model.drivers.find((driver) => driver.kind === 'robot_downtime');
    expect(downtime).toBeDefined();
    if (!downtime) return;

    const exactDuplicate = { ...downtime, id: 'exact-duplicate' };
    const distinctRobot = {
      ...downtime,
      id: 'r4-observation',
      detail: downtime.detail.replace('R3', 'R4'),
      provenance: {
        ...downtime.provenance,
        inputs: { ...downtime.provenance.inputs, robotId: 'R4' },
      },
    };

    const drivers = dedupeTodayDrivers([downtime, exactDuplicate, distinctRobot]);
    expect(drivers).toHaveLength(2);
    expect(drivers.map((driver) => driver.id)).toEqual([downtime.id, distinctRobot.id]);
  });

  it('switches displayed quantities without changing the currency-per-cow-day label', () => {
    const model = buildDashboardModel('normal', '2026-08-18');
    const iofc = model.heroMetrics.find((metric) => metric.id === 'iofc');
    expect(formatQuantity(100, 'metric')).toBe('100 kg');
    expect(formatQuantity(100, 'us')).toBe('220 lb');
    expect(iofc?.unit).toBe(CURRENCY_PER_COW_DAY_UNIT);
  });

  it('supplies trace-backed explainer data for every hero metric', () => {
    const model = buildDashboardModel('normal', '2026-08-18');
    expect(model.heroMetrics).toHaveLength(3);
    for (const metric of model.heroMetrics) {
      expect(metric.trace.formula).toBeTruthy();
      expect(metric.trace.sourceProvenance.length).toBeGreaterThan(0);
      expect(metric.trace.assumptionIds.length).toBeGreaterThan(0);
    }
  });
});
