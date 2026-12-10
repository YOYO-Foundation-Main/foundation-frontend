"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { Activity, ArrowUpRight, ChartNoAxesCombined, Clock3, RefreshCw, Wallet } from "lucide-react";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { getOrganisationQueue, getOrganisationReport } from "../api/organisation.api";
import { reportingPeriods } from "../types/organisation.types";
import type { OrganisationReport, PerformanceMeasures, QueuePage, ReportingPeriod, WindowRange } from "../types/organisation.types";

const currency = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2 });
const integer = new Intl.NumberFormat("en-IN");
const compact = new Intl.NumberFormat("en-IN", { notation: "compact", maximumFractionDigits: 1 });
const dateTime = new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short" });
const dayLabel = new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short" });
const hourLabel = new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", hour: "numeric" });
const money = (value: number | null) => value === null ? "Unavailable" : currency.format(value);
const count = (value: number | null) => value === null ? "Unavailable" : integer.format(value);
const pct = (value: number | null) => value === null ? "Unavailable" : `${value}%`;
const when = (value: string) => dateTime.format(new Date(value));
const range = (window: WindowRange) => `${when(window.from)} to ${when(window.toExclusive)}`;

const buttonClass = "inline-flex min-h-10 items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600 disabled:cursor-not-allowed disabled:opacity-50";
const outlineButton = `${buttonClass} border border-gray-300 bg-white text-gray-800 hover:bg-gray-50`;
const redLink = "inline-flex items-center gap-1 rounded text-sm font-semibold text-red-700 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600";

type Loaded<T> = { key: string; data: T } | { key: string; error: string };
type MeasureKey = keyof PerformanceMeasures;
type Metric = { key: MeasureKey; label: string; format?: (value: number | null) => string };
const executive: Metric[] = [
  { key: "gross", label: "Gross payments", format: money },
  { key: "successful", label: "Successful payments" },
  { key: "engagedAccounts", label: "Accounts with recorded activity" },
  { key: "campaignsSubmitted", label: "Campaigns submitted" },
];
const finance: Metric[] = [
  { key: "contributions", label: "Campaign contributions", format: money },
  { key: "tips", label: "Platform tips", format: money },
  { key: "failed", label: "Failed payment attempts" },
  { key: "pending", label: "Pending checkout records" },
  { key: "failedRate", label: "Failure share of resolved attempts", format: pct },
];
const activity: Metric[] = [
  { key: "newAccounts", label: "New public account records" },
  { key: "linkedDonors", label: "Linked donors" },
  { key: "repeatDonorRate", label: "Linked donors who gave twice or more", format: pct },
  { key: "ngoApplications", label: "NGO application records" },
  { key: "volunteerApplications", label: "Volunteer applications" },
  { key: "eventRegistrations", label: "Event registrations excluding cancellations" },
];
const sections = [
  { id: "management-actions", label: "Management actions" },
  { id: "finance", label: "Financial performance" },
  { id: "users", label: "Donors and activity" },
  { id: "backlog", label: "Queues and throughput" },
];

function Panel({ id, title, hint, children }: { id: string; title: string; hint?: string; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} tabIndex={-1} className="min-w-0 scroll-mt-4 rounded-2xl border border-gray-200 bg-white p-4 sm:p-6">
      <h2 id={`${id}-title`} className="text-xl font-bold tracking-tight text-gray-950">{title}</h2>
      {hint && <p className="mt-1 max-w-3xl text-sm leading-relaxed text-gray-600">{hint}</p>}
      <div className="mt-4 space-y-4">{children}</div>
    </section>
  );
}

function Compare({ metrics, report }: { metrics: Metric[]; report: OrganisationReport }) {
  return (
    <dl className="grid grid-cols-1 gap-px overflow-hidden rounded-xl border border-gray-200 bg-gray-200 sm:grid-cols-2 xl:grid-cols-3">
      {metrics.map(({ key, label, format = count }) => (
        <div key={key} className="min-w-0 bg-gray-50 p-3.5 sm:p-4">
          <dt className="text-sm font-semibold text-gray-700">{label}</dt>
          <dd className="mt-1 text-lg font-bold tabular-nums text-gray-950 [overflow-wrap:anywhere]">{format(report.current[key])}</dd>
          <dd className="mt-1 text-xs text-gray-600">Previous {format(report.previous[key])}</dd>
        </div>
      ))}
    </dl>
  );
}

