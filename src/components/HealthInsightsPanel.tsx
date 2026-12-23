import React, { useMemo, useState } from "react";
import { DailyLog, UserProfile, WearableHealthPayload } from "../types";
import {
  analyzeHealthData,
  AnalyticsWindow,
  VitalStat,
} from "../lib/healthAnalytics";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  Tooltip,
} from "recharts";
import {
  Heart,
  Footprints,
  Droplet,
  Flame,
  Thermometer,
  Moon,
  Activity,
  Scale,
  TrendingUp,
  TrendingDown,
  Minus,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  Info,
  BarChart3,
  FlaskConical,
  RefreshCw,
} from "lucide-react";

interface HealthInsightsPanelProps {
  userProfile: UserProfile;
  dailyLog: DailyLog | null;
  historyLogs: DailyLog[];
  connectedWearable?: WearableHealthPayload | null;
  isAnalyzing?: boolean;
}

const WINDOWS: Array<{ id: AnalyticsWindow; label: string }> = [
  { id: "7d", label: "7D" },
  { id: "14d", label: "14D" },
  { id: "30d", label: "30D" },
  { id: "all", label: "All" },
];

function ScoreRing({
  label,
  score,
  subtitle,
  strokeColor,
}: {
  label: string;
  score: number;
  subtitle: string;
  strokeColor: string;
}) {
  const clamped = Math.max(0, Math.min(100, score));
  const radius = 38;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;

  return (
    <div className="bg-white/5 border border-white/10 rounded-2xl p-4 flex items-center gap-4">
      <div className="relative w-22 h-22 shrink-0 flex items-center justify-center">
        <svg className="w-22 h-22 -rotate-90" viewBox="0 0 92 92">
          <circle
            cx="46"
            cy="46"
            r={radius}
            fill="none"
            stroke="rgba(255,255,255,0.12)"
            strokeWidth="8"
          />
          <circle
            cx="46"
            cy="46"
            r={radius}
            fill="none"
            stroke={strokeColor}
            strokeWidth="8"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            className="transition-all duration-700"
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-xl font-black text-white leading-none">{clamped}</span>
          <span className="text-[9px] font-bold text-slate-400 uppercase mt-0.5">
            / 100
          </span>
        </div>
      </div>
      <div className="min-w-0">
        <p className="text-xs font-black uppercase tracking-wider text-slate-300">
          {label}
        </p>
        <p className="text-[11px] text-slate-400 mt-1 leading-snug">{subtitle}</p>
      </div>
    </div>
  );
}

function getVitalIcon(id: string) {
  switch (id) {
    case "steps":
      return Footprints;
    case "hr":
      return Heart;
    case "spo2":
      return Activity;
    case "hrv":
      return Activity;
    case "sleep":
      return Moon;
    case "temp":
      return Thermometer;
    case "calories":
      return Flame;
    case "water":
      return Droplet;
    case "weight":
      return Scale;
    default:
      return BarChart3;
  }
}

