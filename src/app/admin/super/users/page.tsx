"use client";
import { useSuperAdminLanguage } from "@/features/super-admin/i18n/locale";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import {
  FiActivity,
  FiArrowDown,
  FiAlertTriangle,
  FiBarChart2,
  FiCheckCircle,
  FiHeart,
  FiInbox,
  FiPieChart,
  FiRefreshCw,
  FiSearch,
  FiTrendingUp,
  FiUserCheck,
  FiUsers,
  FiX,
  FiXCircle,
  FiZap,
} from "react-icons/fi";
import { FaHandHoldingHeart, FaRupeeSign } from "react-icons/fa";

// Adjust this path to wherever your existing api.ts lives.
import { getUserInsights } from "@/features/super-admin/api/finance.api";

/* -------------------------------------------------------------------------- */
/*                                    TYPES                                   */
/* -------------------------------------------------------------------------- */

interface ExecutiveSummary {
  totalUsers?: number | null;
  newUsersLast30Days?: number | null;
  newUsersLast90Days?: number | null;
  newUsersLast6Months?: number | null;
  activeUsers?: number | null;
  inactiveUsers?: number | null;
  totalDonors?: number | null;
  repeatDonors?: number | null;
  repeatDonorRate?: number | null;
  highValueDonors?: number | null;
  totalDonationAmount?: number | null;
  totalDonationTransactions?: number | null;
  averageDonation?: number | null;
  totalVolunteers?: number | null;
  totalNgoUsers?: number | null;
  verifiedNgoUsers?: number | null;
  pendingNgoUsers?: number | null;
}

interface UserSegments {
  total?: number | null;
  donors?: number | null;
  repeatDonors?: number | null;
  highValueDonors?: number | null;
  volunteers?: number | null;
  ngoUsers?: number | null;
  verifiedNgoUsers?: number | null;
  pendingNgoUsers?: number | null;
  activeUsers?: number | null;
  inactiveUsers?: number | null;
}

interface DonationStats {
  count?: number | null;
  totalAmount?: number | null;
  averageAmount?: number | null;
  largestAmount?: number | null;
  uniqueCampaigns?: number | null;
  last30DaysCount?: number | null;
  last30DaysAmount?: number | null;
  last90DaysCount?: number | null;
  last90DaysAmount?: number | null;
  highValueCount?: number | null;
}

interface EventStats {
  registrations?: number | null;
  attended?: number | null;
  attendanceRate?: number | null;
  last30Days?: number | null;
}

interface CampaignStats {
  created?: number | null;
  approved?: number | null;
}

interface UserNgo {
  id: number;
  name?: string | null;
  status?: string | null;
  isVerified?: boolean | null;
  canReceiveDonations?: boolean | null;
  createdAt?: string | null;
}

interface UserIntel {
  id: number;
  email: string;
  role?: string | null;
  createdAt?: string | null;
  engagementLevel?: string | null;
  activityScore?: number | null;
  donations?: DonationStats | null;
  events?: EventStats | null;
  campaigns?: CampaignStats | null;
  ngo?: UserNgo | null;
  attentionFlags?: string[] | null;
  opportunities?: string[] | null;
}

interface DonorIntelligence {
  totalDonors?: number | null;
  repeatDonors?: number | null;
  repeatDonorRate?: number | null;
  highValueDonors?: number | null;
  totalDonationAmount?: number | null;
  totalDonationTransactions?: number | null;
  averageDonation?: number | null;
  topDonors?: UserIntel[] | null;
  highValueDonorsList?: UserIntel[] | null;
}

interface VolunteerIntelligence {
  totalVolunteers?: number | null;
  totalRegistrations?: number | null;
  totalAttendance?: number | null;
  topVolunteers?: UserIntel[] | null;
}

interface NgoUserIntelligence {
  totalNgoUsers?: number | null;
  verifiedNgoUsers?: number | null;
  pendingNgoUsers?: number | null;
  users?: UserIntel[] | null;
}

interface InsightsData {
  generatedAt?: string | null;
  executiveSummary?: ExecutiveSummary | null;
  roleDistribution?: Record<string, number> | null;
  userSegments?: UserSegments | null;
  engagementDistribution?: Record<string, number> | null;
  donorIntelligence?: DonorIntelligence | null;
  volunteerIntelligence?: VolunteerIntelligence | null;
  ngoUserIntelligence?: NgoUserIntelligence | null;
  topEngagedUsers?: UserIntel[] | null;
  attentionRequired?: UserIntel[] | null;
  userIntelligence?: UserIntel[] | null;
}

/* -------------------------------------------------------------------------- */
/*                                   HELPERS                                  */
/* -------------------------------------------------------------------------- */

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null;
}

function extractInsights(res: unknown): InsightsData | null {
  if (!isRecord(res)) return null;
  if ("executiveSummary" in res) return res as unknown as InsightsData;
  const d1 = res.data;
  if (isRecord(d1)) {
    if ("executiveSummary" in d1) return d1 as unknown as InsightsData;
    const d2 = d1.data;
    if (isRecord(d2) && "executiveSummary" in d2) return d2 as unknown as InsightsData;
  }
  return null;
}

function num(v: number | null | undefined): number {
  return typeof v === "number" && Number.isFinite(v) ? v : 0;
}

function clamp(v: number, min = 0, max = 100): number {
  return Math.min(max, Math.max(min, v));
}

const inr = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

function formatINR(v: number | null | undefined): string {
  return inr.format(Math.round(num(v)));
}

function formatInt(v: number | null | undefined): string {
  return new Intl.NumberFormat("en-IN").format(Math.round(num(v)));
}

function formatPct(v: number | null | undefined): string {
  return `${Number(num(v).toFixed(2))}%`;
}

function formatScore(v: number | null | undefined): string {
  return `${Math.round(num(v))} / 100`;
}

function formatDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function humanize(s: string | null | undefined): string {
  if (!s) return "—";
  return s
    .toLowerCase()
    .split("_")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

type Tone = "good" | "warn" | "bad" | "neutral" | "brand" | "dark";

const badgeCls: Record<Tone, string> = {
  good: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  warn: "bg-amber-50 text-amber-700 ring-amber-200",
  bad: "bg-red-50 text-red-700 ring-red-200",
  neutral: "bg-gray-100 text-gray-700 ring-gray-200",
  brand: "bg-red-50 text-red-700 ring-red-200",
  dark: "bg-gray-900 text-white ring-gray-900",
};

const barCls: Record<Tone, string> = {
  good: "bg-emerald-500",
  warn: "bg-amber-500",
  bad: "bg-red-500",
  neutral: "bg-gray-300",
  brand: "bg-red-600",
  dark: "bg-gray-800",
};

function engagementTone(level: string | null | undefined): Tone {
  switch (level) {
    case "HIGHLY_ENGAGED":
    case "ENGAGED":
      return "good";
    case "ACTIVE":
      return "dark";
    case "NEW":
      return "brand";
    default:
      return "neutral";
  }
}

function scoreTone(score: number | null | undefined): Tone {
  const s = num(score);
  if (s >= 70) return "good";
  if (s >= 30) return "brand";
  return "neutral";
}

function roleTone(role: string | null | undefined): Tone {
  if (role === "SUPER_ADMIN" || role === "ADMIN") return "dark";
  if (role === "NGO") return "brand";
  return "neutral";
}

const ENGAGEMENT_ORDER = ["HIGHLY_ENGAGED", "ENGAGED", "ACTIVE", "NEW", "INACTIVE"];

function sortEngagementKeys(keys: string[]): string[] {
  return [...keys].sort((a, b) => {
    const ia = ENGAGEMENT_ORDER.indexOf(a);
    const ib = ENGAGEMENT_ORDER.indexOf(b);
    return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
  });
}

function isDonor(u: UserIntel): boolean {
  return num(u.donations?.count) > 0;
}
function isVolunteer(u: UserIntel): boolean {
  return num(u.events?.registrations) > 0;
}
function isNgoUser(u: UserIntel): boolean {
  return u.role === "NGO" || (u.ngo !== null && u.ngo !== undefined);
}

/* -------------------------------------------------------------------------- */
/*                               SMALL COMPONENTS                             */
/* -------------------------------------------------------------------------- */

function Badge({ tone = "neutral", children }: { tone?: Tone; children: ReactNode }) {
  return (
    <span
      className={`inline-flex items-center whitespace-nowrap rounded-md px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${badgeCls[tone]}`}
    >
      {children}
    </span>
  );
}

function Bar({ value, tone = "brand", height = "h-2" }: { value: number; tone?: Tone; height?: string }) {
  const w = clamp(value);
  return (
    <div className={`w-full overflow-hidden rounded-full bg-gray-100 ${height}`}>
      <div className={`${height} rounded-full ${barCls[tone]}`} style={{ width: `${w}%` }} />
    </div>
  );
}

function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <div className={`min-w-0 rounded-2xl border border-gray-200/90 bg-white shadow-[0_6px_20px_-16px_rgba(15,23,42,0.4)] ${className}`}>{children}</div>
  );
}

function SectionHeader({
  icon,
  title,
  subtitle,
  right,
}: {
  icon: ReactNode;
  title: string;
  subtitle?: string;
  right?: ReactNode;
}) {
  const { t: translateText } = useSuperAdminLanguage();
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-start gap-3">
        <div aria-hidden="true" className="mt-0.5 grid size-9 shrink-0 place-items-center rounded-xl bg-red-50 text-red-700 ring-1 ring-inset ring-red-100">
          {icon}
        </div>
        <div>
          <h2 className="text-base font-bold tracking-tight text-gray-950 sm:text-lg">{translateText(title)}</h2>
          {subtitle ? <p className="text-sm text-gray-500">{translateText(subtitle)}</p> : null}
        </div>
      </div>
      {right}
    </div>
  );
}