function Trend({ report }: { report: OrganisationReport }) {
  const dates = report.period === "day" ? hourLabel : dayLabel;
  if (report.trend.length === 0) return <p className="text-sm text-gray-600">No elapsed time in this comparison yet.</p>;

  return (
    <div className="min-w-0 rounded-xl border border-gray-200 p-3 sm:p-4">
      <h3 className="font-semibold text-gray-950">Gross payment trend</h3>
      <p className="mt-1 text-xs text-gray-600">Current window, grouped by checkout creation. Gaps indicate missing recorded gross amounts.</p>
      <div className="mt-3 h-48 min-w-0 sm:h-60">
        <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={160} initialDimension={{ width: 200, height: 192 }}>
          <AreaChart data={report.trend} margin={{ top: 8, right: 12, bottom: 0, left: 0 }}>
            <CartesianGrid vertical={false} stroke="#e5e7eb" />
            <XAxis dataKey="startsAt" tickFormatter={(value: string) => dates.format(new Date(value))} tick={{ fontSize: 11 }} minTickGap={28} tickLine={false} />
            <YAxis width={49} tickFormatter={(value: number) => compact.format(value)} tick={{ fontSize: 11 }} tickLine={false} />
            <Tooltip labelFormatter={(value) => when(String(value))} formatter={(value) => [money(typeof value === "number" ? value : null), "Gross payments"]} />
            <Area dataKey="gross" type="monotone" stroke="#b91c1c" strokeWidth={2} fill="#fee2e2" isAnimationActive={false} connectNulls={false} />
          </AreaChart>
        </ResponsiveContainer>
      </div>
      <details className="mt-2 text-sm">
        <summary className={redLink}>Show trend values</summary>
        <dl className="mt-2 max-h-56 divide-y divide-gray-100 overflow-y-auto">
          {report.trend.map((point) => (
            <div key={point.startsAt} className="flex flex-wrap justify-between gap-2 px-1 py-2">
              <dt>{when(point.startsAt)}</dt><dd className="font-semibold">{money(point.gross)}</dd>
            </div>
          ))}
        </dl>
      </details>
    </div>
  );
}

function QueueRecords({ queue, close }: { queue: string; close: () => void }) {
  const heading = useRef<HTMLHeadingElement>(null);
  const [page, setPage] = useState(1);
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<Loaded<QueuePage>>();
  const key = `${queue}:${page}:${attempt}`;
  const response = result?.key === key ? result : undefined;

  useEffect(() => heading.current?.focus(), []);

  useEffect(() => {
    const request = new AbortController();
    getOrganisationQueue(queue, page, request.signal).then(
      (data) => { if (!request.signal.aborted) setResult({ key, data }); },
      (error: unknown) => {
        if (!request.signal.aborted) setResult({ key, error: error instanceof Error ? error.message : "Unable to load the queue." });
      },
    );
    return () => request.abort();
  }, [queue, page, key]);

  const data = response && "data" in response ? response.data : null;
  return (
    <div id="queue-records" className="rounded-xl border border-gray-200 bg-gray-50 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 ref={heading} tabIndex={-1} className="font-semibold text-gray-950">{data?.label ?? "Queue records"}</h3>
        <button type="button" onClick={close} className={outlineButton}>Close records</button>
      </div>
      {!response && <p role="status" className="mt-3 text-sm text-gray-600">Loading queue records…</p>}
      {response && "error" in response && (
        <div className="mt-3 space-y-2" role="alert">
          <p className="text-sm text-red-800">{response.error}</p>
          <button type="button" className={outlineButton} onClick={() => setAttempt((n) => n + 1)}>Retry queue</button>
        </div>
      )}
      {data && (
        <>
          {data.records.length ? (
            <ul className="mt-3 divide-y divide-gray-200 border-t border-gray-200">
              {data.records.map((record) => (
                <li key={record.id} className="grid gap-1 py-2 text-sm text-gray-700 sm:grid-cols-[minmax(0,1fr)_auto_auto] sm:gap-4">
                  <span className="font-semibold [overflow-wrap:anywhere]">Record {record.id}</span>
                  <span>{when(record.createdAt)}</span>
                  <span>{count(record.ageDays)} days old</span>
                </li>
              ))}
            </ul>
          ) : <p className="mt-3 text-sm text-gray-600">No open records on this page.</p>}
          {data.truncated && <p className="mt-2 text-sm text-gray-600">Showing the first 1,000 open records, oldest first.</p>}
          <div className="mt-3 flex flex-wrap items-center gap-2" aria-label="Queue pagination">
            <button type="button" className={outlineButton} disabled={page === 1} onClick={() => setPage((n) => n - 1)}>Previous</button>
            <span role="status" className="px-1 text-sm text-gray-700">Page {page}</span>
            <button type="button" className={outlineButton} disabled={!data.hasNext} onClick={() => setPage((n) => n + 1)}>Next</button>
          </div>
        </>
      )}
    </div>
  );
}

