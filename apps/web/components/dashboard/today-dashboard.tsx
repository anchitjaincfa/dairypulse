'use client';

import { useMemo, useState } from 'react';
import type { ISODate } from '@farm-ops/metrics-engine';
import {
  AppShell,
  AssumptionsDrawer,
  Button,
  ChartPanel,
  CsvImportPanel,
  DataQualityBanner,
  DigestPreview,
  Drawer,
  LineChart,
  MetricCard,
  Notice,
  RobotTankReconciliationTable,
  ScenarioPicker,
  StatusBadge,
  Topbar,
} from '../index';
import type { Assumption, Scenario } from '../index';
import {
  assumptionRegister,
  buildDashboardModel,
  FARM_TIME_ZONE,
  formatCurrency,
  formatQuantity,
  publishedCurrency,
} from '../../lib/dashboard-model';
import type { DashboardScenarioId, ExplainableMetric, UnitSystem } from '../../lib/dashboard-model';

const scenarios: Scenario[] = [
  {
    id: 'normal',
    name: 'Normal reporting day',
    description: 'Farm-local yesterday with the synthetic fixture baseline.',
    status: 'Default',
    tone: 'neutral',
  },
  {
    id: 'r3-downtime',
    name: 'R3 downtime',
    description: 'A six-hour R3 interruption fixture.',
    status: 'Scenario',
    tone: 'attention',
  },
  {
    id: 'missing-feed',
    name: 'Missing feed invoice',
    description: 'A suppression fixture with no published currency output.',
    status: 'Suppressed digest',
    tone: 'negative',
  },
];

function statusTone(status: string) {
  if (status === 'reconciled') return 'positive' as const;
  if (status === 'review') return 'attention' as const;
  if (status === 'investigate') return 'negative' as const;
  return 'neutral' as const;
}

function displayQuantity(value: number | null, unitSystem: UnitSystem) {
  if (value === null || !Number.isFinite(value)) {
    return { value: 'n/a', unit: unitSystem === 'us' ? 'lb' : 'kg' };
  }
  if (unitSystem === 'us') return { value: (value * 2.20462).toFixed(0), unit: 'lb' };
  return { value: value.toFixed(0), unit: 'kg' };
}

function explanationTitle(metric: ExplainableMetric) {
  return metric.label + ' calculation';
}