const VitalHighlightCard: React.FC<{ vital: VitalStat }> = ({ vital }) => {
  const Icon = getVitalIcon(vital.id);
  const isBarMetric = vital.id === "steps" || vital.id === "calories" || vital.id === "water";
  const rangeSpan = Math.max(0.01, vital.max - vital.min);
  const markerPct =
    vital.max === vital.min
      ? 50
      : Math.max(5, Math.min(95, ((vital.latest - vital.min) / rangeSpan) * 100));

  const trendPositive =
    vital.trendDirection === "flat"
      ? null
      : vital.higherIsBetter
      ? vital.trendDirection === "up"
      : vital.trendDirection === "down";

  const statusBadgeClasses =
    vital.status === "optimal"
      ? "bg-emerald-50 text-emerald-700 border-emerald-200"
      : vital.status === "good"
      ? "bg-sky-50 text-sky-700 border-sky-200"
      : vital.status === "attention"
      ? "bg-amber-50 text-amber-800 border-amber-200"
      : "bg-slate-100 text-slate-600 border-slate-200";

  return (
    <div className="bg-white border border-slate-200/70 rounded-2xl p-4 shadow-xs flex flex-col justify-between gap-3">
      {/* Header */}
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <div
            className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0"
            style={{ backgroundColor: `${vital.accentColor}15`, color: vital.accentColor }}
          >
            <Icon className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider truncate">
              {vital.label}
            </p>
            <span
              className={`inline-block mt-0.5 text-[10px] font-bold px-1.5 py-0.5 rounded border ${statusBadgeClasses}`}
            >
              {vital.statusLabel}
            </span>
          </div>
        </div>

        {vital.deltaPct !== null && (
          <span
            className={`inline-flex items-center gap-0.5 text-[10px] font-black px-1.5 py-0.5 rounded-md shrink-0 ${
              trendPositive === true
                ? "bg-emerald-50 text-emerald-700"
                : trendPositive === false
                ? "bg-rose-50 text-rose-700"
                : "bg-slate-100 text-slate-500"
            }`}
          >
            {vital.trendDirection === "up" ? (
              <TrendingUp className="w-3 h-3" />
            ) : vital.trendDirection === "down" ? (
              <TrendingDown className="w-3 h-3" />
            ) : (
              <Minus className="w-3 h-3" />
            )}
            {vital.deltaPct > 0 ? `+${vital.deltaPct}%` : `${vital.deltaPct}%`}
          </span>
        )}
      </div>

      {/* Latest Value & Avg */}
      <div className="flex items-baseline justify-between gap-2">
        <div>
          <span className="text-2xl font-black text-slate-900 tracking-tight">
            {vital.id === "steps" || vital.id === "calories" || vital.id === "water"
              ? Math.round(vital.latest).toLocaleString()
              : vital.latest}
          </span>
          <span className="text-xs font-bold text-slate-400 ml-1">{vital.unit}</span>
        </div>
        <span className="text-[10px] font-semibold text-slate-500">
          Avg{" "}
          {vital.id === "steps" || vital.id === "calories" || vital.id === "water"
            ? Math.round(vital.avg).toLocaleString()
            : vital.avg}
        </span>
      </div>

      {/* Mini Trend Chart */}
      <div className="h-14 w-full">
        {vital.points.length >= 2 ? (
          <ResponsiveContainer width="100%" height="100%">
            {isBarMetric ? (
              <BarChart data={vital.points}>
                <Tooltip
                  cursor={{ fill: "#f1f5f9" }}
                  contentStyle={{
                    fontSize: "10px",
                    borderRadius: "8px",
                    border: "1px solid #e2e8f0",
                    padding: "4px 8px",
                  }}
                  formatter={(v: any) => [`${v} ${vital.unit}`, vital.label]}
                  labelFormatter={(_, payload) =>
                    payload?.[0]?.payload?.date || ""
                  }
                />
                <Bar
                  dataKey="value"
                  fill={vital.accentColor}
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            ) : (
              <AreaChart data={vital.points}>
                <defs>
                  <linearGradient id={`grad-${vital.id}`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={vital.accentColor} stopOpacity={0.3} />
                    <stop offset="95%" stopColor={vital.accentColor} stopOpacity={0} />
                  </linearGradient>
                </defs>
                <Tooltip
                  contentStyle={{
                    fontSize: "10px",
                    borderRadius: "8px",
                    border: "1px solid #e2e8f0",
                    padding: "4px 8px",
                  }}
                  formatter={(v: any) => [`${v} ${vital.unit}`, vital.label]}
                  labelFormatter={(_, payload) =>
                    payload?.[0]?.payload?.date || ""
                  }
                />
                <Area
                  type="monotone"
                  dataKey="value"
                  stroke={vital.accentColor}
                  strokeWidth={2}
                  fill={`url(#grad-${vital.id})`}
                />
              </AreaChart>
            )}
          </ResponsiveContainer>
        ) : (
          <div className="h-full rounded-xl bg-slate-50 border border-dashed border-slate-200 flex items-center justify-center text-[10px] text-slate-400 font-medium">
            Import multi-day data for trend curve
          </div>
        )}
      </div>

      {/* Apple Health Min-Max Range Bar */}
      <div className="space-y-1">
        <div className="h-1.5 w-full bg-slate-100 rounded-full relative overflow-hidden">
          <div
            className="absolute top-0 bottom-0 rounded-full opacity-40"
            style={{
              left: "10%",
              right: "10%",
              backgroundColor: vital.accentColor,
            }}
          />
          <div
            className="w-2.5 h-2.5 rounded-full border-2 border-white shadow-xs absolute top-1/2 -translate-y-1/2 -translate-x-1/2"
            style={{ left: `${markerPct}%`, backgroundColor: vital.accentColor }}
          />
        </div>
        <div className="flex justify-between text-[10px] font-semibold text-slate-400">
          <span>Min {vital.min}</span>
          <span>Max {vital.max}</span>
        </div>
      </div>
    </div>
  );
}

export const HealthInsightsPanel: React.FC<HealthInsightsPanelProps> = ({
  userProfile,
  dailyLog,
  historyLogs,
  connectedWearable,
  isAnalyzing = false,
}) => {
  const [window, setWindow] = useState<AnalyticsWindow>("all");

  const analytics = useMemo(
    () =>
      analyzeHealthData({
        historyLogs,
        dailyLog,
        userProfile,
        connectedWearable,
        window,
      }),
    [historyLogs, dailyLog, userProfile, connectedWearable, window]
  );

  return (
    <section className="space-y-5">
      {isAnalyzing && (
        <div className="bg-cyan-50 border border-cyan-200 text-cyan-950 rounded-2xl p-4 flex items-center gap-3 shadow-xs">
          <RefreshCw className="w-5 h-5 text-cyan-600 animate-spin shrink-0" />
          <div>
            <p className="text-xs font-bold">Analyzing your imported health data...</p>
            <p className="text-[11px] text-cyan-800">
              Extracting daily records, vitals, recovery metrics, and trend baselines.
            </p>
          </div>
        </div>
      )}

      {/* Ultrahuman-Inspired Score Rings Hero */}
      <div className="bg-slate-900 text-white rounded-3xl p-5 sm:p-6 shadow-md border border-slate-800 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-cyan-300">
                <Sparkles className="w-3.5 h-3.5" />
                Health Analytics &amp; Insights
              </span>
              <span className="text-[10px] font-bold bg-white/10 text-slate-200 px-2 py-0.5 rounded-full">
                {analytics.daysAnalyzed} {analytics.daysAnalyzed === 1 ? "day" : "days"} analyzed
              </span>
              {analytics.sourceLabel && (
                <span className="text-[10px] font-bold bg-cyan-500/20 text-cyan-200 px-2 py-0.5 rounded-full truncate max-w-[220px]">
                  {analytics.sourceLabel}
                </span>
              )}
            </div>
            <p className="text-xs text-slate-400">
              {analytics.dateRangeLabel} • Derived strictly from your imported &amp; logged health records
            </p>
          </div>

          <div className="inline-flex bg-slate-800 p-1 rounded-xl border border-slate-700 self-start sm:self-auto">
            {WINDOWS.map((w) => (
              <button
                key={w.id}
                type="button"
                onClick={() => setWindow(w.id)}
                className={`px-3 py-1.5 text-[11px] font-bold rounded-lg transition-all cursor-pointer ${
                  window === w.id
                    ? "bg-cyan-500 text-slate-950 shadow-xs"
                    : "text-slate-300 hover:text-white"
                }`}
              >
                {w.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <ScoreRing
            label="Movement Index"
            score={analytics.movementScore}
            strokeColor="#06b6d4"
            subtitle={`Goal met ${analytics.stepGoalDays}/${analytics.daysAnalyzed} days`}
          />
          <ScoreRing
            label="Recovery Index"
            score={analytics.recoveryScore}
            strokeColor="#10b981"
            subtitle="Based on HR, SpO2, sleep, HRV & temp"
          />
          <ScoreRing
            label="Hydration Balance"
            score={analytics.hydrationScore}
            strokeColor="#38bdf8"
            subtitle={`Target met ${analytics.waterGoalDays}/${analytics.daysAnalyzed} days`}
          />
        </div>
      </div>

      {/* Apple Health-Style Vital Highlights Grid */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2 tracking-tight">
            <BarChart3 className="w-4 h-4 text-cyan-600" />
            Vital Highlights &amp; Trend Analysis
          </h3>
          <span className="text-[11px] font-semibold text-slate-400">
            {analytics.vitals.length} tracked metrics
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {analytics.vitals.map((vital) => (
            <VitalHighlightCard key={vital.id} vital={vital} />
          ))}
        </div>
      </div>

      {/* Imported File / PDF Analysis Summary & Key Findings */}
      {(analytics.summaryNote || analytics.extractedHighlights.length > 0) && (
        <div className="bg-white border border-cyan-200/80 rounded-2xl p-4 sm:p-5 shadow-xs space-y-2.5">
          <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-cyan-700">
            <Sparkles className="w-4 h-4 text-cyan-600" />
            <span>Imported Report Analysis</span>
          </div>
          {analytics.summaryNote && (
            <p className="text-xs text-slate-700 font-medium leading-relaxed">
              {analytics.summaryNote}
            </p>
          )}
          {analytics.extractedHighlights.length > 0 && (
            <ul className="grid grid-cols-1 md:grid-cols-2 gap-2 pt-1">
              {analytics.extractedHighlights.map((item, idx) => (
                <li
                  key={idx}
                  className="text-[11px] text-slate-700 bg-slate-50 border border-slate-200/70 rounded-xl px-3 py-2 flex items-start gap-2"
                >
                  <CheckCircle2 className="w-3.5 h-3.5 text-cyan-600 shrink-0 mt-0.5" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {/* Extracted Clinical / Blood Lab Biomarkers */}
      {analytics.labMarkers.length > 0 && (
        <div className="bg-white border border-slate-200/70 rounded-2xl p-4 sm:p-5 shadow-xs space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <FlaskConical className="w-4 h-4 text-indigo-600" />
              Clinical &amp; Lab Biomarkers
            </h3>
            <span className="text-[11px] font-semibold text-slate-400">
              {analytics.labMarkers.length} biomarkers extracted
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {analytics.labMarkers.map((m, idx) => {
              const badge =
                m.status === "normal"
                  ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                  : m.status === "high"
                  ? "bg-rose-50 text-rose-700 border-rose-200"
                  : m.status === "low"
                  ? "bg-amber-50 text-amber-800 border-amber-200"
                  : "bg-slate-100 text-slate-600 border-slate-200";
              return (
                <div
                  key={`${m.name}-${idx}`}
                  className="rounded-xl border border-slate-200/70 bg-slate-50/50 p-3 flex items-start justify-between gap-2"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-800 truncate">{m.name}</p>
                    {m.referenceRange && (
                      <p className="text-[10px] text-slate-400 mt-0.5">
                        Ref: {m.referenceRange}
                      </p>
                    )}
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-sm font-black text-slate-900">
                      {m.value}{" "}
                      {m.unit && (
                        <span className="text-[10px] font-semibold text-slate-500">
                          {m.unit}
                        </span>
                      )}
                    </p>
                    {m.status && (
                      <span
                        className={`inline-block mt-0.5 text-[9px] font-black uppercase px-1.5 py-0.5 rounded border ${badge}`}
                      >
                        {m.status}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Smart Data-Driven Insights */}
      {analytics.insights.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {analytics.insights.map((ins) => {
            const toneStyles =
              ins.tone === "positive"
                ? "bg-emerald-50/70 border-emerald-200 text-emerald-950"
                : ins.tone === "attention"
                ? "bg-amber-50/70 border-amber-200 text-amber-950"
                : "bg-sky-50/70 border-sky-200 text-sky-950";
            const Icon =
              ins.tone === "positive"
                ? CheckCircle2
                : ins.tone === "attention"
                ? AlertCircle
                : Info;
            const iconColor =
              ins.tone === "positive"
                ? "text-emerald-600"
                : ins.tone === "attention"
                ? "text-amber-600"
                : "text-sky-600";

            return (
              <div
                key={ins.id}
                className={`rounded-2xl border p-4 flex items-start gap-3 ${toneStyles}`}
              >
                <Icon className={`w-4 h-4 shrink-0 mt-0.5 ${iconColor}`} />
                <div className="space-y-0.5">
                  <p className="text-xs font-bold">{ins.title}</p>
                  <p className="text-[11px] opacity-85 leading-relaxed">{ins.detail}</p>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
};