function Stat({
  label,
  value,
  hint,
  tone = "dark",
}: {
  label: string;
  value: string;
  hint?: string;
  tone?: "dark" | "brand" | "good" | "warn";
}) {
  const { t: translateText } = useSuperAdminLanguage();
  const color =
    tone === "brand"
      ? "text-red-600"
      : tone === "good"
      ? "text-emerald-700"
      : tone === "warn"
      ? "text-amber-700"
      : "text-gray-900";
  return (
    <div className="rounded-lg border border-gray-100 bg-gray-50 p-4">
      <p className="text-xs font-medium uppercase tracking-wide text-gray-500">{translateText(label)}</p>
      <p className={`mt-1 text-xl font-semibold ${color}`}>{value}</p>
      {hint ? <p className="mt-0.5 text-xs text-gray-500">{translateText(hint)}</p> : null}
    </div>
  );
}

function Skeleton({ className = "" }: { className?: string }) {
  return <div className={`animate-pulse rounded-lg bg-gray-200 ${className}`} />;
}

function EngagementBadge({ level }: { level: string | null | undefined }) {
  const { t: translateText } = useSuperAdminLanguage();
  return <Badge tone={engagementTone(level)}>{translateText(humanize(level))}</Badge>;
}

function ScoreBar({ score }: { score: number | null | undefined }) {
  const { formatDigits } = useSuperAdminLanguage();
  return (
    <div className="flex items-center gap-2">
      <div className="min-w-[60px] flex-1">
        <Bar value={num(score)} tone={scoreTone(score)} />
      </div>
      <span className="w-8 text-right text-xs font-semibold text-gray-900">{formatDigits(Math.round(num(score)))}</span>
    </div>
  );
}

function EmailCell({ email, className = "max-w-[240px]" }: { email: string; className?: string }) {
  return (
    <span className={`block truncate font-medium text-gray-900 ${className}`} title={email}>
      {email}
    </span>
  );
}

