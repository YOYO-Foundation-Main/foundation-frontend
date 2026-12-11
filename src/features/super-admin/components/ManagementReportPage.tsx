"use client";
import { useSuperAdminLanguage } from "@/features/super-admin/i18n/locale";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  Activity, ArrowUpRight, CalendarDays, ChevronDown, ChevronLeft, ChevronRight,
  CircleCheck, ClipboardCheck, Clock3, Flag, Headphones, Inbox, IndianRupee,
  Info, MessageSquare, PieChart, RefreshCw, Repeat2, SlidersHorizontal, Target, Timer, UserCheck, Users,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { Translate } from "@/features/super-admin/i18n/locale";
import { getManagementReport } from "../api/management.api";
import type { ManagementReport, ManagementReportId } from "../types/management.types";
import { reportingPeriods } from "../types/organisation.types";
import type { ReportingPeriod, WindowRange } from "../types/organisation.types";

const options = {
  "funding-risk": {
    title: "Funding Risk", icon: Target,
    description: "Find campaigns close to deadline with a funding gap, and see where recent contributions are concentrated.",
    focusFilter: "ending", focusLabel: "View funding gaps",
    detailTitle: "Open campaign portfolio", link: "/admin/super/campaigns", linkLabel: "Campaign Overview",
    filters: [["all", "All open campaigns"], ["ending", "Ending within 14 days with a gap"], ["quiet", "No successful payments in period"]],
  },
  "event-participation": {
    title: "Event Participation", icon: CalendarDays,
    description: "Compare registrations, confirmed attendance and repeat participation across approved events.",
    focusFilter: "unmarked", focusLabel: "Review unmarked attendance",
    detailTitle: "Events in the current period", link: "/admin/super/platforminsight", linkLabel: "Platform Intelligence",
    filters: [["all", "All approved events"], ["unmarked", "Events with unmarked attendance"]],
  },
  "support-performance": {
    title: "Support Performance", icon: Headphones,
    description: "Track first replies and resolutions, and identify NGO tickets still waiting for a response.",
    focusFilter: "overdue", focusLabel: "View longest waits",
    detailTitle: "Currently open support tickets", link: "/admin/super/platforminsight", linkLabel: "Platform Intelligence",
    filters: [["all", "All open tickets"], ["unanswered", "Awaiting a first reply"], ["overdue", "Unanswered for 24 hours or more"]],
  },
};

