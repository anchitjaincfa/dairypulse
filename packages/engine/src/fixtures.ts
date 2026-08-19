import type { FarmDayInput, ISODate, RobotId } from './types';

export const syntheticRobotIds: RobotId[] = ['R1', 'R2', 'R3', 'R4'];
export const r3DowntimeDate = '2026-02-18' as ISODate;
export const missingFeedInvoiceDate = '2026-03-16' as ISODate;

export const syntheticScenarios = [
  {
    date: r3DowntimeDate,
    name: 'R3 six-hour downtime',
    expectation:
      'R3 has a six-hour interruption and the digest remains available with a downtime driver.',
  },
  {
    date: missingFeedInvoiceDate,
    name: 'Missing feed invoice',
    expectation:
      'Feed cost is modeled, the evidence score drops below 70, and the digest is suppressed.',
  },
] as const;

const isoDateAt = (dayIndex: number): ISODate => {
  const start = Date.UTC(2026, 0, 1);
  return new Date(start + dayIndex * 86_400_000).toISOString().slice(0, 10) as ISODate;
};

const round = (value: number, places = 1): number => Number(value.toFixed(places));

export function buildSyntheticFarmDays(): FarmDayInput[] {
  return Array.from({ length: 90 }, (_, dayIndex) => {
    const date = isoDateAt(dayIndex);
    const isDowntimeDay = date === r3DowntimeDate;
    const robotMilk = syntheticRobotIds.map((robotId, robotIndex) => {
      const baseline = 790 + robotIndex * 14;
      const seasonalVariation = Math.sin((dayIndex + robotIndex * 2) * 0.31) * 18;
      const weekdayVariation = (((dayIndex + robotIndex) % 5) - 2) * 3;
      const interruptionFactor = isDowntimeDay && robotId === 'R3' ? 0.75 : 1;
      return {
        robotId,
        milkKg: round((baseline + seasonalVariation + weekdayVariation) * interruptionFactor),
        sampleCount: 48,
      };
    });
    const robotMilkKg = robotMilk.reduce((total, record) => total + record.milkKg, 0);
    const tankMilkKg = round(robotMilkKg * (0.996 + Math.sin(dayIndex * 0.41) * 0.0015));
    const expectedFeedKg = round(robotMilkKg * (1.68 + Math.cos(dayIndex * 0.19) * 0.025));
    const hasFeedInvoice = date !== missingFeedInvoiceDate;
    const feedCostPerKg = 0.315 + Math.sin(dayIndex * 0.17) * 0.008;

    return {
      date,
      milkingCowDays: 240,
      robotMilk,
      tankMilk: { milkKg: tankMilkKg, measuredAt: `${date}T23:50:00Z` },
      ...(hasFeedInvoice
        ? {
            feedInvoice: {
              feedKg: expectedFeedKg,
              amount: round(expectedFeedKg * feedCostPerKg),
              invoiceId: `FEED-2026-${String(dayIndex + 1).padStart(3, '0')}`,
              receivedAt: `${date}T18:00:00Z`,
            },
          }
        : {}),
      milkPricePerKg: round(0.79 + Math.cos(dayIndex * 0.1) * 0.012, 3),
      knownRobotIds: syntheticRobotIds,
      expectedFeedKg,
      downtime: isDowntimeDay
        ? [{ robotId: 'R3', startHour: 9, durationHours: 6, reason: 'routine service' }]
        : [],
    };
  });
}

export const syntheticFarmDays = buildSyntheticFarmDays();