function OperationalView({ report }: { report: OrganisationReport }) {
  const opener = useRef<HTMLButtonElement>(null);
  const [selected, setSelected] = useState<string | null>(null);

  function closeQueue() {
    setSelected(null);
    opener.current?.focus();
  }

  return (
    <Panel id="backlog" title="Operational queues and processing"
      hint="Queues are current snapshots. The age columns measure elapsed days since record creation. Historical processing figures use recorded decision timestamps.">
      <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {report.queues.map((queue) => (
          <li key={queue.key} className="flex min-w-0 flex-col gap-3 rounded-xl border border-gray-200 p-3.5">
            <div>
              <p className="text-sm font-medium text-gray-700">{queue.label}</p>
              <p className="mt-1 text-xl font-bold tabular-nums text-gray-950">{count(queue.total)} <span className="text-sm font-medium text-gray-600">open</span></p>
            </div>
            <dl className="grid grid-cols-3 gap-1 text-xs text-gray-600">
              {[["0–6 days", queue.under7], ["7–29 days", queue.from7to29], ["30+ days", queue.over30]].map(([label, value]) => (
                <div key={label}><dt>{label}</dt><dd className="mt-1 font-semibold text-gray-950">{value}</dd></div>
              ))}
            </dl>
            {queue.oldestAt && <p className="text-xs text-gray-600">Oldest {dayLabel.format(new Date(queue.oldestAt))}</p>}
            <button type="button" className={`${outlineButton} mt-auto w-full`} aria-pressed={selected === queue.key}
              aria-controls={selected === queue.key ? "queue-records" : undefined}
              disabled={queue.total === 0} onClick={(event) => {
                opener.current = event.currentTarget;
                setSelected(queue.key);
              }}>
              View records<span className="sr-only"> for {queue.label}</span>
            </button>
          </li>
        ))}
      </ul>
      {selected && <QueueRecords key={selected} queue={selected} close={closeQueue} />}
      <div className="rounded-xl border border-gray-200 p-3.5">
        <h3 className="font-semibold text-gray-950">Completed work and median time</h3>
        <p className="mt-1 text-xs text-gray-600">Only outcomes with a valid completion timestamp are counted. Time runs from record creation to the recorded outcome.</p>
        <dl className="mt-3 grid gap-3 sm:grid-cols-2">
          {report.completions.map((item) => (
            <div key={item.key} className="rounded-lg bg-gray-50 p-3">
              <dt className="text-sm font-semibold text-gray-800">{item.label}</dt>
              <dd className="mt-1 text-sm text-gray-700">Current {count(item.current.completed)} completed · {item.current.medianHours === null ? "No duration available" : `${item.current.medianHours} h median`}</dd>
              <dd className="mt-1 text-sm text-gray-600">Previous {count(item.previous.completed)} completed · {item.previous.medianHours === null ? "No duration available" : `${item.previous.medianHours} h median`}</dd>
            </div>
          ))}
        </dl>
      </div>
      <Link href="/admin/super/platforminsight" className={redLink}>Open Platform Intelligence <ArrowUpRight size={15} aria-hidden="true" /></Link>
    </Panel>
  );
}

