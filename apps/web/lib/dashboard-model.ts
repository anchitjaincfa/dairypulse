import {
  calculateDailyMetrics,
  composeDigest,
  defaultCalculationOptions,
  missingFeedInvoiceDate,
  r3DowntimeDate,
  syntheticFarmDays,
} from '@farm-ops/metrics-engine';
import type {
  CalculationTrace,
  DailyMetrics,
  FarmDayInput,
  ISODate,
  ReconciliationStatus,
  VarianceDriver,
} from '@farm-ops/metrics-engine';

export const FARM_TIME_ZONE = 'America/Los_Angeles';

export type DashboardScenarioId = 'normal' | 'r3-downtime' | 'missing-feed';
export type UnitSystem = 'metric' | 'us';

export const CURRENCY_PER_COW_DAY_UNIT = 'USD / cow-day';

export type ExplainableMetric = {
  id: 'iofc' | 'milk-value' | 'feed-cost';
  label: string;
  value: number | null;
  low: number | null;
  high: number | null;
  unit: string;
  provenance: 'measured' | 'estimated' | 'assumed';
  trace: CalculationTrace;
};

export type DashboardDriver = VarianceDriver & {
  id: string;
  date: string;
};

export type DashboardModel = {
  scenario: DashboardScenarioId;
  scenarioDate: string;
  scenarioName: string;
  metrics: DailyMetrics;
  digest: ReturnType<typeof composeDigest>;
  heroMetrics: ExplainableMetric[];
  trend: { label: string; value: number | null }[];
  drivers: DashboardDriver[];
  missingSources: string[];
  reconciliationStatus: ReconciliationStatus;
  quarantineFixtureCount: number;
};

function datePartsInZone(now: Date, timeZone: string) {
  const pieces = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now);
  const values = Object.fromEntries(
    pieces.filter((piece) => piece.type !== 'literal').map((piece) => [piece.type, piece.value]),
  );
  return {
    year: Number(values.year),
    month: Number(values.month),
    day: Number(values.day),
  };
}

export function farmLocalYesterdayIso(now = new Date(), timeZone = FARM_TIME_ZONE): ISODate {
  const parts = datePartsInZone(now, timeZone);
  const yesterday = new Date(Date.UTC(parts.year, parts.month - 1, parts.day) - 86_400_000);
  return yesterday.toISOString().slice(0, 10) as ISODate;
}

function metricsForDays(days: FarmDayInput[]) {
  const output: DailyMetrics[] = [];
  for (let index = 0; index < days.length; index += 1) {
    const previous = output[index - 1];
    output.push(
      calculateDailyMetrics(days[index]!, {
        trailingFarmDays: days.slice(Math.max(0, index - 7), index),
        previousMetrics: previous ? { feedCost: previous.feedCost } : undefined,
      }),
    );
  }
  return output;
}

const allMetrics = metricsForDays(syntheticFarmDays);

function dayAt(date: string) {
  const index = syntheticFarmDays.findIndex((day) => day.date === date);
  if (index === -1) throw new Error('Synthetic scenario date was not found.');
  return { input: syntheticFarmDays[index]!, index };
}

function selectedInput(
  scenario: DashboardScenarioId,
  normalDate: ISODate,
): { input: FarmDayInput; index: number } {
  if (scenario === 'r3-downtime') return dayAt(r3DowntimeDate);
  if (scenario === 'missing-feed') return dayAt(missingFeedInvoiceDate);
  const index = syntheticFarmDays.length - 1;
  return {
    input: { ...syntheticFarmDays[index]!, date: normalDate },
    index,
  };
}

function driverRobotIdentity(driver: DashboardDriver) {
  if (driver.kind !== 'robot_downtime') return 'not-applicable';
  const robotId = driver.provenance.inputs.robotId;
  if (typeof robotId === 'string' && robotId.length > 0) return robotId;
  return driver.detail.match(/^([A-Za-z0-9_-]+)/)?.[1] ?? 'unknown-robot';
}

function driverSourceIdentity(driver: DashboardDriver) {
  return [...driver.provenance.sourceProvenance].sort().join(',');
}

function driverTraceInputIdentity(driver: DashboardDriver) {
  return Object.entries(driver.provenance.inputs)
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([key, value]) => key + '=' + String(value))
    .join(',');
}

/**
 * Removes only an exact repeated driver observation. The identity retains robot and source
 * provenance, so different same-kind drivers remain independently ranked on the selected day.
 */
