"use client";
import { useSuperAdminLanguage } from "@/features/super-admin/i18n/locale";

import { useEffect, useState } from "react";
import { RevenueTrendItem } from "@/features/super-admin/types/finance.types";
import { getRevenueTrend } from "@/features/super-admin/api/finance.api";
import { Loader2, TrendingUp, IndianRupee, HeartHandshake, BarChart3 } from "lucide-react";

const monthKeys = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export default function RevenueTrendPage() {
  const { locale, t: translateText } = useSuperAdminLanguage();
  const fmt = (n: number) => n.toLocaleString(locale);
  const formatter = new Intl.DateTimeFormat(locale, { month: "short", timeZone: "UTC" });
  const monthLabel = (value: string) => {
    const index = monthKeys.indexOf(value);
    return index < 0 ? value : formatter.format(new Date(Date.UTC(2020, index, 1)));
  };
  const [data, setData] = useState<RevenueTrendItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeMonth, setActiveMonth] = useState<string | null>(null);

  const loadRevenueTrend = async () => {
    try {
      setLoading(true);
      const res = await getRevenueTrend();
      setData(res.data);
    } catch (err: any) {
      console.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRevenueTrend();
  }, []);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-[70vh] gap-3">
        <Loader2 className="h-9 w-9 animate-spin text-red-600" />
        <p className="text-sm text-gray-400">{translateText("Loading revenue trend…")}</p>
      </div>
    );
  }

  const activeData = data;
  const maxDonation = Math.max(...activeData.map((d) => d.donationAmount), 1);
  const maxRevenue = Math.max(...activeData.map((d) => d.totalRevenue), 1);
  const maxBar = Math.max(maxDonation, maxRevenue);

  const totalDonationAmount = data.reduce((s, d) => s + d.donationAmount, 0);
  const totalRevenue = data.reduce((s, d) => s + d.totalRevenue, 0);
  const totalTips = data.reduce((s, d) => s + d.platformTips, 0);
  const totalDonations = data.reduce((s, d) => s + d.donations, 0);
  const activeMonths = data.filter((d) => d.donations > 0).length;

  const selected = activeMonth ? data.find((d) => d.month === activeMonth) : null;

  return (
    <div className="max-w-8xl mx-auto space-y-6 pb-10">

      {/* Header */}
      <div>
        <p className="text-xs font-semibold tracking-widest uppercase text-red-500 mb-1">{translateText("Analytics")}</p>
        <h1 className="text-2xl font-extrabold text-gray-900">{translateText("Revenue Trend")}</h1>
        <p className="text-sm text-gray-500 mt-1">{translateText("Monthly breakdown of donations, tips, and revenue across the year.")}</p>
      </div>

      {/* Summary KPI strip */}
      <div className="grid grid-cols-1 min-[360px]:grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">
        {[
          { label: translateText("Gross Donations"), value: `₹${fmt(totalDonationAmount)}`, icon: IndianRupee, bg: "bg-red-50", color: "text-red-600" },
          { label: translateText("Total Revenue"), value: `₹${fmt(totalRevenue)}`, icon: TrendingUp, bg: "bg-green-50", color: "text-green-600" },
          { label: translateText("Platform Tips"), value: `₹${fmt(totalTips)}`, icon: HeartHandshake, bg: "bg-purple-50", color: "text-purple-600" },
          { label: translateText("Total Transactions"), value: fmt(totalDonations), icon: BarChart3, bg: "bg-blue-50", color: "text-blue-600" },
        ].map(({ label, value, icon: Icon, bg, color }) => (
          <div key={label} className="flex min-w-0 flex-col gap-2 rounded-2xl border border-gray-100 bg-white p-3 shadow-sm sm:flex-row sm:items-center sm:gap-3 sm:p-4">
            <div className={`w-10 h-10 rounded-xl ${bg} flex items-center justify-center shrink-0`}>
              <Icon className={`h-5 w-5 ${color}`} />
            </div>
            <div>
              <p className="text-xs text-gray-400 font-medium leading-tight">{translateText(label)}</p>
              <p className="mt-0.5 break-words text-lg font-extrabold leading-tight text-gray-900">{value}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Chart card */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-3 sm:p-6">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-gray-900">{translateText("Monthly Breakdown")}</h2>
            <p className="text-xs text-gray-400 mt-0.5">{fmt(activeMonths)} {translateText("active months this year")}</p>
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs font-medium text-gray-500">
            <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-sm bg-red-500 inline-block" />{translateText("Donations")}</span>
            <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-sm bg-emerald-500 inline-block" />{translateText("Revenue")}</span>
            <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-sm bg-purple-400 inline-block" />{translateText("Tips")}</span>
          </div>
        </div>

        {/* Bar chart */}
        <div className="grid h-48 auto-cols-[minmax(2.2rem,1fr)] grid-flow-col items-end gap-2 overflow-x-auto px-1">
          {data.map((item) => {
            const isActive = activeMonth === item.month;
            const isEmpty = item.donationAmount === 0 && item.totalRevenue === 0;
            const donationH = isEmpty ? 0 : Math.max((item.donationAmount / maxBar) * 100, 2);
            const revenueH = isEmpty ? 0 : Math.max((item.totalRevenue / maxBar) * 100, item.totalRevenue > 0 ? 2 : 0);
            const tipsH = isEmpty ? 0 : Math.max((item.platformTips / maxBar) * 100, item.platformTips > 0 ? 2 : 0);

            return (
              <button
                key={item.month}
                type="button"
                aria-pressed={isActive}
                aria-controls="revenue-month-details"
                onClick={() => setActiveMonth(isActive ? null : item.month)}
                className="group flex min-w-0 flex-1 flex-col items-center gap-1 rounded-sm focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-red-600"
              >
                <div className="w-full flex items-end justify-center gap-0.5 h-40">
                  {/* Donation bar */}
                  <div
                    className={`flex-1 rounded-t-lg transition-all duration-300 ${isActive ? "bg-red-600" : "bg-red-400 group-hover:bg-red-500"}`}
                    style={{ height: `${donationH}%`, minHeight: isEmpty ? "0px" : "4px" }}
                  />
                  {/* Revenue bar */}
                  <div
                    className={`flex-1 rounded-t-lg transition-all duration-300 ${isActive ? "bg-emerald-600" : "bg-emerald-400 group-hover:bg-emerald-500"}`}
                    style={{ height: `${revenueH}%`, minHeight: isEmpty ? "0px" : "0px" }}
                  />
                  {/* Tips bar */}
                  <div
                    className={`flex-1 rounded-t-lg transition-all duration-300 ${isActive ? "bg-purple-600" : "bg-purple-300 group-hover:bg-purple-400"}`}
                    style={{ height: `${tipsH}%`, minHeight: isEmpty ? "0px" : "0px" }}
                  />
                </div>
                <span className={`text-[11px] font-semibold transition-colors ${isActive ? "text-red-600" : "text-gray-400 group-hover:text-gray-600"}`}>
                  {monthLabel(item.month)}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Selected month detail */}
      <div id="revenue-month-details" hidden={!selected} className="rounded-2xl border border-red-100 bg-white p-4 shadow-sm sm:p-5">
        {selected && (
          <>
          <div className="flex items-center gap-2 mb-4">
            <span className="text-sm font-bold text-red-600 bg-red-50 px-3 py-1 rounded-full">{monthLabel(selected.month)}</span>
            <span className="text-sm font-semibold text-gray-700">{translateText("Details")}</span>
          </div>
          <div className="grid grid-cols-1 min-[360px]:grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">
            {[
              { label: translateText("Donation Amount"), value: `₹${fmt(selected.donationAmount)}`, color: "text-red-600" },
              { label: translateText("Platform Tips"), value: `₹${fmt(selected.platformTips)}`, color: "text-purple-600" },
              { label: translateText("Total Revenue"), value: `₹${fmt(selected.totalRevenue)}`, color: "text-green-600" },
              { label: translateText("Transactions"), value: fmt(selected.donations), color: "text-blue-600" },
            ].map(({ label, value, color }) => (
              <div key={label} className="bg-gray-50 rounded-xl p-4">
                <p className="text-xs text-gray-400 font-medium">{translateText(label)}</p>
                <p className={`mt-1 break-words text-base font-extrabold sm:text-xl ${color}`}>{value}</p>
              </div>
            ))}
          </div>
          </>
        )}
      </div>

      {/* Month cards grid */}
      <div>
        <p className="text-xs font-semibold tracking-widest uppercase text-gray-400 mb-3">{translateText("All Months")}</p>
        <div className="grid grid-cols-1 gap-3 min-[360px]:grid-cols-2 sm:grid-cols-3 xl:grid-cols-4">
          {data.map((item) => {
            const isEmpty = item.donationAmount === 0 && item.donations === 0;
            const isActive = activeMonth === item.month;
            return (
              <button
                key={item.month}
                type="button"
                aria-pressed={isActive}
                aria-controls="revenue-month-details"
                onClick={() => setActiveMonth(isActive ? null : item.month)}
                className={`min-w-0 rounded-2xl border p-3 text-left transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600 sm:p-4 ${
                  isActive
                    ? "border-red-300 bg-red-50 shadow-md"
                    : isEmpty
                    ? "border-gray-100 bg-gray-50 opacity-60"
                    : "border-gray-100 bg-white shadow-sm hover:border-red-200 hover:shadow-md"
                }`}
              >
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <span className={`text-sm font-bold ${isActive ? "text-red-600" : isEmpty ? "text-gray-400" : "text-gray-700"}`}>
                    {monthLabel(item.month)}
                  </span>
                  {!isEmpty && (
                    <span className="text-xs bg-green-100 text-green-700 font-semibold px-2 py-0.5 rounded-full">
                      {fmt(item.donations)} {translateText("txn")}</span>
                  )}
                  {isEmpty && (
                    <span className="text-xs bg-gray-100 text-gray-400 font-medium px-2 py-0.5 rounded-full">
                      {translateText("No data")}</span>
                  )}
                </div>
                <p className={`text-base font-extrabold ${isEmpty ? "text-gray-300" : "text-gray-900"}`}>
                  ₹{fmt(item.donationAmount)}
                </p>
                <p className="text-xs text-gray-400 mt-0.5">{translateText("donations")}</p>
                {!isEmpty && (
                  <div className="mt-3 flex items-center gap-2">
                    <div className="flex-1 bg-gray-100 rounded-full h-1.5">
                      <div
                        className="h-1.5 rounded-full bg-red-500"
                        style={{ width: `${Math.min((item.donationAmount / maxDonation) * 100, 100)}%` }}
                      />
                    </div>
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </div>

    </div>
  );
}
