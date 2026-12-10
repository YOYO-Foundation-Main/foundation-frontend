import type { OrganisationReport, QueuePage, ReportingPeriod } from "../types/organisation.types";

const endpoint = `${process.env.NEXT_PUBLIC_API_BASE_URL}/api/admin/finance`;

export async function getIntelligence<T>(path: string, query: URLSearchParams, signal: AbortSignal): Promise<T> {
  const response = await fetch(`${endpoint}${path}?${query}`, {
    credentials: "include",
    cache: "no-store",
    signal,
  });

  if (response.status === 401 || response.status === 403) {
    throw new Error("Sign in with a Super Admin account to view this report.");
  }

  if (!response.ok) throw new Error("The report is temporarily unavailable. Try again.");
  const body: { success: boolean; data?: T } = await response.json();
  if (!body.success || !body.data) throw new Error("The server did not return a report.");
  return body.data;
}

export function getOrganisationReport(period: ReportingPeriod, signal: AbortSignal) {
  return getIntelligence<OrganisationReport>("/organisation-intelligence", new URLSearchParams({ period }), signal);
}

export function getOrganisationQueue(queue: string, page: number, signal: AbortSignal) {
  return getIntelligence<QueuePage>("/organisation-intelligence/queue", new URLSearchParams({ queue, page: String(page) }), signal);
}
