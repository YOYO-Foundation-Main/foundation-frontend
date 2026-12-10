import { getIntelligence } from "./organisation.api";
import type { ManagementReport, ManagementReportId } from "../types/management.types";
import type { ReportingPeriod } from "../types/organisation.types";

export function getManagementReport(
  report: ManagementReportId, period: ReportingPeriod, view: string, page: number, signal: AbortSignal,
) {
  return getIntelligence<ManagementReport>(`/management/${report}`, new URLSearchParams({ period, view, page: String(page) }), signal);
}
