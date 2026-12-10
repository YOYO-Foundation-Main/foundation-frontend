import type { ReportingPeriod, WindowRange } from "./organisation.types";

export type ManagementReportId = "funding-risk" | "event-participation" | "support-performance";

interface ReportPage<Row> {
  period: ReportingPeriod;
  view: string;
  generatedAt: string;
  timeZone: string;
  windows: { current: WindowRange; previous: WindowRange };
  page: number;
  pageSize: number;
  totalRows: number;
  hasNext: boolean;
  capped: boolean;
  rows: Row[];
}

interface FundingRow {
  id: number;
  title: string;
  endDate: string | null;
  goal: number;
  raised: number;
  gap: number;
  currentPayments: number;
  previousPayments: number;
  currentContributions: number;
  previousContributions: number;
  endingShort: boolean;
  quiet: boolean;
}

interface FundingReport extends ReportPage<FundingRow> {
  report: "funding-risk";
  summary: {
    open: number;
    endingShort: number;
    quiet: number;
    currentContributions: number;
    previousContributions: number;
    topThreeShare: number | null;
  };
}

interface Attendance {
  registrations: number;
  present: number;
  absent: number;
  unmarked: number;
  attendanceRate: number | null;
  markingRate: number | null;
}

interface AttendanceSummary extends Attendance {
  events: number;
  uniqueAttendees: number;
  repeatAttendees: number;
}

interface EventRow extends Attendance {
  id: number;
  title: string;
  eventAt: string;
  capacity: number;
  capacityFill: number | null;
}

interface EventReport extends ReportPage<EventRow> {
  report: "event-participation";
  current: AttendanceSummary;
  previous: AttendanceSummary;
}

interface SupportSummary {
  opened: number;
  replied: number;
  observed24h: number;
  within24h: number;
  replyWithin24hRate: number | null;
  medianFirstReplyHours: number | null;
  resolved: number;
}

interface SupportRow {
  id: number;
  createdAt: string;
  ageHours: number;
  firstReplyHours: number | null;
  over24h: boolean;
}

interface SupportReport extends ReportPage<SupportRow> {
  report: "support-performance";
  current: SupportSummary;
  previous: SupportSummary;
  backlog: { open: number; unanswered: number; unanswered24h: number };
}

export type ManagementReport = FundingReport | EventReport | SupportReport;