import { describe, expect, it } from 'vitest';
import { SYNTHETIC_DATA_BANNER_TEXT } from '../components/dashboard/app-shell';
import { buildDashboardModel } from '../lib/dashboard-model';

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