function reportFormats(locale: string, translateText: Translate) {
  const plain = new Intl.NumberFormat(locale, { maximumFractionDigits: 2 });
  const inr = new Intl.NumberFormat(locale, { currency: "INR", style: "currency", maximumFractionDigits: 2 });
  const time = new Intl.DateTimeFormat(locale, { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short" });
  const number = (value: number) => plain.format(value);
  const currency = (value: number) => inr.format(value);
  const rate = (value: number | null) => value === null ? translateText("Unavailable") : `${number(value)}%`;
  const hours = (value: number | null) => value === null ? translateText("Unavailable") : translateText("{0} h", number(value));
  const date = (value: string) => time.format(new Date(value));
  const span = (window: WindowRange) => translateText("{0} to {1}", date(window.from), date(window.toExclusive));
  return { number, currency, rate, hours, date, span };
}

type ReportFormats = ReturnType<typeof reportFormats>;

const buttonBase = "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border px-3 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-50";
const button = `${buttonBase} border-gray-200 bg-white text-gray-900 hover:bg-gray-50 focus-visible:outline-red-600`;
const field = "mt-1 block min-h-11 w-full min-w-0 rounded-xl border border-gray-300 bg-white px-3 text-sm font-medium text-gray-950 focus-visible:outline-2 focus-visible:outline-red-600";

type SummaryCard = { label: string; value: string; detail: string; icon: LucideIcon; attention?: boolean };
type DetailCard = {
  id: number;
  title: string;
  subtitle: string;
  flag?: string;
  facts: { label: string; value: string }[];
  progress?: { label: string; text: string; value: number };
};
type Visual = {
  title: string;
  headline: string;
  caption: string;
  mode: "compare" | "breakdown";
  values: { label: string; value: number; formatted: string; color: string }[];
};
type ReportDisplay = { cards: SummaryCard[]; details: DetailCard[]; guide: string; visual: Visual };

function funding(report: Extract<ManagementReport, { report: "funding-risk" }>, translateText: Translate, formats: ReportFormats): ReportDisplay {
  const { number, currency, rate, date } = formats;
  const { summary } = report;
  const cards: SummaryCard[] = [
    { label: translateText("Open campaigns"), value: number(summary.open), detail: translateText("Approved and currently within schedule"), icon: Flag },
    { label: translateText("Ending short of goal"), value: number(summary.endingShort), detail: translateText("Ends within 14 days with a funding gap"), icon: Timer, attention: summary.endingShort > 0 },
    { label: translateText("No successful payments"), value: number(summary.quiet), detail: translateText("Open at the start of the current window"), icon: Activity },
    { label: translateText("Current contributions"), value: currency(summary.currentContributions), detail: translateText("Previous {0}", currency(summary.previousContributions)), icon: IndianRupee },
    { label: translateText("Top three contribution share"), value: rate(summary.topThreeShare), detail: translateText("Share of current portfolio contributions"), icon: PieChart },
  ];
  const details: DetailCard[] = report.rows.map((row) => {
    const progress = row.goal > 0 ? (row.raised / row.goal) * 100 : null;
    return {
      id: row.id,
      title: row.title,
      subtitle: row.endDate ? translateText("Ends {0}", date(row.endDate)) : translateText("No scheduled end date"),
      flag: row.endingShort ? "Funding gap near deadline" : row.quiet ? "No successful payments" : undefined,
      progress: progress === null ? undefined : { label: translateText("Goal reached"), text: rate(progress), value: progress },
      facts: [
        { label: translateText("Goal"), value: currency(row.goal) },
        { label: translateText("Raised / gap"), value: `${currency(row.raised)} / ${currency(row.gap)}` },
        { label: translateText("Current · {0} payments", number(row.currentPayments)), value: currency(row.currentContributions) },
        { label: translateText("Previous · {0} payments", number(row.previousPayments)), value: currency(row.previousContributions) },
      ],
    };
  });
  return {
    cards, details,
    guide: translateText("The comparison uses campaigns open now. Contributions include successful payments and exclude platform tips."),
    visual: {
      title: translateText("Contribution comparison"),
      headline: currency(summary.currentContributions),
      caption: translateText("Current-period contributions across open campaigns"),
      mode: "compare",
      values: [
        { label: translateText("Current"), value: summary.currentContributions, formatted: currency(summary.currentContributions), color: "bg-red-500" },
        { label: translateText("Previous"), value: summary.previousContributions, formatted: currency(summary.previousContributions), color: "bg-neutral-400" },
      ],
    },
  };
}

function participation(report: Extract<ManagementReport, { report: "event-participation" }>, translateText: Translate, formats: ReportFormats): ReportDisplay {
  const { number, rate, date } = formats;
  const { current, previous } = report;
  const cards: SummaryCard[] = [
    { label: translateText("Approved events"), value: number(current.events), detail: translateText("Previous {0}", number(previous.events)), icon: CalendarDays },
    { label: translateText("Registrations"), value: number(current.registrations), detail: translateText("Previous {0} · excludes cancellations", number(previous.registrations)), icon: Users },
    { label: translateText("Attendance rate"), value: rate(current.attendanceRate), detail: translateText("Previous {0} · marked records only", rate(previous.attendanceRate)), icon: UserCheck },
    { label: translateText("Attendance marking coverage"), value: rate(current.markingRate), detail: `${number(current.unmarked)} unmarked · previous ${rate(previous.markingRate)}`, icon: ClipboardCheck, attention: current.unmarked > 0 },
    { label: translateText("Repeat attendees"), value: number(current.repeatAttendees), detail: translateText("Of {0} distinct attendees · previous {1}", number(current.uniqueAttendees), number(previous.repeatAttendees)), icon: Repeat2 },
  ];
  const details: DetailCard[] = report.rows.map((row) => ({
    id: row.id,
    title: row.title,
    subtitle: date(row.eventAt),
    flag: row.unmarked ? `${number(row.unmarked)} unmarked` : undefined,
    progress: row.markingRate === null ? undefined : { label: translateText("Attendance recorded"), text: rate(row.markingRate), value: row.markingRate },
    facts: [
      { label: translateText("Registrations"), value: number(row.registrations) },
      { label: translateText("Capacity filled"), value: row.capacity > 0 ? `${rate(row.capacityFill)} of ${number(row.capacity)}` : "No capacity set" },
      { label: translateText("Present / absent"), value: `${number(row.present)} / ${number(row.absent)}` },
      { label: translateText("Attendance rate"), value: rate(row.attendanceRate) },
    ],
  }));
  return {
    cards, details,
    guide: translateText("Attendance rate uses marked records only. Repeat attendees were marked present at two or more events within the same window."),
    visual: {
      title: translateText("Attendance outcomes"),
      headline: current.attendanceRate === null ? "Unavailable" : `${rate(current.attendanceRate)} attended`,
      caption: translateText("Attendance rate among marked registrations"),
      mode: "breakdown",
      values: [
        { label: translateText("Present"), value: current.present, formatted: number(current.present), color: "bg-red-500" },
        { label: translateText("Absent"), value: current.absent, formatted: number(current.absent), color: "bg-neutral-300" },
        { label: translateText("Unmarked"), value: current.unmarked, formatted: number(current.unmarked), color: "bg-neutral-500" },
      ],
    },
  };
}

function support(report: Extract<ManagementReport, { report: "support-performance" }>, translateText: Translate, formats: ReportFormats): ReportDisplay {
  const { number, rate, hours, date } = formats;
  const { current, previous, backlog } = report;
  const cards: SummaryCard[] = [
    { label: translateText("Tickets opened"), value: number(current.opened), detail: translateText("Previous {0}", number(previous.opened)), icon: Inbox },
    { label: translateText("Tickets resolved"), value: number(current.resolved), detail: translateText("Previous {0} · by resolution date", number(previous.resolved)), icon: CircleCheck },
    { label: translateText("Median first reply"), value: hours(current.medianFirstReplyHours), detail: `${number(current.replied)} observed replies · previous ${hours(previous.medianFirstReplyHours)}`, icon: MessageSquare },
    { label: translateText("First reply within 24 hours"), value: rate(current.replyWithin24hRate), detail: `${number(current.within24h)} of ${number(current.observed24h)} eligible tickets · previous ${rate(previous.replyWithin24hRate)}`, icon: Timer },
    { label: translateText("Open and unanswered"), value: number(backlog.unanswered), detail: `${number(backlog.unanswered24h)} waiting at least ${number(24)} h · ${number(backlog.open)} open now`, icon: Headphones, attention: backlog.unanswered24h > 0 },
  ];
  const details: DetailCard[] = report.rows.map((row) => ({
    id: row.id,
    title: translateText("Ticket #{0}", String(row.id)),
    subtitle: translateText("Opened {0}", date(row.createdAt)),
    flag: row.over24h ? "Waiting 24 h or more" : row.firstReplyHours === null ? "Awaiting reply" : undefined,
    facts: [
      { label: translateText("Open for"), value: hours(row.ageHours) },
      { label: translateText("Time to first reply"), value: row.firstReplyHours === null ? "Awaiting reply" : hours(row.firstReplyHours) },
    ],
  }));
  const replied = backlog.open - backlog.unanswered;
  const waiting = backlog.unanswered - backlog.unanswered24h;
  return {
    cards, details,
    guide: translateText("The queue reflects open tickets now. The 24-hour comparison uses tickets with a full day of observation before the period cutoff."),
    visual: {
      title: translateText("Open ticket backlog"),
      headline: `${number(backlog.open)} open`,
      caption: translateText("First-reply status for all currently open tickets"),
      mode: "breakdown",
      values: [
        { label: translateText("Waiting 24 h or more"), value: backlog.unanswered24h, formatted: number(backlog.unanswered24h), color: "bg-red-500" },
        { label: translateText("Waiting under 24 h"), value: waiting, formatted: number(waiting), color: "bg-neutral-500" },
        { label: translateText("Replied"), value: replied, formatted: number(replied), color: "bg-neutral-300" },
      ],
    },
  };
}

function displayReport(data: ManagementReport, translateText: Translate, formats: ReportFormats) {
  switch (data.report) {
    case "funding-risk": return funding(data, translateText, formats);
    case "event-participation": return participation(data, translateText, formats);
    case "support-performance": return support(data, translateText, formats);
  }
}

function ReportVisual({ visual }: { visual: Visual }) {
  const { t: translateText } = useSuperAdminLanguage();
  const sum = visual.values.reduce((total, item) => total + item.value, 0);
  const max = Math.max(1, ...visual.values.map((item) => item.value));
  return (
    <div className="min-w-0 rounded-2xl border border-white/15 bg-black/25 p-4 sm:p-5">
      <p className="text-xs font-semibold tracking-wide text-red-200">{visual.title}</p>
      <p className="mt-1.5 text-2xl font-bold leading-tight tracking-tight text-white tabular-nums [overflow-wrap:anywhere] sm:text-3xl">{visual.headline}</p>
      <p className="mt-1 text-xs leading-relaxed text-neutral-300">{translateText(visual.caption)}</p>
      {visual.mode === "compare" ? (
        <dl className="mt-4 space-y-3">
          {visual.values.map(({ label, value, formatted, color }) => (
            <div key={label}>
              <div className="flex flex-wrap items-baseline justify-between gap-x-3 text-xs">
                <dt className="text-neutral-300">{translateText(label)}</dt>
                <dd className="font-semibold text-white tabular-nums">{formatted}</dd>
              </div>
              <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/15" aria-hidden="true">
                <div className={`h-full rounded-full ${color}`} style={{ width: `${Math.max(0, value) / max * 100}%` }} />
              </div>
            </div>
          ))}
        </dl>
      ) : (
        <>
          <div className="mt-4 flex h-2.5 overflow-hidden rounded-full bg-white/15" aria-hidden="true">
            {sum > 0 && visual.values.map(({ label, value, color }) => (
              <span key={label} className={color} style={{ width: `${value / sum * 100}%` }} />
            ))}
          </div>
          <dl className="mt-3 grid gap-1.5 text-xs text-neutral-300">
            {visual.values.map(({ label, formatted, color }) => (
              <div key={label} className="flex items-baseline justify-between gap-2">
                <dt className="flex items-baseline gap-2"><span aria-hidden="true" className={`inline-block size-2 shrink-0 rounded-full ${color}`} />{translateText(label)}</dt>
                <dd className="font-semibold text-white tabular-nums">{formatted}</dd>
              </div>
            ))}
          </dl>
        </>
      )}
    </div>
  );
}

function SummaryCards({ cards }: { cards: SummaryCard[] }) {
  const { t: translateText } = useSuperAdminLanguage();
  return (
    <div className="@container">
      <dl className="grid grid-cols-2 gap-2.5 sm:gap-3 @min-[44rem]:grid-cols-5">
      {cards.map(({ label, value, detail, icon: Icon, attention }) => (
        <div key={label} className={`min-w-0 rounded-2xl border p-3 last:col-span-2 sm:p-4 @min-[44rem]:last:col-span-1 ${attention
          ? "border-red-200 bg-red-50/70"
          : "border-neutral-200 bg-white shadow-[0_6px_20px_-19px_rgba(0,0,0,0.45)]"
        }`}>
          <dt className="flex min-w-0 flex-col items-start gap-2 text-xs font-semibold leading-snug text-neutral-800">
            <span className={`grid size-8 shrink-0 place-items-center rounded-lg ${attention ? "bg-red-700 text-white" : "bg-neutral-100 text-red-700"}`} aria-hidden="true"><Icon size={16} /></span>
            {translateText(label)}
          </dt>
          <dd className="mt-2 text-xl font-bold tracking-tight text-neutral-950 tabular-nums [overflow-wrap:anywhere] sm:text-2xl">{value}</dd>
          <dd className="mt-1 text-xs leading-relaxed text-neutral-600">{detail}</dd>
        </div>
      ))}
      </dl>
    </div>
  );
}

function ReportRecord({ row, icon: Icon }: { row: DetailCard; icon: LucideIcon }) {
  const { t: translateText } = useSuperAdminLanguage();
  return (
    <li className="grid min-w-0 gap-3 rounded-xl border border-neutral-200 bg-white p-3.5 @min-[49rem]:grid-cols-[minmax(0,1.1fr)_minmax(0,2fr)] @min-[49rem]:items-center @min-[49rem]:gap-5 sm:p-4">
      <div className="flex min-w-0 items-start gap-3">
        <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-neutral-100 text-neutral-800" aria-hidden="true"><Icon size={17} /></span>
        <div className="min-w-0">
          <h3 className="text-sm font-bold text-neutral-950 [overflow-wrap:anywhere]">{row.title}</h3>
          <p className="mt-0.5 text-xs leading-relaxed text-neutral-600">{translateText(row.subtitle)}</p>
          {row.flag && <span className="mt-1.5 inline-flex rounded-full border border-red-100 bg-red-50 px-2 py-0.5 text-xs font-semibold text-red-800">{translateText(row.flag)}</span>}
        </div>
      </div>
      <div className="min-w-0">
        <dl className={`grid grid-cols-2 gap-x-3 gap-y-2.5 rounded-xl bg-neutral-50 p-3 ${row.facts.length > 2 ? "@min-[49rem]:grid-cols-4" : ""}`}>
          {row.facts.map((metric) => (
            <div key={metric.label} className="min-w-0">
              <dt className="text-xs leading-snug text-neutral-600">{translateText(metric.label)}</dt>
              <dd className="mt-0.5 text-sm font-semibold leading-snug text-neutral-950 tabular-nums [overflow-wrap:anywhere]">{metric.value}</dd>
            </div>
          ))}
        </dl>
        {row.progress && (
          <div className="mt-2 px-1">
            <div className="flex flex-wrap justify-between gap-x-2 text-xs text-neutral-600">
              <span>{row.progress.label}</span><strong className="text-neutral-900">{row.progress.text}</strong>
            </div>
            <div aria-hidden="true" className="mt-1 h-1.5 overflow-hidden rounded-full bg-neutral-200">
              <div className="h-full rounded-full bg-red-600" style={{ width: `${Math.max(0, Math.min(row.progress.value, 100))}%` }} />
            </div>
          </div>
        )}
      </div>
    </li>
  );
}

export default function ManagementReportPage({ report }: { report: ManagementReportId }) {
  const { locale, t: translateText } = useSuperAdminLanguage();
  const formats = reportFormats(locale, translateText);
  const { number, date, span } = formats;
  const config = options[report];
  const Icon = config.icon;
  const [period, setPeriod] = useState<ReportingPeriod>("month");
  const [view, setView] = useState("all");
  const [page, setPage] = useState(1);
  const recordHeading = useRef<HTMLHeadingElement>(null);
  const pageRequested = useRef(false);
  const [attempt, setAttempt] = useState(0);
  const key = `${report}:${period}:${view}:${page}:${attempt}`;
  const [result, setResult] = useState<{ key: string; data: ManagementReport } | { key: string; error: string }>();
  const loaded = result?.key === key ? result : undefined;
  const data = loaded && "data" in loaded ? loaded.data : null;
  const display = data ? displayReport(data, translateText, formats) : null;

  useEffect(() => {
    const controller = new AbortController();
    getManagementReport(report, period, view, page, controller.signal).then(
      (data) => { if (!controller.signal.aborted) setResult({ key, data }); },
      (error: unknown) => {
        if (!controller.signal.aborted) setResult({ key, error: error instanceof Error ? error.message : "Unable to load the report." });
      },
    );
    return () => controller.abort();
  }, [report, period, view, page, key]);

  useEffect(() => {
    if (data && pageRequested.current) {
      pageRequested.current = false;
      recordHeading.current?.focus();
    }
  }, [data]);

  function changePage(next: number) {
    pageRequested.current = true;
    setPage(next);
  }
  return (
    <div className="mx-auto w-full min-w-0 max-w-[100rem] space-y-4 pb-8 sm:space-y-5">
      <header className="relative grid min-w-0 items-center gap-5 overflow-hidden rounded-2xl border border-neutral-900 bg-neutral-950 bg-[radial-gradient(ellipse_at_top_right,_#48141c,_transparent_74%)] p-4 text-white sm:gap-7 sm:p-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,0.86fr)] xl:p-7">
        <div className="absolute inset-y-0 left-0 w-1 bg-red-600" aria-hidden="true" />
        <div className="min-w-0">
          <div className="flex items-center gap-3">
            <span aria-hidden="true" className="grid size-10 shrink-0 place-items-center rounded-xl border border-red-400/25 bg-red-500/15 text-red-200"><Icon size={21} /></span>
            <h1 className="text-2xl font-bold leading-tight tracking-tight sm:text-3xl xl:text-4xl">{translateText(config.title)}</h1>
          </div>
          <p className="mt-3 max-w-lg text-sm leading-relaxed text-neutral-300">{translateText(config.description)}</p>
          <button type="button" className={`${buttonBase} mt-4 border-red-600 bg-red-700 text-white hover:bg-red-800 focus-visible:outline-white`}
            onClick={() => setAttempt((value) => value + 1)} disabled={!loaded}><RefreshCw size={16} aria-hidden="true" />{translateText("Refresh")}</button>
        </div>
        {display && <ReportVisual visual={display.visual} />}
      </header>

      <section aria-label={translateText("Report filters")} className="grid min-w-0 gap-3 rounded-2xl border border-neutral-200 bg-white p-3.5 sm:grid-cols-2 sm:p-4 xl:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)_auto] xl:items-end">
        <label className="min-w-0 text-xs font-semibold text-neutral-700">
          <span className="flex items-center gap-1.5"><CalendarDays size={14} className="text-red-700" aria-hidden="true" />{translateText("Reporting period")}</span>
          <select className={field} value={period} onChange={(e) => { setPeriod(e.target.value as ReportingPeriod); setPage(1); }}>
            {reportingPeriods.map((choice) => <option key={choice.value} value={choice.value}>{translateText(choice.label)}</option>)}
          </select>
        </label>
        <label className="min-w-0 text-xs font-semibold text-neutral-700">
          <span className="flex items-center gap-1.5"><SlidersHorizontal size={14} className="text-red-700" aria-hidden="true" />{translateText("Record filter")}</span>
          <select className={field} value={view} onChange={(e) => { setView(e.target.value); setPage(1); }}>
            {config.filters.map(([value, label]) => <option key={value} value={value}>{translateText(label)}</option>)}
          </select>
        </label>
        {data && (
          <p className="flex min-h-11 items-center gap-2 border-t border-neutral-100 pt-2 text-xs text-neutral-600 sm:col-span-2 xl:col-span-1 xl:border-t-0 xl:border-l xl:px-4 xl:pt-0">
            <Clock3 className="size-4 shrink-0 text-red-700" aria-hidden="true" />
            <span>{translateText("Updated")} <time dateTime={data.generatedAt} className="font-semibold text-neutral-800">{date(data.generatedAt)}</time></span>
          </p>
        )}
      </section>

      {!loaded && <p role="status" className="rounded-xl border border-neutral-200 bg-white p-4 text-sm text-neutral-700">{translateText("Loading {0}…", translateText(config.title))}</p>}
      {loaded && "error" in loaded && (
        <div role="alert" className="flex flex-wrap items-center gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-900">
          {translateText(loaded.error)}
          <button type="button" className={button} onClick={() => setAttempt((value) => value + 1)}>{translateText("Retry report")}</button>
        </div>
      )}
      {data && display && (
        <>
          <SummaryCards cards={display.cards} />
          <div className="grid items-start gap-3 xl:grid-cols-2">
            <section className="min-w-0 rounded-2xl border border-neutral-200 bg-white p-4" aria-labelledby="management-windows-title">
              <h2 id="management-windows-title" className="flex items-center gap-2 text-sm font-bold text-neutral-950"><CalendarDays size={16} className="shrink-0 text-red-700" aria-hidden="true" />{translateText("Comparison windows · India time")}</h2>
              <dl className="mt-3 grid gap-2 sm:grid-cols-2">
                {[
                  { label: translateText("Current"), range: data.windows.current, accent: "border-red-200 bg-red-50/75" },
                  { label: translateText("Previous"), range: data.windows.previous, accent: "border-neutral-200 bg-neutral-50" },
                ].map(({ label, range, accent }) => (
                  <div key={label} className={`min-w-0 rounded-xl border px-3 py-2.5 ${accent}`}>
                    <dt className="text-xs font-bold text-neutral-950">{translateText(label)}</dt>
                    <dd className="mt-1 text-xs leading-relaxed text-neutral-700">{span(range)}</dd>
                  </div>
                ))}
              </dl>
              <p className="mt-2.5 text-xs text-neutral-600">{translateText("Matched elapsed windows with exclusive end times.")}</p>
            </section>
            <div className="flex min-w-0 items-start gap-3 rounded-2xl border border-neutral-200 bg-white p-4 xl:h-full">
              <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-red-50 text-red-700" aria-hidden="true"><Info size={17} /></span>
              <div className="min-w-0">
                <p className="text-sm leading-relaxed text-neutral-700">{display.guide}</p>
                <button type="button" onClick={() => { if (view === config.focusFilter && page === 1) { recordHeading.current?.focus(); return; }
                    pageRequested.current = true;
                    setView(config.focusFilter);
                    setPage(1); }}
                  className="mt-2 inline-flex items-center gap-1 rounded py-1 text-sm font-semibold text-red-700 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600">
                  {translateText(config.focusLabel)}<ChevronDown size={15} aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>

          <section className="@container min-w-0 overflow-hidden rounded-2xl border border-neutral-200 bg-white" aria-labelledby="management-records-title">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-200 p-4 sm:p-5">
              <div className="flex min-w-0 items-start gap-3">
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-red-50 text-red-700" aria-hidden="true"><Icon size={20} /></span>
                <div className="min-w-0">
                  <h2 id="management-records-title" ref={recordHeading} tabIndex={-1} className="scroll-mt-4 text-lg font-bold tracking-tight text-neutral-950">{translateText(config.detailTitle)}</h2>
                  <p className="mt-0.5 text-xs text-neutral-600" role="status">{translateText("{0} matching · Page {1}", number(data.totalRows), number(data.page))}</p>
                </div>
              </div>
              <Link href={config.link} className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-sm font-semibold text-red-700 hover:bg-red-50 focus-visible:outline-2 focus-visible:outline-red-600">{translateText(config.linkLabel)}<ArrowUpRight size={15} aria-hidden="true" /></Link>
            </div>
            {display.details.length ? (
              <ul className="grid gap-2.5 bg-neutral-50/80 p-3 sm:p-4">
                {display.details.map((row) => <ReportRecord key={row.id} row={row} icon={Icon} />)}
              </ul>
            ) : (
              <div className="flex flex-col items-center gap-2 p-6 text-center sm:p-8">
                <Inbox className="size-6 text-neutral-500" aria-hidden="true" />
                <p className="text-sm font-medium text-neutral-700">{translateText("No records match this page and filter.")}</p>
                {view !== translateText("all") && <button type="button" className={button} onClick={() => { setView("all"); setPage(1); }}>{translateText("Clear filter")}</button>}
              </div>
            )}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-neutral-200 p-3.5 sm:p-4" aria-label={translateText("Report pages")}>
              <p className="text-xs font-medium text-neutral-600">{translateText("Page {0}", number(data.page))}</p>
              <div className="flex flex-wrap items-center gap-2">
                <button type="button" className={button} disabled={page <= 1} onClick={() => changePage(page - 1)}><ChevronLeft size={16} aria-hidden="true" />{translateText("Previous")}</button>
                <button type="button" className={button} disabled={!data.hasNext} onClick={() => changePage(page + 1)}>{translateText("Next")}<ChevronRight size={16} aria-hidden="true" /></button>
              </div>
              {data.capped && <p className="w-full text-xs text-neutral-600">{translateText("The first {0} matching records are available.", number(data.pageSize * 100))}</p>}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