export default function OrganisationIntelligence() {
  const [period, setPeriod] = useState<ReportingPeriod>("month");
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<Loaded<OrganisationReport>>();
  const key = `${period}:${attempt}`;
  const response = result?.key === key ? result : undefined;
  const report = response && "data" in response ? response.data : null;

  useEffect(() => {
    const request = new AbortController();
    getOrganisationReport(period, request.signal).then(
      (data) => { if (!request.signal.aborted) setResult({ key, data }); },
      (error: unknown) => {
        if (!request.signal.aborted) setResult({ key, error: error instanceof Error ? error.message : "Unable to load the report." });
      },
    );
    return () => request.abort();
  }, [period, key]);

  return (
    <div className="mx-auto w-full min-w-0 max-w-[100rem] space-y-5 pb-8">
      <header className="grid items-end gap-4 rounded-2xl border border-gray-950 bg-gray-950 bg-[radial-gradient(ellipse_at_top_right,_#48131d,_transparent_70%)] p-4 text-white sm:p-6 xl:grid-cols-[minmax(0,1fr)_auto]">
        <div className="min-w-0">
          <div className="flex items-start gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-red-500/20 text-red-200" aria-hidden="true"><ChartNoAxesCombined size={20} /></span>
            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Organisation Intelligence</h1>
          </div>
          <p className="mt-2 text-sm leading-relaxed text-gray-300">Compare fundraising, donor behaviour, and the work awaiting a decision.</p>
        </div>
        <div className="flex flex-wrap items-end gap-2">
          <label className="min-w-0 flex-1 text-xs font-semibold text-gray-300">
            Reporting period
            <select value={period} onChange={(event) => setPeriod(event.target.value as ReportingPeriod)}
              className="mt-1 block min-h-10 w-full rounded-lg border border-white/20 bg-gray-900 px-3 text-sm text-white focus-visible:outline-2 focus-visible:outline-red-400">
              {reportingPeriods.map((choice) => <option key={choice.value} value={choice.value}>{choice.label}</option>)}
            </select>
          </label>
          <button type="button" disabled={!response} onClick={() => setAttempt((n) => n + 1)}
            className={`${buttonClass} bg-red-700 text-white hover:bg-red-800`}><RefreshCw size={16} aria-hidden="true" /> Refresh</button>
        </div>
      </header>

      {!response && <p className="rounded-xl border border-gray-200 bg-white p-4 text-sm text-gray-700" role="status">Loading organisation intelligence…</p>}
      {response && "error" in response && (
        <div role="alert" className="flex flex-wrap items-center gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-900">
          {response.error}
          <button type="button" className={outlineButton} onClick={() => setAttempt((n) => n + 1)}>Retry report</button>
          <Link href="/admin/super/finance" className={redLink}>Open Finance Overview</Link>
        </div>
      )}
      {report && (
        <>
          <div className="rounded-xl border border-gray-200 bg-white p-4 text-sm text-gray-700">
            <div className="flex items-start gap-2"><Clock3 size={17} className="shrink-0 text-red-700" aria-hidden="true" /><p className="font-semibold text-gray-950">Matched elapsed windows · India time</p></div>
            <dl className="mt-2 grid gap-2 sm:grid-cols-2">
              <div><dt className="text-xs font-semibold text-gray-600">Current</dt><dd>{range(report.windows.current)}</dd></div>
              <div><dt className="text-xs font-semibold text-gray-600">Previous</dt><dd>{range(report.windows.previous)}</dd></div>
            </dl>
            <p className="mt-2 text-xs text-gray-600">The end is exclusive. A shorter preceding period caps both windows. Refreshed {when(report.generatedAt)}.</p>
          </div>
          <nav aria-label="Intelligence sections" className="flex flex-wrap gap-x-5 gap-y-2 rounded-xl border border-gray-200 bg-white p-3.5">
            {sections.map(({ id, label }) => <a key={id} href={`#${id}`} className={redLink}>{label}</a>)}
          </nav>
          <div aria-label="Executive performance measures" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {executive.map(({ key: metric, label, format = count }) => (
              <article key={metric} className="min-w-0 rounded-xl border border-gray-200 bg-white p-4">
                <div className="flex items-center gap-2 text-sm font-semibold text-gray-700">
                  {metric === "gross" ? <Wallet size={17} className="shrink-0 text-red-700" aria-hidden="true" /> : <Activity size={17} className="shrink-0 text-red-700" aria-hidden="true" />}
                  {label}
                </div>
                <p className="mt-2 text-2xl font-bold tabular-nums text-gray-950 [overflow-wrap:anywhere]">{format(report.current[metric])}</p>
                <p className="mt-1 text-xs text-gray-600">Previous {format(report.previous[metric])}</p>
                {report.change[metric] != null && <p className="mt-1 text-xs font-semibold text-gray-800">{report.change[metric]}% change versus previous</p>}
              </article>
            ))}
          </div>

          <Panel id="management-actions" title="Management actions" hint="Each item shows its evidence and a decision for management to consider.">
            {report.recommendations.length ? (
              <ul className="grid gap-3 sm:grid-cols-2">
                {report.recommendations.map((item) => (
                  <li key={item.id} className="min-w-0 rounded-xl border border-gray-200 bg-gray-50 p-4">
                    <p className="text-xs font-semibold text-red-800">{item.kind === "recorded" ? "Recorded finding" : "Pattern to investigate"}</p>
                    <h3 className="mt-1 font-bold text-gray-950">{item.title}</h3>
                    <p className="mt-1 text-sm text-gray-700">{item.evidence}</p>
                    <p className="mt-2 text-sm text-gray-900"><strong>Action</strong> {item.action}</p>
                    <p className="mt-1 text-sm text-gray-600">{item.impact}</p>
                    <a href={`#${item.destination}`} className={`${redLink} mt-2`}>View evidence <ArrowUpRight size={14} aria-hidden="true" /></a>
                  </li>
                ))}
              </ul>
            ) : <p className="rounded-xl bg-gray-50 p-3 text-sm text-gray-700">No findings met the review thresholds for these windows and current queues.</p>}
            <p className="text-xs text-gray-600">Review thresholds include queues aged 30 days, payment failure share up at least 5 points with 20 resolved attempts per window, and retention below 50% with at least 20 prior linked donors.</p>
          </Panel>

          <Panel id="finance" title="Financial performance" hint="Figures use checkout creation date and each record’s current outcome. Gross payments use the stored amount on successful records.">
            {(report.current.missingGross > 0 || report.previous.missingGross > 0) && (
              <p className="rounded-lg bg-red-50 p-3 text-sm text-red-900">Complete gross totals are unavailable where successful records lack a recorded positive gross amount. Missing records: {count(report.current.missingGross)} current and {count(report.previous.missingGross)} previous.</p>
            )}
            <Compare metrics={finance} report={report} />
            <Trend report={report} />
            <div className="rounded-xl border border-gray-200 p-4">
              <h3 className="font-semibold text-gray-950">Top causes by contribution</h3>
              {report.causes.length ? (
                <ul className="mt-2 divide-y divide-gray-100">
                  {report.causes.map((cause) => (
                    <li key={cause.id} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 py-2 text-sm">
                      <span className="min-w-0 font-semibold [overflow-wrap:anywhere]">{cause.label}</span>
                      <span className="tabular-nums">{money(cause.contributions)} · {pct(cause.share)} of contributions · {count(cause.successfulPayments)} payments</span>
                    </li>
                  ))}
                </ul>
              ) : <p className="mt-2 text-sm text-gray-600">No successful contributions in the current window.</p>}
            </div>
            <p className="text-xs text-gray-600">Refunds, settlements, expenses, and profit are unavailable from the recorded payment data.</p>
            <div className="flex flex-wrap gap-x-5 gap-y-2">
              <Link href="/admin/super/finance" className={redLink}>Finance Overview <ArrowUpRight size={15} aria-hidden="true" /></Link>
              <Link href="/admin/super/finance/donations" className={redLink}>Donation Analytics <ArrowUpRight size={15} aria-hidden="true" /></Link>
              <Link href="/admin/super/campaigns" className={redLink}>Campaign Overview <ArrowUpRight size={15} aria-hidden="true" /></Link>
            </div>
          </Panel>

          <Panel id="users" title="Donors and recorded activity" hint="Cohorts use donor account links. Recorded activity includes successful giving, a campaign submission, or a non-cancelled event registration in the selected window.">
            <div className="rounded-xl border border-gray-200 bg-gray-50 p-4">
              <h3 className="font-semibold text-gray-950">Prior-period linked donors retained</h3>
              <p className="mt-1 text-2xl font-bold tabular-nums text-gray-950">{pct(report.retention.rate)}</p>
              <p className="mt-1 text-sm text-gray-700">{count(report.retention.retained)} of {count(report.retention.priorDonors)} prior linked donors gave again. {count(report.retention.currentOnly)} current linked donors gave only in the current window of this comparison.</p>
              <p className="mt-1 text-xs text-gray-600">Account linkage covers {pct(report.current.linkageRate)} of current successful payments and {pct(report.previous.linkageRate)} of prior successful payments.</p>
            </div>
            <Compare metrics={activity} report={report} />
            <p className="text-sm text-gray-700">Current account base: {count(report.snapshot.totalPublicAccounts)} public accounts, including {count(report.snapshot.enabledPublicAccounts)} enabled accounts. {count(report.snapshot.verifiedNgos)} NGOs currently verified.</p>
            <p className="text-xs text-gray-600">Public account creation includes guest records. These figures do not measure visits, conversions, or universal user activity.</p>
            <div className="flex flex-wrap gap-x-5 gap-y-2">
              <Link href="/admin/super/users" className={redLink}>User Intelligence <ArrowUpRight size={15} aria-hidden="true" /></Link>
              <Link href="/admin/super/ngos" className={redLink}>NGO Intelligence <ArrowUpRight size={15} aria-hidden="true" /></Link>
            </div>
          </Panel>
          <OperationalView report={report} />
        </>
      )}
    </div>
  );
}
