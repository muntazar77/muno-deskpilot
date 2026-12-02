"use client";

import React from "react";
import {
  Bar,
  BarChart,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { TicketCategory, TicketStatus } from "@/types/domain";

const STATUS_COLOR_MAP: Record<TicketStatus, string> = {
  Neu: "#2563eb",
  "In Bearbeitung": "#4f46e5",
  "Wartet auf Benutzer": "#f59e0b",
  Eskaliert: "#e11d48",
  Gelöst: "#10b981",
  Geschlossen: "#64748b",
};

export function DashboardCharts({
  totalTickets,
  byStatus,
  byCategory,
}: {
  totalTickets: number;
  byStatus: { status: TicketStatus; count: number; percentage: number }[];
  byCategory: { category: TicketCategory; count: number }[];
}) {
  const activeStatuses = byStatus.filter((s) => s.count > 0);

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Tickets nach Status */}
      <section
        aria-labelledby="chart-status-heading"
        className="rounded-xl border border-slate-200 bg-white p-5 shadow-[var(--md-shadow-xs)] lg:col-span-6"
      >
        <div className="flex items-center justify-between">
          <div>
            <h2
              id="chart-status-heading"
              className="text-sm font-semibold text-slate-900"
            >
              Tickets nach Status
            </h2>
            <p className="text-xs text-slate-500">
              Aktuelle Verteilung im Arbeitsbereich
            </p>
          </div>
          <span className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-medium text-slate-600">
            Datenbank-Live
          </span>
        </div>

        <div className="mt-5 grid grid-cols-1 items-center gap-6 sm:grid-cols-12">
          <div className="relative h-52 sm:col-span-6">
            {totalTickets === 0 ? (
              <div className="flex h-full items-center justify-center rounded-lg border border-dashed border-slate-200 text-xs text-slate-400">
                Keine Tickets vorhanden
              </div>
            ) : (
              <>
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={activeStatuses}
                      dataKey="count"
                      nameKey="status"
                      innerRadius={56}
                      outerRadius={80}
                      paddingAngle={3}
                      strokeWidth={0}
                    >
                      {activeStatuses.map((entry) => (
                        <Cell
                          key={entry.status}
                          fill={STATUS_COLOR_MAP[entry.status]}
                        />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(value: number, name: string) => [
                        `${value} Tickets`,
                        name,
                      ]}
                      contentStyle={{
                        borderRadius: "8px",
                        border: "1px solid #e2e8f0",
                        fontSize: "12px",
                        backgroundColor: "#ffffff",
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-2xl font-bold tracking-tight text-slate-900">
                    {totalTickets}
                  </span>
                  <span className="text-[11px] font-medium text-slate-500">
                    Gesamt
                  </span>
                </div>
              </>
            )}
          </div>

          <ul className="space-y-2.5 sm:col-span-6">
            {byStatus.map((item) => (
              <li
                key={item.status}
                className="flex items-center justify-between text-xs"
              >
                <div className="flex items-center gap-2">
                  <span
                    aria-hidden="true"
                    className="h-2.5 w-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: STATUS_COLOR_MAP[item.status] }}
                  />
                  <span className="text-slate-700">{item.status}</span>
                </div>
                <div className="flex items-center gap-1.5 font-mono">
                  <span className="font-semibold text-slate-900">
                    {item.count}
                  </span>
                  <span className="text-slate-400">({item.percentage}%)</span>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Tickets nach Kategorie */}
      <section
        aria-labelledby="chart-category-heading"
        className="rounded-xl border border-slate-200 bg-white p-5 shadow-[var(--md-shadow-xs)] lg:col-span-6"
      >
        <div className="flex items-center justify-between">
          <div>
            <h2
              id="chart-category-heading"
              className="text-sm font-semibold text-slate-900"
            >
              Tickets nach Kategorie
            </h2>
            <p className="text-xs text-slate-500">
              Verteilung nach technischen Fachbereichen
            </p>
          </div>
          <span className="text-xs font-medium text-blue-600">
            {byCategory.length} aktive Kategorien
          </span>
        </div>

        <div className="mt-4 h-56">
          {byCategory.length === 0 ? (
            <div className="flex h-full items-center justify-center rounded-lg border border-dashed border-slate-200 text-xs text-slate-400">
              Noch keine Kategorie-Auswertung verfügbar
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={byCategory}
                layout="vertical"
                margin={{ top: 4, right: 18, left: 12, bottom: 4 }}
              >
                <XAxis
                  type="number"
                  allowDecimals={false}
                  tick={{ fontSize: 11, fill: "#64748b" }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  type="category"
                  dataKey="category"
                  width={105}
                  tick={{ fontSize: 11, fill: "#475569", fontWeight: 500 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  formatter={(val: number) => [`${val} Tickets`, "Anzahl"]}
                  contentStyle={{
                    borderRadius: "8px",
                    border: "1px solid #e2e8f0",
                    fontSize: "12px",
                    backgroundColor: "#ffffff",
                  }}
                />
                <Bar
                  dataKey="count"
                  fill="#2563eb"
                  radius={[0, 6, 6, 0]}
                  barSize={16}
                />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </section>
    </div>
  );
}