function RankBadge({ rank }: { rank: number }) {
  const { formatDigits } = useSuperAdminLanguage();
  const cls =
    rank === 1
      ? "bg-red-600 text-white"
      : rank === 2
      ? "bg-gray-900 text-white"
      : rank === 3
      ? "bg-gray-600 text-white"
      : "bg-gray-100 text-gray-600";
  return (
    <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-xs font-bold ${cls}`}>
      #{formatDigits(rank)}
    </div>
  );
}

function EmptyNote({ children }: { children: ReactNode }) {
  return <p className="mt-4 rounded-lg bg-gray-50 p-4 text-sm text-gray-500">{children}</p>;
}

/* -------------------------------------------------------------------------- */
/*                              LOADING / ERROR / EMPTY                       */
/* -------------------------------------------------------------------------- */

function DashboardSkeleton() {
  const { t: translateText } = useSuperAdminLanguage();
  return (
    <div className="space-y-6" aria-busy="true" aria-label={translateText("Loading user intelligence")}>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <Skeleton key={i} className="h-36" />
        ))}
      </div>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-3 xl:grid-cols-5">
        {Array.from({ length: 5 }).map((_, i) => (
          <Skeleton key={i} className="h-24" />
        ))}
      </div>
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <Skeleton className="h-72" />
        <Skeleton className="h-72" />
      </div>
      <Skeleton className="h-80" />
      <Card className="p-5">
        <Skeleton className="h-6 w-56" />
        <div className="mt-4 space-y-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-10" />
          ))}
        </div>
      </Card>
    </div>
  );
}

function ErrorState({ onRetry }: { onRetry: () => void }) {
  const { t: translateText } = useSuperAdminLanguage();
  return (
    <Card className="mx-auto max-w-lg p-10 text-center">
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-red-600">
        <FiAlertTriangle className="h-6 w-6" />
      </div>
      <h2 className="mt-4 text-lg font-semibold text-gray-900">{translateText("Unable to load user intelligence")}</h2>
      <p className="mt-1 text-sm text-gray-500">{translateText("Something went wrong while fetching the data. Please try again.")}</p>
      <button
        type="button"
        onClick={onRetry}
        className="mt-5 inline-flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-red-700"
      >
        <FiRefreshCw className="h-4 w-4" />
        {translateText("Retry")}</button>
    </Card>
  );
}

function EmptyState({ onRefresh }: { onRefresh: () => void }) {
  const { t: translateText } = useSuperAdminLanguage();
  return (
    <Card className="mx-auto max-w-lg p-10 text-center">
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-gray-100 text-gray-500">
        <FiInbox className="h-6 w-6" />
      </div>
      <h2 className="mt-4 text-lg font-semibold text-gray-900">{translateText("No user intelligence available")}</h2>
      <p className="mt-1 text-sm text-gray-500">
        {translateText("There are no users to analyse yet. Insights will appear here once users join the platform.")}</p>
      <button
        type="button"
        onClick={onRefresh}
        className="mt-5 inline-flex items-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50"
      >
        <FiRefreshCw className="h-4 w-4" />
        {translateText("Refresh")}</button>
    </Card>
  );
}

/* -------------------------------------------------------------------------- */
/*                         SECTION 1 — EXECUTIVE SUMMARY                      */
/* -------------------------------------------------------------------------- */

function PrimaryMetrics({ summary }: { summary: ExecutiveSummary }) {
  const { formatDigits, t: translateText } = useSuperAdminLanguage();
  const metrics = [
    {
      label: translateText("Total users"),
      value: formatDigits(formatInt(summary.totalUsers)),
      context: `${formatInt(summary.newUsersLast30Days)} joined in the last 30 days`,
      icon: <FiUsers className="size-[18px]" />,
    },
    {
      label: translateText("Total donation amount"),
      value: formatDigits(formatINR(summary.totalDonationAmount)),
      context: `${formatInt(summary.totalDonationTransactions)} transactions · avg ${formatINR(summary.averageDonation)}`,
      icon: <FaRupeeSign className="size-[17px]" />,
    },
    {
      label: translateText("Repeat donor rate"),
      value: formatDigits(formatPct(summary.repeatDonorRate)),
      context: `${formatInt(summary.repeatDonors)} of ${formatInt(summary.totalDonors)} donors gave more than once`,
      icon: <FiTrendingUp className="size-[18px]" />,
    },
  ];

  return (
    <dl className="relative grid divide-y divide-white/10 border-t border-white/10 bg-black/20 md:grid-cols-3 md:divide-x md:divide-y-0">
      {metrics.map(({ label, value, context, icon }) => (
        <div key={label} className="flex min-w-0 items-start justify-between gap-3 px-4 py-4 sm:px-6 md:px-4 lg:px-5 xl:px-7 xl:py-5">
          <div className="min-w-0">
            <dt className="text-xs font-semibold text-gray-300 sm:text-sm">{translateText(label)}</dt>
            <dd className="mt-1.5 break-words text-3xl font-bold leading-none tracking-tight text-white tabular-nums xl:text-[2.5rem]">
              {value}
            </dd>
            <dd className="mt-2 text-xs leading-relaxed text-gray-300">{formatDigits(context)}</dd>
          </div>
          <span aria-hidden="true" className="grid size-9 shrink-0 place-items-center rounded-xl bg-red-500/15 text-red-300 ring-1 ring-inset ring-red-400/25">
            {icon}
          </span>
        </div>
      ))}
    </dl>
  );
}

function ExecutiveSummarySection({ s }: { s: ExecutiveSummary }) {
  const { formatDigits, t: translateText } = useSuperAdminLanguage();
  const total = num(s.totalUsers);
  const activePct = total > 0 ? (num(s.activeUsers) / total) * 100 : 0;
  const snapshots = [
    { label: translateText("Active users"), value: formatDigits(formatInt(s.activeUsers)), detail: `${formatDigits(formatPct(activePct))} of all users`, icon: FiActivity },
    { label: translateText("Donors"), value: formatDigits(formatInt(s.totalDonors)), detail: null, icon: FiHeart },
    { label: translateText("Volunteers"), value: formatDigits(formatInt(s.totalVolunteers)), detail: null, icon: FiUserCheck },
    { label: translateText("NGO users"), value: formatDigits(formatInt(s.totalNgoUsers)), detail: `${formatDigits(formatInt(s.verifiedNgoUsers))} verified`, icon: FaHandHoldingHeart },
    { label: translateText("High-value donors"), value: formatDigits(formatInt(s.highValueDonors)), detail: null, icon: FiZap },
  ];
  const breakdowns = [
    {
      title: translateText("Account activity"),
      rows: [
        [translateText("New in 30 days"), formatInt(s.newUsersLast30Days)],
        [translateText("New in 90 days"), formatInt(s.newUsersLast90Days)],
        [translateText("Inactive users"), formatInt(s.inactiveUsers)],
      ],
    },
    {
      title: translateText("Giving"),
      rows: [
        [translateText("Repeat donors"), formatInt(s.repeatDonors)],
        [translateText("Donation transactions"), formatInt(s.totalDonationTransactions)],
        [translateText("Average donation"), formatINR(s.averageDonation)],
      ],
    },
    {
      title: translateText("NGO verification"),
      rows: [
        [translateText("Verified NGO users"), formatInt(s.verifiedNgoUsers)],
        [translateText("Pending NGO users"), formatInt(s.pendingNgoUsers)],
      ],
    },
  ];

  return (
    <section aria-label={translateText("User overview")} className="space-y-4">
      <Card className="overflow-hidden">
        <dl className="grid grid-cols-2 gap-px bg-gray-200/80 md:grid-cols-3 xl:grid-cols-5">
          {snapshots.map(({ label, value, detail, icon: Icon }) => (
            <div key={label} className="relative min-w-0 bg-white p-3 last:col-span-2 sm:p-4 xl:last:col-span-1">
              <div className="flex items-start justify-between gap-2">
                <dt className="pt-0.5 text-sm font-medium text-gray-600">{translateText(label)}</dt>
                <span aria-hidden="true" className="grid size-7 shrink-0 place-items-center rounded-lg bg-red-50 text-red-700">
                  <Icon className="size-3.5" />
                </span>
              </div>
              <dd className="mt-1.5 text-2xl font-bold leading-tight tracking-tight text-gray-950 tabular-nums">{value}</dd>
              {detail && <dd className="mt-1 text-xs text-gray-600">{detail}</dd>}
            </div>
          ))}
        </dl>
      </Card>

      <Card className="grid divide-y divide-gray-100 md:grid-cols-3 md:divide-x md:divide-y-0">
        {breakdowns.map(({ title, rows }) => (
          <section key={title} className="min-w-0 px-4 py-3.5 sm:px-5">
            <h2 className="text-sm font-semibold text-gray-950">{translateText(title)}</h2>
            <dl className="mt-2 space-y-1.5">
              {rows.map(([label, value]) => (
                <div key={label} className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 text-sm">
                  <dt className="text-gray-600">{translateText(label)}</dt>
                  <dd className="font-semibold text-gray-900 tabular-nums">{formatDigits(value)}</dd>
                </div>
              ))}
            </dl>
          </section>
        ))}
      </Card>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/*                 SECTION 2 & 3 — SEGMENTATION AND ROLE DISTRIBUTION         */
/* -------------------------------------------------------------------------- */

function SegmentationSection({ seg }: { seg: UserSegments }) {
  const { formatDigits, t: translateText } = useSuperAdminLanguage();
  const total = Math.max(1, num(seg.total));
  const groups: {
    title: string;
    items: { label: string; value: number | null | undefined; tone: Tone }[];
  }[] = [
    {
      title: translateText("Giving"),
      items: [
        { label: translateText("Donors"), value: seg.donors, tone: "brand" },
        { label: translateText("Repeat donors"), value: seg.repeatDonors, tone: "brand" },
        { label: translateText("High-value donors"), value: seg.highValueDonors, tone: "dark" },
      ],
    },
    {
      title: translateText("Participation"),
      items: [
        { label: translateText("Volunteers"), value: seg.volunteers, tone: "dark" },
        { label: translateText("NGO users"), value: seg.ngoUsers, tone: "brand" },
        { label: translateText("Verified NGO users"), value: seg.verifiedNgoUsers, tone: "good" },
        { label: translateText("Pending NGO users"), value: seg.pendingNgoUsers, tone: "warn" },
      ],
    },
    {
      title: translateText("Activity"),
      items: [
        { label: translateText("Active users"), value: seg.activeUsers, tone: "good" },
        { label: translateText("Inactive users"), value: seg.inactiveUsers, tone: "dark" },
      ],
    },
  ];

  return (
    <Card className="h-full p-4 sm:p-5">
      <SectionHeader
        icon={<FiBarChart2 className="size-[18px]" />}
        title={translateText("User segmentation")}
        subtitle={translateText("Share of {0} users · segments can overlap", formatDigits(formatInt(seg.total)))}
      />
      <div className="mt-4 grid gap-3 md:grid-cols-3">
        {groups.map(({ title, items }) => (
          <section key={title} className="min-w-0 rounded-xl border border-gray-100 bg-gray-50/80 p-3.5">
            <h3 className="text-sm font-semibold text-gray-950">{translateText(title)}</h3>
            <dl className="mt-3 space-y-3">
              {items.map(({ label, value, tone }) => {
                const share = (num(value) / total) * 100;
                return (
                  <div key={label}>
                    <div className="mb-1.5 flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5">
                      <dt className="text-xs font-medium text-gray-600">{translateText(label)}</dt>
                      <dd className="flex items-baseline gap-1.5 text-xs tabular-nums">
                        <span className="font-semibold text-gray-950">{formatDigits(formatInt(value))}</span>
                        <span className="text-gray-600">{formatDigits(formatPct(share))}</span>
                      </dd>
                    </div>
                    <div aria-hidden="true">
                      <Bar value={share} tone={tone} height="h-1.5" />
                    </div>
                  </div>
                );
              })}
            </dl>
          </section>
        ))}
      </div>
    </Card>
  );
}

const roleColors = ["#e7000b", "#171923", "#f87171", "#6b7280", "#9f1239", "#9ca3af"];

function RoleSection({ roles }: { roles: Record<string, number> }) {
  const { formatDigits, t: translateText } = useSuperAdminLanguage();
  const entries = Object.entries(roles).sort((a, b) => num(b[1]) - num(a[1]));
  const total = entries.reduce((sum, [, count]) => sum + Math.max(0, num(count)), 0);
  let angle = 0;
  const slices = entries.map(([role, count], index) => {
    const share = total > 0 ? (Math.max(0, num(count)) / total) * 100 : 0;
    const color = roleColors[index % roleColors.length];
    const start = angle;
    angle += share;
    return { role, count, share, color, segment: `${color} ${start}% ${angle}%` };
  });

  return (
    <Card className="h-full p-4 sm:p-5">
      <SectionHeader
        icon={<FiPieChart className="size-[18px]" />}
        title={translateText("Role distribution")}
        subtitle={translateText("Platform accounts by role")}
      />
      {entries.length === 0 ? (
        <EmptyNote>{translateText("No role data available.")}</EmptyNote>
      ) : (
        <div className="mt-4 grid min-w-0 items-center gap-4 sm:grid-cols-[auto_minmax(0,1fr)] xl:grid-cols-1 2xl:grid-cols-[auto_minmax(0,1fr)]">
          <div
            aria-hidden="true"
            className="mx-auto grid size-28 place-items-center rounded-full sm:size-[7.5rem] xl:size-28"
            style={{ background: total > 0 ? `conic-gradient(${slices.map((slice) => slice.segment).join(", ")})` : "#e5e7eb" }}
          >
            <div className="flex size-[76%] flex-col items-center justify-center rounded-full bg-white">
              <span className="text-xl font-bold leading-none tracking-tight text-gray-950 tabular-nums">{formatDigits(formatInt(total))}</span>
              <span className="mt-1 text-[11px] text-gray-600">{translateText("Accounts")}</span>
            </div>
          </div>
          <dl className="min-w-0 divide-y divide-gray-100" aria-label={translateText("{0} accounts across all roles", formatDigits(formatInt(total)))}>
            {slices.map(({ role, count, share, color }) => (
              <div key={role} className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 py-2 text-sm first:pt-0 last:pb-0">
                <dt className="flex min-w-0 items-center gap-2 text-gray-700">
                  <span aria-hidden="true" className="size-2.5 shrink-0 rounded-full" style={{ backgroundColor: color }} />
                  {translateText(humanize(role))}
                </dt>
                <dd className="flex items-center gap-2 text-right text-xs tabular-nums">
                  <span className="font-semibold text-gray-950">{formatDigits(formatInt(count))}</span>
                  <span className="min-w-12 text-gray-600">{formatDigits(formatPct(share))}</span>
                </dd>
              </div>
            ))}
          </dl>
        </div>
      )}
    </Card>
  );
}

/* -------------------------------------------------------------------------- */
/*                       SECTION 4 — ENGAGEMENT INTELLIGENCE                  */
/* -------------------------------------------------------------------------- */

function EngagementSection({
  dist,
  activeUsers,
}: {
  dist: Record<string, number>;
  activeUsers: number | null | undefined;
}) {
  const { formatDigits, t: translateText } = useSuperAdminLanguage();
  const keys = sortEngagementKeys(Object.keys(dist));
  const total = Math.max(1, keys.reduce((a, k) => a + num(dist[k]), 0));
  return (
    <Card className="p-5">
      <SectionHeader
        icon={<FiZap className="h-5 w-5" />}
        title={translateText("Engagement Intelligence")}
        subtitle={translateText("How deeply users interact with the platform")}
      />
      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Stat label={translateText("Highly engaged")} value={formatDigits(formatInt(dist.HIGHLY_ENGAGED))} tone="good" hint={translateText("Strongest users")} />
        <Stat label={translateText("Active user base")} value={formatDigits(formatInt(activeUsers))} tone="brand" hint={translateText("Currently active")} />
        <Stat label={translateText("Inactive users")} value={formatDigits(formatInt(dist.INACTIVE))} hint={translateText("{0} of users", formatDigits(formatPct((num(dist.INACTIVE) / total) * 100)))} />
      </div>
      {keys.length > 0 ? (
        <>
          <div className="mt-5 flex h-3 w-full overflow-hidden rounded-full bg-gray-100">
            {keys.map((k) => (
              <div
                key={k}
                className={barCls[engagementTone(k)]}
                style={{ width: `${(num(dist[k]) / total) * 100}%` }}
                title={`${humanize(k)}: ${formatDigits(num(dist[k]))}`}
              />
            ))}
          </div>
          <div className="mt-5 space-y-3">
            {keys.map((k) => (
              <div key={k}>
                <div className="mb-1.5 flex items-center justify-between text-sm">
                  <EngagementBadge level={k} />
                  <span className="flex items-center gap-2">
                    <span className="font-semibold text-gray-900">{formatDigits(formatInt(dist[k]))}</span>
                    <span className="w-14 text-right text-xs text-gray-400">
                      {formatDigits(formatPct((num(dist[k]) / total) * 100))}
                    </span>
                  </span>
                </div>
                <Bar value={(num(dist[k]) / total) * 100} tone={engagementTone(k)} />
              </div>
            ))}
          </div>
        </>
      ) : (
        <EmptyNote>{translateText("No engagement data available.")}</EmptyNote>
      )}
    </Card>
  );
}

/* -------------------------------------------------------------------------- */
/*                        SECTION 5 — DONOR INTELLIGENCE                      */
/* -------------------------------------------------------------------------- */

function DonorSection({
  donor,
  onOpen,
}: {
  donor: DonorIntelligence;
  onOpen: (u: UserIntel) => void;
}) {
  const { formatDigits, t: translateText } = useSuperAdminLanguage();
  const top = donor.topDonors ?? [];
  return (
    <Card className="p-5">
      <SectionHeader
        icon={<FiHeart className="h-5 w-5" />}
        title={translateText("Donor Intelligence")}
        subtitle={translateText("Who gives, how often, and how much")}
      />
      <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label={translateText("Total donations")} value={formatDigits(formatINR(donor.totalDonationAmount))} tone="brand" hint={translateText("{0} transactions", formatDigits(formatInt(donor.totalDonationTransactions)))} />
        <Stat label={translateText("Total donors")} value={formatDigits(formatInt(donor.totalDonors))} />
        <Stat label={translateText("Repeat donors")} value={formatDigits(formatInt(donor.repeatDonors))} hint={translateText("{0} repeat rate", formatDigits(formatPct(donor.repeatDonorRate)))} tone="good" />
        <Stat label={translateText("High-value donors")} value={formatDigits(formatInt(donor.highValueDonors))} />
      </div>
      <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2">
        <Stat label={translateText("Average donation")} value={formatDigits(formatINR(donor.averageDonation))} />
        <div className="rounded-lg border border-gray-100 bg-gray-50 p-4">
          <p className="text-xs font-medium uppercase tracking-wide text-gray-500">{translateText("Repeat donor rate")}</p>
          <p className="mt-1 text-xl font-semibold text-gray-900">{formatDigits(formatPct(donor.repeatDonorRate))}</p>
          <div className="mt-2">
            <Bar value={num(donor.repeatDonorRate)} tone="good" height="h-2.5" />
          </div>
        </div>
      </div>

      <p className="mb-3 mt-6 text-sm font-semibold text-gray-900">{translateText("Top Donors")}</p>
      {top.length === 0 ? (
        <EmptyNote>{translateText("No donor activity recorded yet.")}</EmptyNote>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-gray-200">
          <table className="w-full min-w-[980px] text-sm">
            <thead className="bg-gray-50">
              <tr className="text-left text-xs uppercase tracking-wide text-gray-500">
                <th className="px-4 py-3 font-medium">{translateText("Rank")}</th>
                <th className="px-4 py-3 font-medium">{translateText("Donor")}</th>
                <th className="px-4 py-3 text-right font-medium">{translateText("Total donated")}</th>
                <th className="px-4 py-3 text-right font-medium">{translateText("Donations")}</th>
                <th className="px-4 py-3 text-right font-medium">{translateText("Average")}</th>
                <th className="px-4 py-3 text-right font-medium">{translateText("Largest")}</th>
                <th className="px-4 py-3 text-right font-medium">{translateText("Campaigns")}</th>
                <th className="min-w-[130px] px-4 py-3 font-medium">{translateText("Activity score")}</th>
                <th className="px-4 py-3 font-medium">{translateText("Engagement")}</th>
              </tr>
            </thead>
            <tbody>
              {top.map((u, i) => (
                <tr
                  key={u.id}
                  onClick={() => onOpen(u)}
                  className="cursor-pointer border-t border-gray-100 hover:bg-red-50/30"
                >
                  <td className="px-4 py-3">
                    <RankBadge rank={i + 1} />
                  </td>
                  <td className="px-4 py-3">
                    <EmailCell email={u.email} />
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-right font-semibold text-gray-900">
                    {formatDigits(formatINR(u.donations?.totalAmount))}
                  </td>
                  <td className="px-4 py-3 text-right text-gray-700">{formatDigits(formatInt(u.donations?.count))}</td>
                  <td className="whitespace-nowrap px-4 py-3 text-right text-gray-700">
                    {formatDigits(formatINR(u.donations?.averageAmount))}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-right text-gray-700">
                    {formatDigits(formatINR(u.donations?.largestAmount))}
                  </td>
                  <td className="px-4 py-3 text-right text-gray-700">{formatDigits(formatInt(u.donations?.uniqueCampaigns))}</td>
                  <td className="px-4 py-3">
                    <ScoreBar score={u.activityScore} />
                  </td>
                  <td className="px-4 py-3">
                    <EngagementBadge level={u.engagementLevel} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}

/* -------------------------------------------------------------------------- */
/*                         SECTION 6 — HIGH-VALUE DONORS                      */
/* -------------------------------------------------------------------------- */

function HighValueSection({ list, onOpen }: { list: UserIntel[]; onOpen: (u: UserIntel) => void }) {
  const { formatDigits, t: translateText } = useSuperAdminLanguage();
  const totalContribution = list.reduce((a, u) => a + num(u.donations?.totalAmount), 0);
  return (
    <Card className="p-5">
      <SectionHeader
        icon={<FiZap className="h-5 w-5" />}
        title={translateText("High-Value Donors")}
        subtitle={translateText("Users who have contributed significant financial value to the platform")}
        right={
          list.length > 0 ? (
            <div className="text-left sm:text-right">
              <p className="text-xs uppercase tracking-wide text-gray-500">{translateText("Combined contribution")}</p>
              <p className="text-lg font-bold text-red-600">{formatDigits(formatINR(totalContribution))}</p>
            </div>
          ) : undefined
        }
      />
      {list.length === 0 ? (
        <EmptyNote>{translateText("No high-value donors identified yet.")}</EmptyNote>
      ) : (
        <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {list.map((u, i) => (
            <button
              key={u.id}
              type="button"
              onClick={() => onOpen(u)}
              className={`rounded-xl border p-4 text-left transition-colors hover:border-red-300 hover:bg-red-50/30 ${
                i === 0 ? "border-red-200 bg-red-50/40" : "border-gray-200 bg-white"
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex min-w-0 items-center gap-2">
                  <RankBadge rank={i + 1} />
                  <EmailCell email={u.email} className="max-w-[180px] text-sm" />
                </div>
                <EngagementBadge level={u.engagementLevel} />
              </div>
              <p className="mt-3 text-[11px] uppercase tracking-wide text-gray-400">{translateText("Total contribution")}</p>
              <p className="text-2xl font-bold text-gray-900">{formatDigits(formatINR(u.donations?.totalAmount))}</p>
              <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
                <div>
                  <p className="text-gray-400">{translateText("Donations")}</p>
                  <p className="font-semibold text-gray-900">{formatDigits(formatInt(u.donations?.count))}</p>
                </div>
                <div>
                  <p className="text-gray-400">{translateText("Campaigns supported")}</p>
                  <p className="font-semibold text-gray-900">{formatDigits(formatInt(u.donations?.uniqueCampaigns))}</p>
                </div>
                <div>
                  <p className="text-gray-400">{translateText("Average")}</p>
                  <p className="font-semibold text-gray-900">{formatDigits(formatINR(u.donations?.averageAmount))}</p>
                </div>
                <div>
                  <p className="text-gray-400">{translateText("Largest")}</p>
                  <p className="font-semibold text-gray-900">{formatDigits(formatINR(u.donations?.largestAmount))}</p>
                </div>
              </div>
              <div className="mt-3">
                <div className="mb-1 flex justify-between text-xs text-gray-500">
                  <span>{translateText("Activity score")}</span>
                  <span className="font-semibold text-gray-900">{formatDigits(formatScore(u.activityScore))}</span>
                </div>
                <Bar value={num(u.activityScore)} tone={scoreTone(u.activityScore)} />
              </div>
            </button>
          ))}
        </div>
      )}
    </Card>
  );
}

