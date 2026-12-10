export const reportingPeriods = [
  { value: "day", label: "Today" },
  { value: "week", label: "This week" },
  { value: "month", label: "This month" },
  { value: "quarter", label: "This quarter" },
  { value: "year", label: "This year" },
] as const;

export type ReportingPeriod = (typeof reportingPeriods)[number]["value"];

export interface WindowRange {
  from: string;
  toExclusive: string;
}

export interface PerformanceMeasures {
  gross: number | null;
  knownGross: number;
  contributions: number;
  tips: number;
  successful: number;
  failed: number;
  pending: number;
  failedRate: number | null;
  missingGross: number;
  amountExceptions: number;
  linkedDonors: number;
  repeatDonors: number;
  repeatDonorRate: number | null;
  linkageRate: number | null;
  engagedAccounts: number;
  newAccounts: number;
  campaignsSubmitted: number;
  eventRegistrations: number;
  ngoApplications: number;
  volunteerApplications: number;
}

export interface QueueSummary {
  key: string;
  label: string;
  total: number;
  under7: number;
  from7to29: number;
  over30: number;
  oldestAt: string | null;
}

interface Completion {
  completed: number;
  medianHours: number | null;
}

export interface OrganisationReport {
  period: ReportingPeriod;
  generatedAt: string;
  timeZone: string;
  windows: { current: WindowRange; previous: WindowRange; elapsedMs: number };
  current: PerformanceMeasures;
  previous: PerformanceMeasures;
  change: Partial<Record<keyof PerformanceMeasures, number | null>>;
  snapshot: { totalPublicAccounts: number; enabledPublicAccounts: number; verifiedNgos: number };
  retention: { priorDonors: number; retained: number; rate: number | null; currentOnly: number };
  queues: QueueSummary[];
  completions: { key: string; label: string; current: Completion; previous: Completion }[];
  trend: { startsAt: string; gross: number | null }[];
  causes: { id: number; label: string; contributions: number; successfulPayments: number; share: number | null }[];
  recommendations: {
    id: string;
    kind: "recorded" | "signal";
    title: string;
    evidence: string;
    action: string;
    impact: string;
    destination: "finance" | "backlog" | "users";
  }[];
}

export interface QueuePage {
  queue: string;
  label: string;
  page: number;
  hasNext: boolean;
  truncated: boolean;
  records: { id: string; createdAt: string; ageDays: number }[];
}