export function TodayDashboard({ initialFarmDate }: { initialFarmDate: ISODate }) {
  const [scenario, setScenario] = useState<DashboardScenarioId>('normal');
  const [unitSystem, setUnitSystem] = useState<UnitSystem>('metric');
  const [assumptionsOpen, setAssumptionsOpen] = useState(false);
  const [explaining, setExplaining] = useState<ExplainableMetric | null>(null);
  const model = useMemo(
    () => buildDashboardModel(scenario, initialFarmDate),
    [initialFarmDate, scenario],
  );
  const suppressed = model.digest.status === 'suppressed';
  const reconciliation = model.metrics.reconciliation;
  const robot = displayQuantity(reconciliation.robotMilkKg, unitSystem);
  const tank = displayQuantity(reconciliation.tankMilkKg, unitSystem);
  const variance = displayQuantity(reconciliation.varianceKg, unitSystem);
  const assumptions: Assumption[] = assumptionRegister();

  const metricDisplay = (metric: ExplainableMetric) => {
    if (suppressed) return { value: 'Withheld', unit: 'currency withheld' };
    return { value: formatCurrency(metric.value), unit: metric.unit };
  };

  return (
    <AppShell
      navigation={[
        { label: 'Today', href: '#today', icon: 'calendar', current: true },
        { label: 'Trend', href: '#trend', icon: 'sliders' },
        { label: 'Reconciliation', href: '#reconciliation', icon: 'map' },
        { label: 'Schema demo', href: '#schema-demo', icon: 'file' },
      ]}
      footer={
        <button
          type="button"
          className="min-h-11 w-full rounded-lg px-3 text-left text-sm font-semibold text-slate-700 hover:bg-slate-100 focus-visible:ring-2 focus-visible:ring-slate-950"
          onClick={() => setAssumptionsOpen(true)}
        >
          Assumptions register
        </button>
      }
    >
      <Topbar
        title="Today"
        description="Synthetic operations scenario view using a farm-local reporting day."
        asOf={{
          farmLocal:
            scenario === 'normal'
              ? 'Farm-local yesterday (' + model.scenarioDate + ')'
              : 'Scenario reporting date (' + model.scenarioDate + ')',
        }}
        actions={
          <>
            <div className="w-full min-w-60 sm:w-72">
              <ScenarioPicker
                scenarios={scenarios}
                value={scenario}
                onChange={(value) => setScenario(value as DashboardScenarioId)}
              />
            </div>
            <Button
              variant="secondary"
              aria-pressed={unitSystem === 'us'}
              onClick={() => setUnitSystem(unitSystem === 'metric' ? 'us' : 'metric')}
            >
              Units: {unitSystem === 'metric' ? 'kg' : 'lb'}
            </Button>
          </>
        }
      />

      <div id="today" className="mx-auto max-w-screen-2xl space-y-6 p-4 sm:p-6">
        <Notice
          tone={
            suppressed
              ? 'negative'
              : model.metrics.dataQuality.reasons.length
                ? 'attention'
                : 'positive'
          }
          title={'Data quality: ' + model.metrics.dataQuality.score + ' / 100'}
        >
          {suppressed
            ? 'Digest output is suppressed. Missing source: Feed invoice. Currency values are not published for this scenario.'
            : 'Production uses measured robot records; tank pickup remains a separate reconciliation check.'}
        </Notice>

        <section aria-labelledby="hero-metrics-title">
          <div className="mb-3 flex flex-wrap items-baseline justify-between gap-3">
            <div>
              <h2 id="hero-metrics-title" className="text-lg font-semibold text-slate-950">
                Farm-local yesterday
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                Primary result is Income over feed cost (IOFC), expressed per cow-day.
              </p>
            </div>
            <StatusBadge tone={suppressed ? 'negative' : 'neutral'}>
              {suppressed ? 'Digest withheld' : 'Synthetic reporting basis'}
            </StatusBadge>
          </div>
          <div className="grid gap-4 lg:grid-cols-3">
            {model.heroMetrics.map((metric) => {
              const display = metricDisplay(metric);
              return (
                <MetricCard
                  key={metric.id}
                  label={metric.label}
                  value={display}
                  provenance={metric.provenance}
                  band={
                    suppressed || metric.low === null || metric.high === null
                      ? undefined
                      : {
                          kind: 'range',
                          low: formatCurrency(metric.low),
                          high: formatCurrency(metric.high),
                        }
                  }
                  asOf={model.scenarioDate + ' | ' + FARM_TIME_ZONE}
                  note={
                    suppressed
                      ? 'This result remains traceable, but its currency output is withheld with the digest.'
                      : metric.id === 'iofc'
                        ? 'Range propagates milk-value and feed-cost bounds.'
                        : 'Synthetic fixture source and assumption identifiers are available in Explain.'
                  }
                  explain={{ onExplain: () => setExplaining(metric) }}
                />
              );
            })}
          </div>
        </section>

        <section aria-labelledby="four-box-title">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 id="four-box-title" className="text-lg font-semibold text-slate-950">
                Four-box operational view
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                Production basis, feed evidence, tank comparison, and data-quality state.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setAssumptionsOpen(true)}
              className="min-h-11 rounded-lg px-3 text-sm font-semibold text-slate-700 hover:bg-slate-100 focus-visible:ring-2 focus-visible:ring-slate-950"
            >
              View assumptions
            </button>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <article className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
              <p className="text-sm font-medium text-slate-700">Robot production</p>
              <p className="mt-1 text-2xl font-semibold text-slate-950">
                {formatQuantity(reconciliation.robotMilkKg, unitSystem)}
              </p>
              <p className="mt-2 text-xs text-slate-600">Measured robot-record basis.</p>
            </article>
            <article className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
              <p className="text-sm font-medium text-slate-700">Feed evidence</p>
              <p className="mt-1 text-2xl font-semibold text-slate-950">
                {model.metrics.feedCost.source === 'invoice'
                  ? 'Invoice present'
                  : 'Invoice missing'}
              </p>
              <p className="mt-2 text-xs text-slate-600">
                {model.metrics.feedCost.source === 'invoice'
                  ? 'Measured invoice provenance.'
                  : 'Modeled feed cost; digest is withheld.'}
              </p>
            </article>
            <article className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
              <p className="text-sm font-medium text-slate-700">Tank comparison</p>
              <p className="mt-1 text-2xl font-semibold text-slate-950">
                {reconciliation.comparable
                  ? (reconciliation.variancePct ?? 0).toFixed(1) + '%'
                  : 'Not comparable'}
              </p>
              <p className="mt-2 text-xs text-slate-600">
                Tank values never replace robot production.
              </p>
            </article>
            <article className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
              <p className="text-sm font-medium text-slate-700">Data-quality state</p>
              <p className="mt-1 text-2xl font-semibold text-slate-950">
                {model.metrics.dataQuality.score} / 100
              </p>
              <p className="mt-2 text-xs text-slate-600">
                {model.metrics.dataQuality.reasons.length
                  ? model.metrics.dataQuality.reasons.length + ' stated condition(s).'
                  : 'No stated fixture conditions.'}
              </p>
            </article>
          </div>
        </section>

        {suppressed ? (
          <DataQualityBanner state="digestSuppressed">
            Missing feed invoice is named as the source gap. The digest has no currency output.
          </DataQualityBanner>
        ) : null}

        <DigestPreview
          title="Operations digest"
          period={model.scenarioName + ' | ' + model.scenarioDate}
          {...(suppressed
            ? {
                state: 'suppressed' as const,
                dataQualityScore: model.digest.dqScore,
                threshold: model.digest.dqThreshold,
                missingSources: model.missingSources.length
                  ? model.missingSources
                  : ['Feed invoice'],
                currencyOutput: 0 as const,
              }
            : {
                state: 'available' as const,
                items: [
                  {
                    id: 'headline',
                    title: 'Digest status',
                    detail: model.digest.headline,
                    status: 'Available',
                    tone: 'positive' as const,
                    meta: model.digest.observations[0],
                  },
                  {
                    id: 'reconciliation',
                    title: 'Robot-to-tank comparison',
                    detail: model.digest.observations[2] || 'Comparison unavailable.',
                    status: model.reconciliationStatus,
                    tone: statusTone(model.reconciliationStatus),
                    meta: 'Production basis remains robot records.',
                  },
                ],
              })}
        />

        <section aria-labelledby="drivers-title">
          <div className="mb-3">
            <h2 id="drivers-title" className="text-lg font-semibold text-slate-950">
              Ranked currency drivers
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Selected-day engine-traced ranked variance; this view does not backfill historical
              drivers.
            </p>
          </div>
          {model.drivers.length ? (
            <div className="grid gap-4 lg:grid-cols-3">
              {model.drivers.map((driver, index) => (
                <article
                  key={driver.id}
                  className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
                >
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-sm font-semibold text-slate-950">
                      #{index + 1} {driver.kind.replaceAll('_', ' ')}
                    </p>
                    <StatusBadge tone={driver.direction === 'adverse' ? 'attention' : 'positive'}>
                      {driver.direction}
                    </StatusBadge>
                  </div>
                  <p className="mt-3 text-2xl font-semibold text-slate-950">
                    {publishedCurrency(driver.estimatedImpact, suppressed)}
                  </p>
                  <p className="mt-2 text-sm leading-5 text-slate-600">{driver.detail}</p>
                  {driver.impactBasis === 'gross' ? (
                    <p className="mt-3 rounded-lg border border-amber-300 bg-amber-50 p-2 text-xs leading-4 text-amber-950">
                      Gross outage figure: sibling-box recovery is not offset.
                    </p>
                  ) : null}
                  <p className="mt-3 text-xs text-slate-500">Reporting date: {driver.date}</p>
                </article>
              ))}
            </div>
          ) : (
            <Notice tone="neutral" title="No material drivers">
              Margin within normal range for this selected reporting day.
            </Notice>
          )}
        </section>

        <section id="trend" aria-labelledby="trend-title">
          <ChartPanel
            title="90-day IOFC trend"
            description="Synthetic fixture series; values are per cow-day and retain their uncertainty in each daily trace."
          >
            <LineChart points={model.trend} label="90-day Income over feed cost trend" />
          </ChartPanel>
        </section>

        <section id="reconciliation" aria-labelledby="reconciliation-title">
          <div className="mb-3">
            <h2 id="reconciliation-title" className="text-lg font-semibold text-slate-950">
              Measured reconciliation
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Robot records and tank pickup are displayed side by side; the calculation keeps them
              distinct.
            </p>
          </div>
          <RobotTankReconciliationTable
            rows={[
              {
                id: model.scenarioDate,
                measure: 'Milk collection',
                robot,
                tank,
                adjustments: { value: '0', unit: robot.unit },
                variance,
                varianceLabel: model.reconciliationStatus,
                tone: statusTone(model.reconciliationStatus),
                source: 'Synthetic robot and tank fixture records',
              },
            ]}
          />
        </section>

        <section id="schema-demo" aria-labelledby="schema-title">
          <div className="mb-3">
            <h2 id="schema-title" className="text-lg font-semibold text-slate-950">
              CSV schema demonstration
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              The flow validates a fixed mapping and fixture quarantine state without reading the
              selected file.
            </p>
          </div>
          <CsvImportPanel fixtureQuarantinedRows={model.quarantineFixtureCount} />
        </section>
      </div>

      <AssumptionsDrawer
        open={assumptionsOpen}
        onClose={() => setAssumptionsOpen(false)}
        assumptions={assumptions}
      />

      <Drawer
        open={Boolean(explaining)}
        onClose={() => setExplaining(null)}
        title={explaining ? explanationTitle(explaining) : 'Metric calculation'}
        description="Formula, declared inputs, source provenance, and versioned assumptions used by the metrics engine."
      >
        {explaining ? (
          <div className="space-y-5">
            <section>
              <h3 className="text-sm font-semibold text-slate-950">Formula</h3>
              <code className="mt-2 block overflow-x-auto rounded-lg bg-slate-950 p-3 text-xs leading-5 text-white">
                {explaining.trace.formula}
              </code>
            </section>
            <section>
              <h3 className="text-sm font-semibold text-slate-950">Declared inputs</h3>
              {suppressed ? (
                <p className="mt-2 text-sm text-slate-600">
                  Input values are withheld with the suppressed digest; formula and identifiers
                  remain visible.
                </p>
              ) : (
                <dl className="mt-2 divide-y divide-slate-200 rounded-lg border border-slate-200">
                  {Object.entries(explaining.trace.inputs).map(([name, value]) => (
                    <div
                      key={name}
                      className="grid grid-cols-[minmax(0,1fr)_auto] gap-3 p-3 text-sm"
                    >
                      <dt className="font-medium text-slate-700">{name}</dt>
                      <dd className="max-w-48 break-words text-right tabular-nums text-slate-950">
                        {String(value)}
                      </dd>
                    </div>
                  ))}
                </dl>
              )}
            </section>
            <section>
              <h3 className="text-sm font-semibold text-slate-950">Source provenance</h3>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-700">
                {explaining.trace.sourceProvenance.map((source) => (
                  <li key={source}>{source}</li>
                ))}
              </ul>
            </section>
            <section>
              <h3 className="text-sm font-semibold text-slate-950">Assumption IDs</h3>
              <ul className="mt-2 space-y-1">
                {explaining.trace.assumptionIds.map((id) => (
                  <li
                    key={id}
                    className="rounded bg-slate-100 px-2 py-1 font-mono text-xs text-slate-700"
                  >
                    {id}
                  </li>
                ))}
              </ul>
            </section>
          </div>
        ) : null}
      </Drawer>
    </AppShell>
  );
}