/* -------------------------------------------------------------------------- */
/*                       SECTION 7 — VOLUNTEER INTELLIGENCE                   */
/* -------------------------------------------------------------------------- */

function VolunteerSection({ vol, onOpen }: { vol: VolunteerIntelligence; onOpen: (u: UserIntel) => void }) {
  const { formatDigits, t: translateText } = useSuperAdminLanguage();
  const list = vol.topVolunteers ?? [];
  return (
    <Card className="p-5">
      <SectionHeader
        icon={<FiUserCheck className="h-5 w-5" />}
        title={translateText("Volunteer Intelligence")}
        subtitle={translateText("Event participation and attendance")}
      />
      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Stat label={translateText("Total volunteers")} value={formatDigits(formatInt(vol.totalVolunteers))} />
        <Stat label={translateText("Total registrations")} value={formatDigits(formatInt(vol.totalRegistrations))} tone="brand" />
        <Stat label={translateText("Total attendance")} value={formatDigits(formatInt(vol.totalAttendance))} tone={num(vol.totalAttendance) === 0 ? "warn" : "good"} />
      </div>
      <p className="mb-3 mt-6 text-sm font-semibold text-gray-900">{translateText("Most Engaged Volunteers")}</p>
      {list.length === 0 ? (
        <EmptyNote>{translateText("No volunteer activity recorded yet.")}</EmptyNote>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-gray-200">
          <table className="w-full min-w-[820px] text-sm">
            <thead className="bg-gray-50">
              <tr className="text-left text-xs uppercase tracking-wide text-gray-500">
                <th className="px-4 py-3 font-medium">{translateText("Rank")}</th>
                <th className="px-4 py-3 font-medium">{translateText("Volunteer")}</th>
                <th className="px-4 py-3 text-right font-medium">{translateText("Registrations")}</th>
                <th className="px-4 py-3 text-right font-medium">{translateText("Attended")}</th>
                <th className="min-w-[150px] px-4 py-3 font-medium">{translateText("Attendance rate")}</th>
                <th className="min-w-[130px] px-4 py-3 font-medium">{translateText("Activity score")}</th>
                <th className="px-4 py-3 font-medium">{translateText("Engagement")}</th>
              </tr>
            </thead>
            <tbody>
              {list.map((u, i) => (
                <tr
                  key={u.id}
                  onClick={() => onOpen(u)}
                  className="cursor-pointer border-t border-gray-100 hover:bg-red-50/30"
                >
                  <td className="px-4 py-3">
                    <RankBadge rank={i + 1} />
                  </td>
                  <td className="px-4 py-3">
                    <EmailCell email={u.email} />
                  </td>
                  <td className="px-4 py-3 text-right font-semibold text-gray-900">
                    {formatDigits(formatInt(u.events?.registrations))}
                  </td>
                  <td className="px-4 py-3 text-right text-gray-700">{formatDigits(formatInt(u.events?.attended))}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <div className="flex-1">
                        <Bar value={num(u.events?.attendanceRate)} tone="good" />
                      </div>
                      <span className="w-12 text-right text-xs font-medium text-gray-700">
                        {formatDigits(formatPct(u.events?.attendanceRate))}
                      </span>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <ScoreBar score={u.activityScore} />
                  </td>
                  <td className="px-4 py-3">
                    <EngagementBadge level={u.engagementLevel} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}

/* -------------------------------------------------------------------------- */
/*                        SECTION 8 — NGO USER INTELLIGENCE                   */
/* -------------------------------------------------------------------------- */

function NgoStatusBadges({ ngo }: { ngo: UserNgo | null | undefined }) {
  const { t: translateText } = useSuperAdminLanguage();
  if (!ngo) return <span className="text-xs text-gray-400">{translateText("No NGO linked")}</span>;
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <Badge tone={ngo.status === "VERIFIED" ? "good" : "warn"}>{translateText(humanize(ngo.status))}</Badge>
      <Badge tone={ngo.isVerified ? "good" : "warn"}>{ngo.isVerified ? translateText("Verified") : translateText("Not verified")}</Badge>
      <Badge tone={ngo.canReceiveDonations ? "good" : "bad"}>
        {ngo.canReceiveDonations ? translateText("Can receive donations") : translateText("Cannot receive donations")}
      </Badge>
    </div>
  );
}

function NgoSection({ ngoIntel, onOpen }: { ngoIntel: NgoUserIntelligence; onOpen: (u: UserIntel) => void }) {
  const { formatDigits, t: translateText } = useSuperAdminLanguage();
  const users = ngoIntel.users ?? [];
  return (
    <Card className="p-5">
      <SectionHeader
        icon={<FaHandHoldingHeart className="h-5 w-5" />}
        title={translateText("NGO User Intelligence")}
        subtitle={translateText("Verification status, donation readiness and campaign activity")}
      />
      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Stat label={translateText("NGO users")} value={formatDigits(formatInt(ngoIntel.totalNgoUsers))} />
        <Stat label={translateText("Verified")} value={formatDigits(formatInt(ngoIntel.verifiedNgoUsers))} tone="good" />
        <Stat label={translateText("Pending")} value={formatDigits(formatInt(ngoIntel.pendingNgoUsers))} tone={num(ngoIntel.pendingNgoUsers) > 0 ? "warn" : "dark"} />
      </div>
      {users.length === 0 ? (
        <EmptyNote>{translateText("No NGO users found.")}</EmptyNote>
      ) : (
        <div className="mt-5 grid grid-cols-1 gap-3 lg:grid-cols-2">
          {users.map((u) => {
            const flags = u.attentionFlags ?? [];
            return (
              <button
                key={u.id}
                type="button"
                onClick={() => onOpen(u)}
                className={`rounded-lg border p-4 text-left transition-colors hover:bg-gray-50 ${
                  flags.length > 0 ? "border-amber-200 bg-amber-50/30" : "border-gray-200 bg-white"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-gray-900">{u.ngo?.name?.trim() || translateText("Unnamed NGO")}</p>
                    <p className="truncate text-xs text-gray-500" title={u.email}>
                      {u.email}
                    </p>
                  </div>
                  <EngagementBadge level={u.engagementLevel} />
                </div>
                <div className="mt-2">
                  <NgoStatusBadges ngo={u.ngo} />
                </div>
                <div className="mt-3 grid grid-cols-3 gap-2 text-xs">
                  <div>
                    <p className="text-gray-400">{translateText("Campaigns created")}</p>
                    <p className="font-semibold text-gray-900">{formatDigits(formatInt(u.campaigns?.created))}</p>
                  </div>
                  <div>
                    <p className="text-gray-400">{translateText("Approved")}</p>
                    <p className="font-semibold text-gray-900">{formatDigits(formatInt(u.campaigns?.approved))}</p>
                  </div>
                  <div>
                    <p className="text-gray-400">{translateText("Activity score")}</p>
                    <p className="font-semibold text-gray-900">{formatDigits(formatScore(u.activityScore))}</p>
                  </div>
                </div>
                {flags.length > 0 ? (
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {flags.map((f) => (
                      <span key={f} className="rounded-md bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-800">
                        {f}
                      </span>
                    ))}
                  </div>
                ) : null}
              </button>
            );
          })}
        </div>
      )}
    </Card>
  );
}

/* -------------------------------------------------------------------------- */
/*                         SECTION 9 — TOP ENGAGED USERS                      */
/* -------------------------------------------------------------------------- */

function TopEngagedSection({ users, onOpen }: { users: UserIntel[]; onOpen: (u: UserIntel) => void }) {
  const { formatDigits, t: translateText } = useSuperAdminLanguage();
  return (
    <Card className="p-5">
      <SectionHeader
        icon={<FiActivity className="h-5 w-5" />}
        title={translateText("Top Platform Users")}
        subtitle={translateText("Ranked by Platform Activity Score")}
      />
      {users.length === 0 ? (
        <EmptyNote>{translateText("No engaged users to display.")}</EmptyNote>
      ) : (
        <div className="mt-4 space-y-2">
          {users.map((u, i) => (
            <button
              key={u.id}
              type="button"
              onClick={() => onOpen(u)}
              className={`flex w-full flex-col gap-4 rounded-lg border p-3 text-left transition-colors hover:border-red-300 hover:bg-red-50/30 lg:flex-row lg:items-center ${
                i === 0 ? "border-red-200 bg-red-50/40" : "border-gray-200 bg-white"
              }`}
            >
              <div className="flex min-w-0 flex-1 items-center gap-3">
                <RankBadge rank={i + 1} />
                <div className="min-w-0">
                  <EmailCell email={u.email} className="max-w-[280px] text-sm" />
                  <div className="mt-1 flex flex-wrap items-center gap-1.5">
                    <Badge tone={roleTone(u.role)}>{translateText(humanize(u.role))}</Badge>
                    <EngagementBadge level={u.engagementLevel} />
                    {(u.opportunities ?? []).length > 0 ? (
                      <Badge tone="neutral">
                        {formatDigits((u.opportunities ?? []).length)} {translateText("opportunit")}{(u.opportunities ?? []).length === 1 ? "y" : translateText("ies")}
                      </Badge>
                    ) : null}
                  </div>
                </div>
              </div>
              <div className="grid flex-1 grid-cols-3 gap-3 text-xs sm:grid-cols-5">
                <div>
                  <p className="text-gray-400">{translateText("Total donated")}</p>
                  <p className="font-semibold text-gray-900">{formatDigits(formatINR(u.donations?.totalAmount))}</p>
                </div>
                <div>
                  <p className="text-gray-400">{translateText("Donations")}</p>
                  <p className="font-semibold text-gray-900">{formatDigits(formatInt(u.donations?.count))}</p>
                </div>
                <div>
                  <p className="text-gray-400">{translateText("Events")}</p>
                  <p className="font-semibold text-gray-900">{formatDigits(formatInt(u.events?.registrations))}</p>
                </div>
                <div>
                  <p className="text-gray-400">{translateText("Attended")}</p>
                  <p className="font-semibold text-gray-900">{formatDigits(formatInt(u.events?.attended))}</p>
                </div>
                <div>
                  <p className="text-gray-400">{translateText("Campaigns created")}</p>
                  <p className="font-semibold text-gray-900">{formatDigits(formatInt(u.campaigns?.created))}</p>
                </div>
              </div>
              <div className="w-full lg:w-48">
                <p className="text-[11px] uppercase tracking-wide text-gray-400">{translateText("Platform Activity Score")}</p>
                <p className="text-xl font-bold text-gray-900">{formatDigits(formatScore(u.activityScore))}</p>
                <div className="mt-1">
                  <Bar value={num(u.activityScore)} tone={scoreTone(u.activityScore)} height="h-2.5" />
                </div>
              </div>
            </button>
          ))}
        </div>
      )}
    </Card>
  );
}

/* -------------------------------------------------------------------------- */
/*                       SECTION 10 — ATTENTION REQUIRED                      */
/* -------------------------------------------------------------------------- */

function AttentionSection({ users, onOpen }: { users: UserIntel[]; onOpen: (u: UserIntel) => void }) {
  const { formatDigits, t: translateText } = useSuperAdminLanguage();
  const [showAll, setShowAll] = useState(false);

  const flagCounts = useMemo(() => {
    const map = new Map<string, number>();
    users.forEach((u) => (u.attentionFlags ?? []).forEach((f) => map.set(f, (map.get(f) ?? 0) + 1)));
    return Array.from(map.entries()).sort((a, b) => b[1] - a[1]);
  }, [users]);

  const visible = showAll ? users : users.slice(0, 8);

  return (
    <Card className="p-5">
      <SectionHeader
        icon={<FiAlertTriangle className="h-5 w-5" />}
        title={translateText("Attention Required")}
        subtitle={translateText("Users who may require management action")}
        right={<Badge tone={users.length > 0 ? "warn" : "good"}>{formatDigits(formatInt(users.length))} {translateText("users flagged")}</Badge>}
      />
      {users.length === 0 ? (
        <p className="mt-4 rounded-lg bg-emerald-50 p-4 text-sm text-emerald-700">
          {translateText("No users currently require attention.")}</p>
      ) : (
        <>
          <div className="mt-4 flex flex-wrap gap-2">
            {flagCounts.map(([flag, count]) => (
              <span
                key={translateText(flag)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-800"
              >
                {translateText(flag)}
                <span className="rounded bg-amber-200 px-1.5 text-amber-900">{formatDigits(count)}</span>
              </span>
            ))}
          </div>
          <div className="mt-4 grid grid-cols-1 gap-2 lg:grid-cols-2">
            {visible.map((u) => (
              <button
                key={u.id}
                type="button"
                onClick={() => onOpen(u)}
                className="rounded-lg border border-gray-200 bg-white p-3 text-left transition-colors hover:border-amber-300 hover:bg-amber-50/30"
              >
                <div className="flex items-center justify-between gap-2">
                  <EmailCell email={u.email} className="max-w-[260px] text-sm" />
                  <Badge tone={roleTone(u.role)}>{translateText(humanize(u.role))}</Badge>
                </div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {(u.attentionFlags ?? []).map((f) => (
                    <span key={f} className="rounded-md bg-red-50 px-2 py-0.5 text-xs font-medium text-red-700">
                      {f}
                    </span>
                  ))}
                </div>
                <p className="mt-2 text-xs text-gray-500">
                  {translateText("Joined")} {formatDigits(formatDate(u.createdAt))} · <span className="font-medium">{translateText(humanize(u.engagementLevel))}</span>
                  {u.ngo?.name ? ` · ${u.ngo.name.trim()}` : ""}
                </p>
              </button>
            ))}
          </div>
          {users.length > 8 ? (
            <div className="mt-4 text-center">
              <button
                type="button"
                onClick={() => setShowAll((v) => !v)}
                className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50"
              >
                {showAll ? translateText("Show fewer") : translateText("Show all {0} users", users.length)}
              </button>
            </div>
          ) : null}
        </>
      )}
    </Card>
  );
}

/* -------------------------------------------------------------------------- */
/*                          SECTION 11 — OPPORTUNITIES                        */
/* -------------------------------------------------------------------------- */

function OpportunitiesSection({ users, onOpen }: { users: UserIntel[]; onOpen: (u: UserIntel) => void }) {
  const { formatDigits, t: translateText } = useSuperAdminLanguage();
  const groups = useMemo(() => {
    const map = new Map<string, UserIntel[]>();
    users.forEach((u) => (u.opportunities ?? []).forEach((o) => map.set(o, [...(map.get(o) ?? []), u])));
    return Array.from(map.entries()).sort((a, b) => b[1].length - a[1].length);
  }, [users]);

  return (
    <Card className="p-5">
      <SectionHeader
        icon={<FiTrendingUp className="h-5 w-5" />}
        title={translateText("Opportunities")}
        subtitle={translateText("Positive signals management can build on")}
        right={<Badge tone="neutral">{formatDigits(groups.length)} {translateText("opportunity types")}</Badge>}
      />
      {groups.length === 0 ? (
        <EmptyNote>{translateText("No opportunities identified yet.")}</EmptyNote>
      ) : (
        <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-3">
          {groups.map(([opp, list]) => {
            const sorted = [...list].sort((a, b) => num(b.activityScore) - num(a.activityScore));
            return (
              <div key={opp} className="rounded-lg border border-gray-200 p-4">
                <div className="flex items-start justify-between gap-2">
                  <p className="text-sm font-semibold text-gray-900">{opp}</p>
                  <span className="shrink-0 rounded-md bg-red-600 px-2 py-0.5 text-xs font-bold text-white">
                    {formatDigits(list.length)}
                  </span>
                </div>
                <div className="mt-3 space-y-1.5">
                  {sorted.slice(0, 4).map((u) => (
                    <button
                      key={u.id}
                      type="button"
                      onClick={() => onOpen(u)}
                      className="flex w-full items-center justify-between gap-2 rounded-md bg-gray-50 px-2.5 py-1.5 text-left text-xs transition-colors hover:bg-red-50"
                    >
                      <span className="truncate text-gray-700" title={u.email}>
                        {u.email}
                      </span>
                      <span className="shrink-0 font-semibold text-gray-900">{formatDigits(Math.round(num(u.activityScore)))}</span>
                    </button>
                  ))}
                  {list.length > 4 ? (
                    <p className="pt-1 text-xs text-gray-400">+{formatDigits(list.length - 4)} {translateText("more users")}</p>
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </Card>
  );
}

/* -------------------------------------------------------------------------- */
/*                      SECTION 12 — FULL USER INTELLIGENCE                   */
/* -------------------------------------------------------------------------- */

type SortKey = "score" | "totalDonated" | "donationCount" | "attendance" | "campaignsCreated" | "created";
type TypeFilter = "all" | "donors" | "volunteers" | "ngo";

const PAGE_SIZE = 15;

function UserTable({
  users,
  roleKeys,
  engagementKeys,
  onOpen,
}: {
  users: UserIntel[];
  roleKeys: string[];
  engagementKeys: string[];
  onOpen: (u: UserIntel) => void;
}) {
  const { formatDigits, t: translateText } = useSuperAdminLanguage();
  const [query, setQuery] = useState("");
  const [engagement, setEngagement] = useState("ALL");
  const [role, setRole] = useState("ALL");
  const [type, setType] = useState<TypeFilter>("all");
  const [sortKey, setSortKey] = useState<SortKey>("score");
  const [page, setPage] = useState(1);

  useEffect(() => {
    setPage(1);
  }, [query, engagement, role, type, sortKey]);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = users.filter((u) => {
      if (q) {
        const hay = `${u.email} ${u.role ?? ""} ${u.ngo?.name ?? ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (engagement !== "ALL" && u.engagementLevel !== engagement) return false;
      if (role !== "ALL" && u.role !== role) return false;
      if (type === "donors" && !isDonor(u)) return false;
      if (type === "volunteers" && !isVolunteer(u)) return false;
      if (type === "ngo" && !isNgoUser(u)) return false;
      return true;
    });
    const sorted = [...filtered];
    sorted.sort((a, b) => {
      switch (sortKey) {
        case "totalDonated":
          return num(b.donations?.totalAmount) - num(a.donations?.totalAmount);
        case "donationCount":
          return num(b.donations?.count) - num(a.donations?.count);
        case "attendance":
          return num(b.events?.attended) - num(a.events?.attended);
        case "campaignsCreated":
          return num(b.campaigns?.created) - num(a.campaigns?.created);
        case "created":
          return new Date(b.createdAt ?? 0).getTime() - new Date(a.createdAt ?? 0).getTime();
        default:
          return num(b.activityScore) - num(a.activityScore);
      }
    });
    return sorted;
  }, [users, query, engagement, role, type, sortKey]);

  const totalPages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pageRows = rows.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  const chip = (active: boolean) =>
    `min-h-8 whitespace-nowrap rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-red-500 ${
      active ? "bg-gray-950 text-white" : "text-gray-600 hover:bg-white hover:text-gray-900"
    }`;

  const selectCls =
    "min-h-10 min-w-0 w-full rounded-lg border border-gray-200 bg-white px-3 text-sm text-gray-900 focus:border-red-500 focus:outline-none focus:ring-1 focus:ring-red-500 sm:w-auto";

  return (
    <Card className="p-5">
      <SectionHeader
        icon={<FiUsers className="h-5 w-5" />}
        title={translateText("User directory")}
        subtitle={translateText("{0} of {1} users", formatDigits(formatInt(rows.length)), formatDigits(formatInt(users.length)))}
      />

      <div className="mt-4 grid gap-2 rounded-xl border border-gray-100 bg-gray-50/80 p-2 md:flex md:flex-wrap md:items-center md:justify-between">
        <div className="relative min-w-0 md:flex-1 md:basis-64">
          <FiSearch className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-gray-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={translateText("Search email, role or NGO")}
            aria-label={translateText("Search users")}
            className="min-h-10 w-full rounded-lg border border-gray-200 bg-white py-2 pl-9 pr-3 text-sm text-gray-900 placeholder-gray-500 focus:border-red-500 focus:outline-none focus:ring-1 focus:ring-red-500"
          />
        </div>
        <div className="grid gap-2 sm:flex sm:flex-wrap sm:items-center">
          <select value={role} onChange={(e) => setRole(e.target.value)} className={selectCls} aria-label={translateText("Filter by role")}>
            <option value="ALL">{translateText("All roles")}</option>
            {roleKeys.map((r) => (
              <option key={r} value={r}>
                {translateText(humanize(r))}
              </option>
            ))}
          </select>
          <select
            value={sortKey}
            onChange={(e) => setSortKey(e.target.value as SortKey)}
            className={selectCls}
            aria-label={translateText("Sort users")}
          >
            <option value="score">{translateText("Sort: Activity score")}</option>
            <option value="totalDonated">{translateText("Sort: Total donated")}</option>
            <option value="donationCount">{translateText("Sort: Donation count")}</option>
            <option value="attendance">{translateText("Sort: Event attendance")}</option>
            <option value="campaignsCreated">{translateText("Sort: Campaigns created")}</option>
            <option value="created">{translateText("Sort: Created date")}</option>
          </select>
        </div>
      </div>

      <div className="mt-3 flex flex-col gap-2 xl:flex-row xl:items-center xl:justify-between">
        <div role="group" aria-label={translateText("Engagement filters")} className="flex flex-wrap gap-1 rounded-lg bg-gray-100 p-1">
          <button type="button" aria-pressed={engagement === "ALL"} onClick={() => setEngagement("ALL")} className={chip(engagement === "ALL")}>
            {translateText("All")}</button>
          {engagementKeys.map((k) => (
            <button key={k} type="button" aria-pressed={engagement === k} onClick={() => setEngagement(k)} className={chip(engagement === k)}>
              {translateText(humanize(k))}
            </button>
          ))}
        </div>
        <div role="group" aria-label={translateText("User type filters")} className="flex flex-wrap gap-1 rounded-lg bg-gray-100 p-1">
          {(
            [
              ["all", translateText("All users")],
              ["donors", translateText("Donors")],
              ["volunteers", translateText("Volunteers")],
              ["ngo", translateText("NGO users")],
            ] as [TypeFilter, string][]
          ).map(([k, label]) => (
            <button key={k} type="button" aria-pressed={type === k} onClick={() => setType(k)} className={chip(type === k)}>
              {translateText(label)}
            </button>
          ))}
        </div>
      </div>

      {pageRows.length === 0 && (
        <p role="status" className="mt-4 flex items-center justify-center gap-2 rounded-xl border border-dashed border-gray-200 bg-gray-50 px-4 py-8 text-center text-sm text-gray-600">
          <FiSearch aria-hidden="true" className="size-4 shrink-0 text-red-600" />
          {translateText("No users match your filters.")}</p>
      )}
      <div
        role="region"
        aria-label={translateText("User directory results")}
        tabIndex={0}
        hidden={pageRows.length === 0}
        className="mt-4 overflow-x-auto rounded-xl border border-gray-200 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-red-500"
      >
        <table className="w-full min-w-[1500px] text-sm">
          <thead className="bg-gray-100/80">
            <tr className="text-left text-xs uppercase tracking-wide text-gray-500">
              <th className="px-4 py-3 font-medium">{translateText("User")}</th>
              <th className="px-4 py-3 font-medium">{translateText("Role")}</th>
              <th className="px-4 py-3 font-medium">{translateText("Created")}</th>
              <th className="px-4 py-3 font-medium">{translateText("Engagement")}</th>
              <th className="min-w-[130px] px-4 py-3 font-medium">{translateText("Activity score")}</th>
              <th className="px-4 py-3 text-right font-medium">{translateText("Donations")}</th>
              <th className="px-4 py-3 text-right font-medium">{translateText("Total donated")}</th>
              <th className="px-4 py-3 text-right font-medium">{translateText("Average")}</th>
              <th className="px-4 py-3 text-right font-medium">{translateText("Largest")}</th>
              <th className="px-4 py-3 text-right font-medium">{translateText("Campaigns supported")}</th>
              <th className="px-4 py-3 text-right font-medium">{translateText("Event regs")}</th>
              <th className="px-4 py-3 text-right font-medium">{translateText("Attended")}</th>
              <th className="px-4 py-3 text-right font-medium">{translateText("Campaigns created")}</th>
              <th className="px-4 py-3 font-medium">NGO</th>
              <th className="px-4 py-3 font-medium">{translateText("Attention")}</th>
              <th className="px-4 py-3 font-medium">{translateText("Opportunities")}</th>
            </tr>
          </thead>
          <tbody>
            {pageRows.map((u) => {
              const flags = (u.attentionFlags ?? []).length;
              const opps = (u.opportunities ?? []).length;
              return (
                <tr
                  key={u.id}
                  onClick={() => onOpen(u)}
                  className="cursor-pointer border-t border-gray-100 transition-colors even:bg-gray-50/50 hover:bg-red-50/60 focus-within:bg-red-50/60"
                >
                  <td className="px-4 py-3">
                    <button
                      type="button"
                      onClick={(event) => { event.stopPropagation(); onOpen(u); }}
                      className="rounded text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-500"
                    >
                      <EmailCell email={u.email} className="max-w-[224px]" />
                    </button>
                  </td>
                  <td className="px-4 py-3">
                    <Badge tone={roleTone(u.role)}>{translateText(humanize(u.role))}</Badge>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-gray-600">{formatDigits(formatDate(u.createdAt))}</td>
                  <td className="px-4 py-3">
                    <EngagementBadge level={u.engagementLevel} />
                  </td>
                  <td className="px-4 py-3">
                    <ScoreBar score={u.activityScore} />
                  </td>
                  <td className="px-4 py-3 text-right text-gray-700">{formatDigits(formatInt(u.donations?.count))}</td>
                  <td className="whitespace-nowrap px-4 py-3 text-right font-medium text-gray-900">
                    {formatDigits(formatINR(u.donations?.totalAmount))}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-right text-gray-700">
                    {formatDigits(formatINR(u.donations?.averageAmount))}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-right text-gray-700">
                    {formatDigits(formatINR(u.donations?.largestAmount))}
                  </td>
                  <td className="px-4 py-3 text-right text-gray-700">{formatDigits(formatInt(u.donations?.uniqueCampaigns))}</td>
                  <td className="px-4 py-3 text-right text-gray-700">{formatDigits(formatInt(u.events?.registrations))}</td>
                  <td className="px-4 py-3 text-right text-gray-700">{formatDigits(formatInt(u.events?.attended))}</td>
                  <td className="px-4 py-3 text-right text-gray-700">{formatDigits(formatInt(u.campaigns?.created))}</td>
                  <td className="max-w-[160px] truncate px-4 py-3 text-gray-700">
                    {u.ngo?.name?.trim() || "—"}
                  </td>
                  <td className="px-4 py-3">
                    {flags > 0 ? (
                      <Badge tone="warn">
                        {formatDigits(flags)} {translateText("flag")}{flags > 1 ? "s" : ""}
                      </Badge>
                    ) : (
                      <span className="text-xs text-gray-400">—</span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    {opps > 0 ? (
                      <Badge tone="good">
                        {formatDigits(opps)} {translateText("found")}</Badge>
                    ) : (
                      <span className="text-xs text-gray-400">—</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="mt-4 flex flex-col items-center justify-between gap-3 sm:flex-row">
        <p className="text-sm text-gray-500">
          {translateText("Page")} {formatDigits(currentPage)} {translateText("of")} {formatDigits(totalPages)}
        </p>
        <div className="flex gap-2">
          <button
            type="button"
            disabled={currentPage <= 1}
            onClick={() => setPage(currentPage - 1)}
            className="rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {translateText("Previous")}</button>
          <button
            type="button"
            disabled={currentPage >= totalPages}
            onClick={() => setPage(currentPage + 1)}
            className="rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {translateText("Next")}</button>
        </div>
      </div>
    </Card>
  );
}

/* -------------------------------------------------------------------------- */
/*                               USER DETAIL MODAL                            */
/* -------------------------------------------------------------------------- */

function CheckRow({ ok, label }: { ok: boolean | null | undefined; label: string }) {
  const { t: translateText } = useSuperAdminLanguage();
  return (
    <div className="flex items-center gap-1.5 text-sm text-gray-700">
      {ok ? <FiCheckCircle className="h-4 w-4 text-emerald-600" /> : <FiXCircle className="h-4 w-4 text-red-400" />}
      <span>{translateText(label)}</span>
    </div>
  );
}

function DetailModal({ user, onClose }: { user: UserIntel; onClose: () => void }) {
  const { formatDigits, t: translateText } = useSuperAdminLanguage();
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const d = user.donations;
  const e = user.events;
  const c = user.campaigns;
  const flags = user.attentionFlags ?? [];
  const opps = user.opportunities ?? [];

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 sm:items-center sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={translateText("User intelligence profile")}
      onClick={onClose}
    >
      <div
        className="max-h-[92vh] w-full max-w-4xl overflow-y-auto rounded-t-2xl bg-white shadow-xl sm:rounded-2xl"
        onClick={(ev) => ev.stopPropagation()}
      >
        <div className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-gray-200 bg-white p-5">
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-wider text-red-600">{translateText("User Intelligence Profile")}</p>
            <h3 className="mt-0.5 truncate text-lg font-semibold text-gray-900" title={user.email}>
              {user.email}
            </h3>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <Badge tone={roleTone(user.role)}>{translateText(humanize(user.role))}</Badge>
              <EngagementBadge level={user.engagementLevel} />
              <span className="text-xs text-gray-500">{translateText("Joined")} {formatDigits(formatDate(user.createdAt))}</span>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-gray-500 transition-colors hover:bg-gray-100 hover:text-gray-900"
            aria-label={translateText("Close")}
          >
            <FiX className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-6 p-5">
          <div className="rounded-xl border border-red-100 bg-red-50/40 p-4">
            <p className="text-xs font-medium uppercase tracking-wide text-gray-500">{translateText("Platform Activity Score")}</p>
            <p className="mt-1 text-3xl font-bold text-gray-900">{formatDigits(formatScore(user.activityScore))}</p>
            <div className="mt-2">
              <Bar value={num(user.activityScore)} tone={scoreTone(user.activityScore)} height="h-2.5" />
            </div>
          </div>

          <div>
            <p className="mb-3 text-sm font-semibold text-gray-900">{translateText("Donation Intelligence")}</p>
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
              <Stat label={translateText("Donations")} value={formatDigits(formatInt(d?.count))} />
              <Stat label={translateText("Total amount")} value={formatDigits(formatINR(d?.totalAmount))} tone="brand" />
              <Stat label={translateText("Average")} value={formatDigits(formatINR(d?.averageAmount))} />
              <Stat label={translateText("Largest")} value={formatDigits(formatINR(d?.largestAmount))} />
              <Stat label={translateText("Unique campaigns")} value={formatDigits(formatInt(d?.uniqueCampaigns))} />
              <Stat label={translateText("Last 30 days")} value={formatDigits(formatINR(d?.last30DaysAmount))} hint={translateText("{0} donations", formatDigits(formatInt(d?.last30DaysCount)))} />
              <Stat label={translateText("Last 90 days")} value={formatDigits(formatINR(d?.last90DaysAmount))} hint={translateText("{0} donations", formatDigits(formatInt(d?.last90DaysCount)))} />
              <Stat label={translateText("High-value donations")} value={formatDigits(formatInt(d?.highValueCount))} />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <div>
              <p className="mb-3 text-sm font-semibold text-gray-900">{translateText("Event Intelligence")}</p>
              <div className="grid grid-cols-2 gap-3">
                <Stat label={translateText("Registrations")} value={formatDigits(formatInt(e?.registrations))} />
                <Stat label={translateText("Attended")} value={formatDigits(formatInt(e?.attended))} />
                <Stat label={translateText("Last 30 days")} value={formatDigits(formatInt(e?.last30Days))} />
                <div className="rounded-lg border border-gray-100 bg-gray-50 p-4">
                  <p className="text-xs font-medium uppercase tracking-wide text-gray-500">{translateText("Attendance rate")}</p>
                  <p className="mt-1 text-xl font-semibold text-gray-900">{formatDigits(formatPct(e?.attendanceRate))}</p>
                  <div className="mt-2">
                    <Bar value={num(e?.attendanceRate)} tone="good" />
                  </div>
                </div>
              </div>
            </div>
            <div>
              <p className="mb-3 text-sm font-semibold text-gray-900">{translateText("Campaign Intelligence")}</p>
              <div className="grid grid-cols-2 gap-3">
                <Stat label={translateText("Created")} value={formatDigits(formatInt(c?.created))} />
                <Stat label={translateText("Approved")} value={formatDigits(formatInt(c?.approved))} tone="good" />
              </div>
              <div className="mt-3 rounded-lg border border-gray-100 bg-gray-50 p-4">
                <p className="text-xs font-medium uppercase tracking-wide text-gray-500">{translateText("Approval rate")}</p>
                <p className="mt-1 text-xl font-semibold text-gray-900">
                  {num(c?.created) > 0 ? formatDigits(formatPct((num(c?.approved) / num(c?.created)) * 100)) : "—"}
                </p>
                <div className="mt-2">
                  <Bar value={num(c?.created) > 0 ? (num(c?.approved) / num(c?.created)) * 100 : 0} tone="brand" />
                </div>
              </div>
            </div>
          </div>

          {user.ngo ? (
            <div>
              <p className="mb-3 text-sm font-semibold text-gray-900">NGO</p>
              <div className="rounded-lg border border-gray-200 p-4">
                <p className="text-base font-semibold text-gray-900">{user.ngo.name?.trim() || translateText("Unnamed NGO")}</p>
                <p className="text-xs text-gray-500">{translateText("Registered")} {formatDigits(formatDate(user.ngo.createdAt))}</p>
                <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
                  <div className="flex items-center gap-2 text-sm text-gray-700">
                    <span className="text-gray-500">{translateText("Status:")}</span>
                    <Badge tone={user.ngo.status === "VERIFIED" ? "good" : "warn"}>{translateText(humanize(user.ngo.status))}</Badge>
                  </div>
                  <CheckRow ok={user.ngo.isVerified} label={translateText("Verified")} />
                  <CheckRow ok={user.ngo.canReceiveDonations} label={translateText("Can receive donations")} />
                </div>
              </div>
            </div>
          ) : null}

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <div>
              <p className="mb-2 flex items-center gap-1.5 text-sm font-semibold text-gray-900">
                <FiAlertTriangle className="h-4 w-4 text-red-600" /> {translateText("Attention")}</p>
              {flags.length > 0 ? (
                <ul className="space-y-1.5">
                  {flags.map((f) => (
                    <li key={f} className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
                      {f}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="rounded-md bg-gray-50 px-3 py-2 text-sm text-gray-500">{translateText("No attention flags.")}</p>
              )}
            </div>
            <div>
              <p className="mb-2 flex items-center gap-1.5 text-sm font-semibold text-gray-900">
                <FiTrendingUp className="h-4 w-4 text-red-600" /> {translateText("Opportunities")}</p>
              {opps.length > 0 ? (
                <ul className="space-y-1.5">
                  {opps.map((o) => (
                    <li key={translateText(o)} className="rounded-md bg-gray-50 px-3 py-2 text-sm text-gray-700">
                      {translateText(o)}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="rounded-md bg-gray-50 px-3 py-2 text-sm text-gray-500">{translateText("No opportunities identified.")}</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*                                    PAGE                                    */
/* -------------------------------------------------------------------------- */

export default function UserIntelligencePage() {
  const { formatDigits, t: translateText } = useSuperAdminLanguage();
  const [data, setData] = useState<InsightsData | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [error, setError] = useState<boolean>(false);
  const [selected, setSelected] = useState<UserIntel | null>(null);

  const load = useCallback(async (isRefresh: boolean) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError(false);
    try {
      const res: unknown = await getUserInsights();
      const parsed = extractInsights(res);
      if (!parsed) throw new Error("Unexpected User Insights response shape");
      setData(parsed);
    } catch (err) {
      console.error("User Insights fetch failed:", err);
      setError(true);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void load(false);
  }, [load]);

  const closeModal = useCallback(() => setSelected(null), []);
  const openUser = useCallback((u: UserIntel) => setSelected(u), []);

  const users = useMemo<UserIntel[]>(() => data?.userIntelligence ?? [], [data]);
  const roles = useMemo<Record<string, number>>(() => data?.roleDistribution ?? {}, [data]);
  const engagement = useMemo<Record<string, number>>(() => data?.engagementDistribution ?? {}, [data]);

  const roleKeys = useMemo(
    () => Object.keys(roles).sort((a, b) => num(roles[b]) - num(roles[a])),
    [roles]
  );
  const engagementKeys = useMemo(() => sortEngagementKeys(Object.keys(engagement)), [engagement]);

  const summary: ExecutiveSummary = data?.executiveSummary ?? {};
  const isEmpty = !!data && users.length === 0 && num(summary.totalUsers) === 0;

  return (
    <div className="min-h-full w-full min-w-0 bg-gray-50">
      <div className="mx-auto w-full max-w-[1640px] space-y-4 pb-8 sm:space-y-5 sm:pb-10">
        <header className="relative isolate overflow-hidden rounded-2xl border border-[#26232c] bg-[#101019] text-white shadow-[0_14px_34px_-22px_rgba(15,15,23,0.85)] sm:rounded-3xl">
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top_right,rgba(205,15,36,0.27),transparent_62%)]" />
          <div className="relative flex flex-col gap-5 px-4 py-5 sm:px-6 sm:py-6 lg:gap-4 xl:flex-row xl:items-center xl:justify-between xl:px-7">
            <div className="flex min-w-0 items-start gap-3 sm:gap-4">
              <span aria-hidden="true" className="grid size-10 shrink-0 place-items-center rounded-xl bg-red-600 text-white shadow-[0_8px_20px_-10px_#ef4444] sm:size-12">
                <FiUsers className="size-5 sm:size-6" />
              </span>
              <div className="min-w-0">
                <h1 className="text-2xl font-bold leading-tight tracking-tight sm:text-3xl xl:text-4xl">{translateText("User Intelligence")}</h1>
                <p className="mt-1.5 max-w-lg text-sm leading-relaxed text-gray-300">
                  {translateText("Track engagement, giving, and participation across YOYO Foundation.")}</p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2 sm:gap-3">
              {data?.generatedAt && (
                <p className="w-full text-xs leading-snug text-gray-300 sm:w-auto">
                  {translateText("Last updated")}<time dateTime={data.generatedAt} className="block font-medium text-white">{formatDigits(formatDateTime(data.generatedAt))}</time>
                </p>
              )}
              {data && !isEmpty && (
                <a
                  href="#user-directory"
                  className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-white/20 bg-white/5 px-3 text-sm font-semibold text-white transition-colors hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-300"
                >
                  {translateText("Directory")} <FiArrowDown aria-hidden="true" className="size-3.5" />
                </a>
              )}
              <button
                type="button"
                onClick={() => void load(true)}
                disabled={loading || refreshing}
                className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-red-600 px-3 text-sm font-semibold text-white transition-colors hover:bg-red-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-300 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <FiRefreshCw aria-hidden="true" className={`size-4 ${refreshing ? "animate-spin motion-reduce:animate-none" : ""}`} />
                {refreshing ? translateText("Refreshing") : translateText("Refresh")}
              </button>
            </div>
          </div>
          {data && !isEmpty ? <PrimaryMetrics summary={summary} /> : null}
        </header>

        {loading ? (
          <DashboardSkeleton />
        ) : error && !data ? (
          <ErrorState onRetry={() => void load(false)} />
        ) : !data || isEmpty ? (
          <EmptyState onRefresh={() => void load(true)} />
        ) : (
          <>
            {error ? (
              <div className="flex items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                <span>{translateText("Unable to refresh. Showing previously loaded data.")}</span>
                <button
                  type="button"
                  onClick={() => void load(true)}
                  className="font-semibold underline underline-offset-2"
                >
                  {translateText("Retry")}</button>
              </div>
            ) : null}

            <ExecutiveSummarySection s={summary} />

            <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
              <SegmentationSection seg={data.userSegments ?? {}} />
              <RoleSection roles={roles} />
            </div>

            <EngagementSection dist={engagement} activeUsers={summary.activeUsers} />

            <DonorSection donor={data.donorIntelligence ?? {}} onOpen={openUser} />

            <HighValueSection list={data.donorIntelligence?.highValueDonorsList ?? []} onOpen={openUser} />

            <VolunteerSection vol={data.volunteerIntelligence ?? {}} onOpen={openUser} />

            <NgoSection ngoIntel={data.ngoUserIntelligence ?? {}} onOpen={openUser} />

            <TopEngagedSection users={data.topEngagedUsers ?? []} onOpen={openUser} />

            <AttentionSection users={data.attentionRequired ?? []} onOpen={openUser} />

            <OpportunitiesSection users={users} onOpen={openUser} />

            <section id="user-directory" aria-label={translateText("User directory")} className="scroll-mt-2">
              <UserTable users={users} roleKeys={roleKeys} engagementKeys={engagementKeys} onOpen={openUser} />
            </section>
          </>
        )}
      </div>

      {selected ? <DetailModal user={selected} onClose={closeModal} /> : null}
    </div>
  );
}