export function dedupeTodayDrivers(drivers: DashboardDriver[]) {
  const uniqueDrivers = new Map<string, DashboardDriver>();
  for (const driver of drivers) {
    const identity = [
      driver.date,
      driver.kind,
      driverRobotIdentity(driver),
      driverSourceIdentity(driver),
      driverTraceInputIdentity(driver),
      driver.direction,
      driver.impactBasis,
      driver.estimatedImpact.toFixed(6),
      driver.detail,
    ].join('|');
    if (!uniqueDrivers.has(identity)) uniqueDrivers.set(identity, driver);
  }
  return [...uniqueDrivers.values()];
}

function selectedDrivers(metrics: DailyMetrics): DashboardDriver[] {
  return dedupeTodayDrivers(
    metrics.varianceDrivers.map((driver, driverIndex) => ({
      ...driver,
      id: metrics.date + '-' + driver.kind + '-' + driverIndex,
      date: metrics.date,
    })),
  ).slice(0, 3);
}

function missingSources(metrics: DailyMetrics) {
  return metrics.dataQuality.reasons
    .filter((reason) => reason.code === 'MISSING_FEED_INVOICE')
    .map(() => 'Feed invoice');
}

export function buildDashboardModel(
  scenario: DashboardScenarioId,
  normalDate: ISODate,
): DashboardModel {
  const selected = selectedInput(scenario, normalDate);
  const previous = allMetrics[selected.index - 1];
  const metrics = calculateDailyMetrics(selected.input, {
    trailingFarmDays: syntheticFarmDays.slice(Math.max(0, selected.index - 7), selected.index),
    previousMetrics: previous ? { feedCost: previous.feedCost } : undefined,
  });
  const digest = composeDigest(metrics);
  const quarantineProbe: FarmDayInput = {
    ...selected.input,
    robotMilk: [...selected.input.robotMilk, { ...selected.input.robotMilk[0]! }],
  };
  const quarantineFixtureCount = calculateDailyMetrics(quarantineProbe, {
    trailingFarmDays: syntheticFarmDays.slice(Math.max(0, selected.index - 7), selected.index),
    previousMetrics: previous ? { feedCost: previous.feedCost } : undefined,
  }).dataQuality.quarantinedRobotRecords.length;

  return {
    scenario,
    scenarioDate: metrics.date,
    scenarioName:
      scenario === 'normal'
        ? 'Normal synthetic reporting day'
        : scenario === 'r3-downtime'
          ? 'R3 downtime fixture'
          : 'Missing feed invoice fixture',
    metrics,
    digest,
    heroMetrics: [
      {
        id: 'iofc',
        label: 'Income over feed cost',
        value: metrics.incomeOverFeedCost.estimated,
        low: metrics.incomeOverFeedCost.low,
        high: metrics.incomeOverFeedCost.high,
        unit: CURRENCY_PER_COW_DAY_UNIT,
        provenance: 'estimated',
        trace: metrics.incomeOverFeedCost.provenance,
      },
      {
        id: 'milk-value',
        label: 'Milk value',
        value: metrics.milkValue.estimated,
        low: metrics.milkValue.low,
        high: metrics.milkValue.high,
        unit: 'USD',
        provenance: 'measured',
        trace: metrics.milkValue.provenance,
      },
      {
        id: 'feed-cost',
        label: 'Feed cost',
        value: metrics.feedCost.estimated,
        low: metrics.feedCost.low,
        high: metrics.feedCost.high,
        unit: 'USD',
        provenance: metrics.feedCost.source === 'invoice' ? 'measured' : 'assumed',
        trace: metrics.feedCost.provenance,
      },
    ],
    trend: allMetrics.map((day) => ({
      label: day.date.slice(5),
      value: day.incomeOverFeedCost.estimated,
    })),
    drivers: selectedDrivers(metrics),
    missingSources: missingSources(metrics),
    reconciliationStatus: metrics.reconciliation.status,
    quarantineFixtureCount,
  };
}

export function formatCurrency(value: number | null, digits = 2) {
  if (value === null || !Number.isFinite(value)) return 'Withheld';
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: digits,
    minimumFractionDigits: digits,
  }).format(value);
}

export function publishedCurrency(value: number | null, isSuppressed: boolean) {
  return isSuppressed ? 'Withheld' : formatCurrency(value);
}

export function formatQuantity(value: number | null, units: UnitSystem) {
  if (value === null || !Number.isFinite(value)) return 'Not comparable';
  if (units === 'us') return (value * 2.20462).toFixed(0) + ' lb';
  return value.toFixed(0) + ' kg';
}

export function assumptionRegister() {
  return Object.values(defaultCalculationOptions.assumptions).map((assumption) => ({
    id: assumption.id,
    label: assumption.description,
    value: assumption.value + ' ' + assumption.unit,
    source: 'Synthetic calculation baseline',
    version: assumption.id.split('/').at(-1) || 'v1',
    effectiveDate: 'Synthetic baseline',
    changedBy: 'Scenario fixture',
  }));
}
